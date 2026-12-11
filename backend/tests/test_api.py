import asyncio,json
import pytest
from fastapi.testclient import TestClient
from app import main
from app.security import AnalysisError
from app.provider import serving_schema
from app.enrichment import Enrichment

@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(main,'slots',asyncio.Semaphore(2))
    main.visits.clear()
    with TestClient(main.app) as client:yield client

def test_health_and_invalid_body(client):
    response=client.get('/api/health')
    assert response.status_code==200 and response.json()['status']=='ok'
    assert 'GEMINI_API_KEY' not in response.text
    assert client.post('/api/analyze',json={'repositoryUrl':'https://localhost/x'}).status_code==400
    assert client.post('/api/analyze',json={'repositoryUrl':12}).status_code==422

def test_stream_body_replay_and_slot_release(client,monkeypatch):
    async def events(repository,branch,difficulty,http,use_ai):
        assert repository=='https://github.com/test/project'
        assert use_ai is False
        yield 'stage',{'stage':'Parsing source'}
        yield 'complete',{'test':True}
    monkeypatch.setattr(main,'analysis_events',events)
    for _ in range(3):
        response=client.post('/api/analyze',json={'repositoryUrl':'test/project'})
        assert response.status_code==200
        assert 'event: stage' in response.text and 'event: complete' in response.text
    assert main.slots._value==2

def test_stream_error_is_explained_and_releases_slot(client,monkeypatch):
    async def events(*args):
        yield 'stage',{'stage':'Connecting'}
        raise AnalysisError('repository_unavailable','Repository unavailable',404)
    monkeypatch.setattr(main,'analysis_events',events)
    response=client.post('/api/analyze',json={'repositoryUrl':'test/project'})
    assert 'event: error' in response.text and 'repository_unavailable' in response.text
    assert main.slots._value==2

def test_capacity_origin_and_payload(client,monkeypatch):
    monkeypatch.setattr(main,'slots',asyncio.Semaphore(0))
    assert client.post('/api/analyze',json={'repositoryUrl':'test/project'}).status_code==503
    assert client.post('/api/analyze',headers={'Origin':'https://untrusted.invalid'},json={}).status_code==403
    assert client.post('/api/analyze',content='x'*64001).status_code==413

def test_provider_serving_schema_preserves_properties():
    schema=serving_schema(Enrichment.model_json_schema())
    lesson=schema['$defs']['Lesson']
    assert 'title' in lesson['properties'] and 'title' in lesson['required']
    assert 'maxLength' not in json.dumps(schema)
    assert 'maxItems' not in json.dumps(schema)

@pytest.mark.asyncio
@pytest.mark.parametrize('phase',['stage','partial'])
async def test_disconnect_cancels_upstream_and_releases_slot(monkeypatch,phase):
    from types import SimpleNamespace
    import anyio
    monkeypatch.setattr(main,'slots',asyncio.Semaphore(2))
    sent=anyio.Event();closed=anyio.Event()
    async def events(*args):
        try:
            yield phase,{'stage':'Retrieving GitHub' if phase=='stage' else 'Generating AI'}
            await anyio.sleep_forever()
        finally:closed.set()
    monkeypatch.setattr(main,'analysis_events',events)
    async def disconnected():return False
    request=SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(client=None)),is_disconnected=disconnected)
    response=await main.analyze(main.AnalyzeRequest(repositoryUrl='test/project'),request)
    async def receive():
        await sent.wait()
        return {'type':'http.disconnect'}
    async def send(message):
        if message['type']=='http.response.body' and message.get('body'):sent.set()
    with anyio.fail_after(3):
        await response({'type':'http','asgi':{'spec_version':'2.3'}},receive,send)
        await closed.wait()
    assert main.slots._value==2
