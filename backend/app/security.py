import re
from urllib.parse import urlsplit
from pathlib import PurePosixPath

class AnalysisError(Exception):
    def __init__(self, code: str, message: str, status: int = 400):
        self.code, self.message, self.status = code, message, status
        super().__init__(message)

def normalize_repository(value: str) -> str:
    value = value.strip()
    if len(value) > 300:
        raise AnalysisError('invalid_repository', 'Repository URL is too long.')
    if not value.startswith('https://'):
        value = 'https://' + (value if value.startswith('github.com/') else 'github.com/' + value)
    u = urlsplit(value)
    parts = u.path.strip('/').split('/')
    if u.netloc != 'github.com' or u.scheme != 'https' or u.query or u.fragment or len(parts) != 2:
        raise AnalysisError('invalid_repository', 'Use an HTTPS GitHub repository URL or owner/repository.')
    owner, repo = parts
    repo = repo.removesuffix('.git')
    if not re.fullmatch(r'[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?', owner) or '--' in owner or not re.fullmatch(r'[A-Za-z0-9_.-]{1,100}', repo) or repo in ('.', '..'):
        raise AnalysisError('invalid_repository', 'Invalid GitHub owner or repository name.')
    return f'https://github.com/{owner}/{repo}'

def safe_path(value: str) -> str:
    p = PurePosixPath(value)
    if not value or value.startswith('/') or '\\' in value or ':' in value or '..' in p.parts or '\x00' in value:
        raise AnalysisError('unsafe_archive', 'The archive contains an unsafe path.')
    return str(p)

EXCLUDED = {'node_modules', '.git', '.next', 'dist', 'build', 'coverage', 'vendor', '.venv', 'venv', '__pycache__', '.cache', '.turbo'}
EXTENSIONS = {'.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.json', '.md', '.yml', '.yaml', '.prisma', '.sql', '.toml'}
def relevant(path: str) -> bool:
    p=PurePosixPath(path)
    if any(part in EXCLUDED for part in p.parts): return False
    name=p.name.lower()
    if name.startswith('.env') or any(x in name for x in ('credential', 'secret', 'private_key', 'id_rsa', 'lock.json', 'yarn.lock', 'pnpm-lock')): return False
    if name.endswith(('.min.js','.map','.pem','.key','.crt','.lock')): return False
    return p.suffix.lower() in EXTENSIONS or name in ('dockerfile', 'procfile')

PATTERNS = [
    re.compile(r'-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?-----END [^-]*PRIVATE KEY-----'),
    re.compile(r'\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[A-Za-z0-9_-]{30,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{20,})\b'),
    re.compile(r'(?i)(?:api[_-]?key|secret|password|access[_-]?token|auth[_-]?token)\s*[=:]\s*["\'][^"\'\n]{6,}["\']'),
    re.compile(r'(?i)(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis)://[^\s"\']+'),
    re.compile(r'\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b'),
]
def redact(text: str) -> tuple[str, bool]:
    changed=False
    for pattern in PATTERNS:
        def replace(match):
            nonlocal changed
            changed=True
            return '[REDACTED]' + '\n' * match.group(0).count('\n')
        text=pattern.sub(replace,text)
    return text, changed
