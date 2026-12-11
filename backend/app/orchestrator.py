import asyncio
import httpx
from starlette.concurrency import run_in_threadpool
from .repository import GitHubRepository,Snapshot,extract_archive
from .analyzer import analyze_snapshot,validate_references
from .security import AnalysisError
from .config import settings

async def analysis_events(repository:str,branch:str|None,difficulty:str,client:httpx.AsyncClient,use_ai:bool=False):
    github=GitHubRepository(client)
    yield 'stage',{'stage':'Connecting to GitHub','index':1}
    yield 'stage',{'stage':'Retrieving repository metadata and resolving snapshot','index':2}
    repository,branch,sha,description=await github.resolve(repository,branch)
    yield 'snapshot',{'repository':repository,'branch':branch,'commitSha':sha}
    yield 'stage',{'stage':'Retrieving and filtering the pinned archive','index':3}
    archive=await github.archive(repository,sha)
    files,skipped,warnings=await run_in_threadpool(extract_archive,archive)
    del archive
    yield 'counts',{'files':len(files),'skipped':skipped}
    yield 'stage',{'stage':'Parsing source, resolving imports and building the knowledge graph','index':4}
    snapshot=Snapshot(repository,branch,sha,files,skipped,warnings,description)
    bundle=await run_in_threadpool(analyze_snapshot,snapshot)
    bundle.learningProgress.difficulty=difficulty
    validate_references(bundle)
    yield 'technologies',{'technologies':[t.name for t in bundle.techStack]}
    yield 'stage',{'stage':'Building source-linked lessons, questions and dependency walkthroughs','index':5}
    # Deterministic sections are validated and usable before optional provider enrichment.
    yield 'partial',bundle.model_dump(mode='json')
    if use_ai and settings.gemini_key and bundle.evidence:
        yield 'stage',{'stage':'Generating source-grounded architecture, flows and learning material','index':6}
        try:
            from .enrichment import enrich
            bundle=await enrich(bundle,client)
        except AnalysisError as exc:
            bundle.analysisWarnings.append(exc.message);bundle.coverageMetadata.partial=True
            yield 'warning',{'message':exc.message}
    else:
        bundle.analysisWarnings.append('Deterministic analysis only. AI interpretation is available on explicit request when Gemini is configured.')
    yield 'stage',{'stage':'Validating source references and final analysis','index':7}
    validate_references(bundle)
    yield 'complete',bundle.model_dump(mode='json')
