import io
import tarfile
from dataclasses import dataclass
from urllib.parse import quote
import httpx
from .config import settings, Settings
from .security import AnalysisError, normalize_repository, safe_path, relevant, redact

@dataclass
class Snapshot:
    repository: str
    branch: str
    sha: str
    files: dict[str, str]
    skipped: int
    warnings: list[str]
    description: str = ''

def extract_archive(data: bytes, config: Settings = settings) -> tuple[dict[str,str], int, list[str]]:
    files:dict[str,str]={}; skipped=0; total=0; count=0; warnings=[]
    try:
        with tarfile.open(fileobj=io.BytesIO(data),mode='r|gz') as archive:
            for member in archive:
                count+=1
                if count>15000: raise AnalysisError('repository_limit','Archive contains too many entries.')
                safe_path(member.name)
                if member.issym() or member.islnk() or member.isdev():
                    raise AnalysisError('unsafe_archive','Symbolic links, hard links and device entries are not supported.')
                if member.isdir(): continue
                if not member.isfile(): raise AnalysisError('unsafe_archive','Unsupported archive entry.')
                total+=member.size
                if total>config.extracted_bytes or total>max(len(data)*250,1_000_000): raise AnalysisError('repository_limit','Expanded archive exceeds the configured safety limit.')
                path='/'.join(member.name.split('/')[1:])
                if not path or not relevant(path) or member.size>config.file_bytes:
                    skipped+=1;continue
                if len(files)>=config.source_files: raise AnalysisError('repository_limit',f'Repository exceeds {config.source_files} relevant files. Analyze a smaller repository.')
                f=archive.extractfile(member)
                if f is None: continue
                raw=f.read(config.file_bytes+1)
                if len(raw)>config.file_bytes: raise AnalysisError('repository_limit','A source file exceeded the size limit.')
                if b'\0' in raw: skipped+=1;continue
                try: text=raw.decode('utf-8')
                except UnicodeDecodeError: skipped+=1;continue
                text,changed=redact(text)
                if changed: warnings.append(f'Detected secret-like content was redacted in {path}.')
                if path in files: raise AnalysisError('unsafe_archive','Duplicate archive paths are not supported.')
                files[path]=text
    except (tarfile.TarError, EOFError, OSError) as exc:
        raise AnalysisError('invalid_archive','GitHub returned an unreadable archive.') from exc
    return files,skipped,warnings

class GitHubRepository:
    def __init__(self, client: httpx.AsyncClient, config: Settings = settings):
        self.client,self.config=client,config

    async def get(self,url:str,limit:int=2_000_000,api:bool=True)->bytes:
        from urllib.parse import urlsplit
        u=urlsplit(url)
        if u.scheme!='https' or u.hostname not in ('api.github.com','codeload.github.com','raw.githubusercontent.com') or u.username or u.port:
            raise AnalysisError('unsafe_destination','Network destination is not allowed.')
        headers={'User-Agent':'ProjectTrack/0.2','Accept':'application/vnd.github+json' if api else 'application/octet-stream'}
        if self.config.github_token and u.hostname=='api.github.com': headers['Authorization']=f'Bearer {self.config.github_token}'
        try:
            async with self.client.stream('GET',url,headers=headers,follow_redirects=False) as response:
                if response.status_code in (403,429): raise AnalysisError('github_rate_limit','GitHub rate limit reached or access denied. Retry later or configure a server-side GitHub token.',429)
                if response.status_code==404: raise AnalysisError('repository_unavailable','Repository or snapshot is unavailable. Only public repositories are supported.',404)
                if response.status_code>=300: raise AnalysisError('github_unavailable','GitHub could not provide this snapshot. Redirected or renamed repositories must use their current URL.',502)
                if int(response.headers.get('content-length','0'))>limit: raise AnalysisError('repository_limit','Repository download exceeds the configured limit.')
                data=bytearray()
                async for chunk in response.aiter_bytes():
                    if len(data)+len(chunk)>limit: raise AnalysisError('repository_limit','Repository download exceeds the configured limit.')
                    data.extend(chunk)
                return bytes(data)
        except httpx.TimeoutException as exc: raise AnalysisError('github_timeout','GitHub timed out. Please retry.',504) from exc
        except httpx.HTTPError as exc: raise AnalysisError('github_unavailable','Could not connect to GitHub.',502) from exc

    async def resolve(self, repository:str, branch:str|None=None):
        import json,re
        repository=normalize_repository(repository); slug=repository.removeprefix('https://github.com/')
        meta=json.loads(await self.get(f'https://api.github.com/repos/{slug}'))
        if meta.get('private'): raise AnalysisError('repository_unavailable','Private repositories are not supported.',404)
        branch=branch or meta['default_branch']
        commit=json.loads(await self.get(f'https://api.github.com/repos/{slug}/commits/{quote(branch,safe="")}'))
        sha=commit.get('sha','')
        if not re.fullmatch('[a-f0-9]{40}',sha): raise AnalysisError('invalid_snapshot','GitHub returned an invalid commit.',502)
        return repository,branch,sha,str(meta.get('description') or '')[:1000]

    async def archive(self,repository:str,sha:str)->bytes:
        return await self.get(f'https://codeload.github.com/{repository.removeprefix("https://github.com/")}/tar.gz/{sha}',self.config.archive_bytes,False)

    async def source(self,repository:str,sha:str,path:str)->str:
        safe_path(path)
        if not relevant(path): raise AnalysisError('invalid_evidence','This source path is not allowed.')
        data=await self.get(f'https://raw.githubusercontent.com/{repository.removeprefix("https://github.com/")}/{sha}/{quote(path,safe="/")}',self.config.file_bytes,False)
        return redact(data.decode('utf-8'))[0]
