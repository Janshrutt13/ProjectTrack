"""Low-cost configuration probe. Never prints secrets or provider response bodies."""
import asyncio
import httpx
from app.config import settings
from app.repository import GitHubRepository
from app.provider import GeminiProvider, AssistRequest, SourceRequest
from app.security import AnalysisError

async def main():
    async with httpx.AsyncClient(timeout=30,trust_env=False) as client:
        try:
            _,branch,sha,_=await GitHubRepository(client).resolve('sindresorhus/is')
            print(f'GitHub: connected; resolved {branch} at {sha[:8]}')
        except AnalysisError as exc: print(f'GitHub: {exc.code}: {exc.message}')
        try:
            request=AssistRequest(repositoryUrl='https://github.com/projecttrack-fixtures/probe',commitSha='a'*40,evidence=[SourceRequest(id='probe',path='example.ts',startLine=1,endLine=1)],question='Explain the supplied one-line example in one sentence. Cite probe. Keep output brief.')
            result=await GeminiProvider(client).generate('explain',request,[{'id':'probe','path':'example.ts','startLine':1,'endLine':1,'source':'export const double = (n: number) => n * 2;'}])
            print(f'Gemini: connected; structured response validated ({len(result.text)} characters)')
        except AnalysisError as exc: print(f'Gemini: {exc.code}: {exc.message}')
asyncio.run(main())
