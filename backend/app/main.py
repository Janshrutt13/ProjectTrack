import asyncio,json,time
from collections import defaultdict,deque
from contextlib import asynccontextmanager
import httpx
from fastapi import FastAPI,Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse,StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import Field
from .schemas import Model
from .config import settings
from .security import AnalysisError,normalize_repository
from .orchestrator import analysis_events
from .provider import AssistRequest,assist

@asynccontextmanager
async def lifespan(app):
    async with httpx.AsyncClient(timeout=httpx.Timeout(30,connect=10),trust_env=False) as client:
        app.state.client=client
        yield

app=FastAPI(title='ProjectTrack API',version='0.2.0',lifespan=lifespan)
app.add_middleware(CORSMiddleware,allow_origins=list(settings.origins),allow_methods=['GET','POST'],allow_headers=['Content-Type'],allow_credentials=False)
slots=asyncio.Semaphore(settings.concurrency)
visits:dict[str,deque]=defaultdict(deque)

class AnalyzeRequest(Model):
    repositoryUrl:str=Field(max_length=300)
    branch:str|None=Field(default=None,max_length=200)
    difficulty:str=Field(default='Beginner',pattern='^(Beginner|Intermediate|Advanced)$')
    useAI:bool=False

def error_response(code,message,status=400):return JSONResponse({'error':{'code':code,'message':message}},status_code=status)

@app.exception_handler(AnalysisError)
async def analysis_error(_,exc):return error_response(exc.code,exc.message,exc.status)
@app.exception_handler(RequestValidationError)
async def validation_error(_,exc):return error_response('invalid_request','The request fields are invalid. Check repository URL and source ranges.',422)

@app.middleware('http')
async def limits(request:Request,call_next):
    if request.method=='POST':
        now=time.monotonic();ip=request.client.host if request.client else 'unknown'
        # Bounded anonymous single-process limiter. No forwarded-header trust.
        for key in list(visits):
            if not visits[key] or now-visits[key][-1]>60:del visits[key]
        if len(visits)>10000:return error_response('busy','Server capacity reached. Retry later.',503)
        timestamps=visits[ip]
        while timestamps and now-timestamps[0]>60:timestamps.popleft()
        if len(timestamps)>=settings.rate:return error_response('rate_limit','Too many requests. Wait a minute and retry.',429)
        timestamps.append(now)
        origin=request.headers.get('origin')
        if origin and origin not in settings.origins:return error_response('origin_denied','This origin is not allowed.',403)
        total=0;parts=[]
        async for part in request.stream():
            total+=len(part)
            if total>64_000:return error_response('payload_limit','Request exceeds 64 KB.',413)
            parts.append(part)
        # Starlette replays this cached body to the endpoint.
        request._body=b''.join(parts)
    return await call_next(request)

@app.get('/api/health')
async def health():return {'status':'ok','schemaVersion':'1.0','aiAvailable':bool(settings.gemini_key),'supportedLanguages':['JavaScript','TypeScript']}

@app.post('/api/analyze')
async def analyze(body:AnalyzeRequest,request:Request):
    repository=normalize_repository(body.repositoryUrl)
    if slots.locked():raise AnalysisError('busy','Analysis capacity is full. Retry shortly.',503)
    await slots.acquire()
    async def stream():
        try:
            async with asyncio.timeout(180):
                async for event,data in analysis_events(repository,body.branch,body.difficulty,request.app.state.client,body.useAI):
                    if await request.is_disconnected():return
                    yield f'event: {event}\ndata: {json.dumps(data)}\n\n'
        except asyncio.CancelledError:raise
        except AnalysisError as exc:yield f'event: error\ndata: {json.dumps({"code":exc.code,"message":exc.message})}\n\n'
        except TimeoutError:yield 'event: error\ndata: {"code":"timeout","message":"Analysis exceeded the time limit. Try a smaller repository."}\n\n'
        except Exception:yield 'event: error\ndata: {"code":"analysis_failed","message":"Analysis could not complete. Retry or choose a smaller supported repository."}\n\n'
        finally:slots.release()
    return StreamingResponse(stream(),media_type='text/event-stream',headers={'Cache-Control':'no-cache','X-Accel-Buffering':'no'})

@app.post('/api/{action}')
async def followup(action:str,body:AssistRequest,request:Request):
    if action not in ('explain','learn','quiz','evaluate','interview','scenario'):raise AnalysisError('not_found','Unknown API action.',404)
    if not settings.gemini_key:raise AnalysisError('provider_unavailable','Gemini is not configured on this server. Deterministic analysis and local learning tools remain available.',503)
    if slots.locked():raise AnalysisError('busy','Server capacity is full. Retry shortly.',503)
    async with slots:
        try:
            async with asyncio.timeout(145):return await assist(action,body,request.app.state.client)
        except TimeoutError:raise AnalysisError('timeout','The request exceeded the processing limit.',504)
