import io,tarfile,json
from dataclasses import replace
from pathlib import Path
import pytest,httpx
from app.security import normalize_repository,AnalysisError,redact
from app.repository import extract_archive,Snapshot,GitHubRepository
from app.analyzer import analyze_snapshot,validate_references
from app.parser import JavaScriptAnalyzer,resolve_import
from app.config import settings
from app.provider import AssistRequest,SourceRequest,assist,GeminiProvider

def archive(entries):
    buffer=io.BytesIO()
    with tarfile.open(fileobj=buffer,mode='w:gz') as tar:
        for name,content in entries.items():
            member=tarfile.TarInfo(name);raw=content.encode();member.size=len(raw);tar.addfile(member,io.BytesIO(raw))
    return buffer.getvalue()

@pytest.mark.parametrize('value',['owner/repo','https://github.com/owner/repo.git','github.com/owner/repo/'])
def test_urls(value):assert normalize_repository(value)=='https://github.com/owner/repo'
@pytest.mark.parametrize('value',['https://evil.test/a/b','https://github.com@evil.test/a/b','https://github.com/a/b/tree/main','a/..','http://github.com/a/b','https://github.com/a/b?q=1','https://github.com:443/a/b'])
def test_unsafe_urls(value):
    with pytest.raises(AnalysisError):normalize_repository(value)

def test_archive_filters_redacts_and_preserves_lines():
    data=archive({'root/src/app.ts':'const apiKey = "secret-value-123";\nexport const a = 1;','root/.env':'SECRET=x','root/node_modules/a.js':'no','root/image.png':'abc'})
    files,skipped,warnings=extract_archive(data)
    assert list(files)==['src/app.ts'] and skipped==3
    assert 'secret-value' not in files['src/app.ts'] and files['src/app.ts'].count('\n')==1 and warnings

@pytest.mark.parametrize('path',['root/../../escape.ts','/absolute.ts','root/C:/bad.ts','root\\bad.ts'])
def test_archive_traversal(path):
    with pytest.raises(AnalysisError):extract_archive(archive({path:'x'}))

def test_symlink():
    buffer=io.BytesIO()
    with tarfile.open(fileobj=buffer,mode='w:gz') as tar:
        item=tarfile.TarInfo('root/link');item.type=tarfile.SYMTYPE;item.linkname='/etc/passwd';tar.addfile(item)
    with pytest.raises(AnalysisError):extract_archive(buffer.getvalue())

def test_archive_limits():
    with pytest.raises(AnalysisError):extract_archive(archive({'r/a.ts':'a','r/b.ts':'b'}),replace(settings,source_files=1))
    with pytest.raises(AnalysisError):extract_archive(archive({'r/a.ts':'a'*100}),replace(settings,extracted_bytes=20))

def test_parser():
    parsed=JavaScriptAnalyzer().parse('server.ts',"import express from 'express';\nconst app=express();\napp.get('/notes', function list(req,res){return res.json([])});\nexport class Service {}")
    assert parsed.imports==[('express',1)]
    assert parsed.routes==[('app.get: /notes',3)]
    assert any(s.name=='Service' for s in parsed.symbols)
    assert resolve_import('src/app.ts','./api.js',{'src/api.ts'})=='src/api.ts'

CASES={
 'react':{'src/App.tsx':"import React from 'react'; export function App(){return <div/>}"},
 'api':{'server.js':"const express=require('express'); const app=express(); app.get('/x',()=>{});"},
 'database':{'storage.ts':"import {PrismaClient} from '@prisma/client'; export const db=new PrismaClient();"},
 'worker':{'worker.ts':"import {Worker} from 'bullmq'; export const worker=new Worker('jobs', async job=>job.data);"},
 'cli':{'cli.js':"import {Command} from 'commander'; export function run(){ return new Command(); }"},
 'unsupported':{'README.md':'# A Python project','package.json':'{}'},
}
@pytest.mark.parametrize('name',list(CASES))
def test_repository_variety(name):
    bundle=analyze_snapshot(Snapshot('https://github.com/test/project','main','a'*40,CASES[name],0,[]))
    validate_references(bundle)
    if name=='unsupported':assert bundle.coverageMetadata.partial and not bundle.architecture.nodes
    else:
        assert bundle.architecture.nodes and bundle.evidence
        types={n.type for n in bundle.architecture.nodes}
        expected={'react':'frontend','api':'api route','database':'database','worker':'worker','cli':'utility module'}[name]
        assert expected in types
        assert not any(n.type in ('cache','queue') for n in bundle.architecture.nodes)

def test_fullstack_fixture():
    root=Path(__file__).parent/'fixtures/field-notes'
    files={p.relative_to(root).as_posix():p.read_text(encoding='utf-8') for p in root.rglob('*') if p.is_file()}
    b=analyze_snapshot(Snapshot('https://github.com/test/project','main','a'*40,files,0,[]))
    validate_references(b)
    assert len(b.architecture.edges)>5 and b.systemFlows and b.learningModules
    assert any(n.type=='api route' for n in b.knowledgeGraph.nodes)
    b.evidence[0].endLine=999999
    with pytest.raises(AnalysisError):validate_references(b)

@pytest.mark.asyncio
async def test_github_snapshot_and_rate_limit():
    def handler(req):
        if '/commits/' in str(req.url):return httpx.Response(200,json={'sha':'a'*40})
        return httpx.Response(200,json={'default_branch':'main','private':False,'description':'test'})
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        result=await GitHubRepository(client).resolve('owner/repo');assert result[2]=='a'*40
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda _:httpx.Response(429))) as client:
        with pytest.raises(AnalysisError,match='rate limit'):await GitHubRepository(client).resolve('owner/repo')

@pytest.mark.asyncio
async def test_followup_refetches_source_and_rejects_fake_ranges():
    request=AssistRequest(repositoryUrl='owner/repo',commitSha='a'*40,evidence=[SourceRequest(id='ev',path='src/a.ts',startLine=1,endLine=9)],question='Explain')
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda _:httpx.Response(200,text='export const a=1;'))) as client:
        with pytest.raises(AnalysisError,match='range'):await assist('explain',request,client)

@pytest.mark.asyncio
async def test_provider_schema_failure():
    request=AssistRequest(repositoryUrl='owner/repo',commitSha='a'*40,evidence=[SourceRequest(id='ev',path='a.ts',startLine=1,endLine=1)],question='Explain')
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda _:httpx.Response(200,json={'candidates':[{'content':{'parts':[{'text':'{}'}]}}]}))) as client:
        provider=GeminiProvider(client,replace(settings,gemini_key='test-only'))
        with pytest.raises(AnalysisError,match='validated'):await provider.generate('explain',request,[{'id':'ev'}])

def test_multiline_secret():
    value='before\n-----BEGIN PRIVATE KEY-----\nsecret\n-----END PRIVATE KEY-----\nafter'
    clean,changed=redact(value);assert changed and clean.count('\n')==value.count('\n') and 'secret' not in clean

@pytest.mark.asyncio
async def test_provider_quota_has_distinct_actionable_error():
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda _:httpx.Response(429))) as client:
        provider=GeminiProvider(client,replace(settings,gemini_key='test-only'))
        with pytest.raises(AnalysisError) as caught:await provider.structured('test',{}, {'type':'object'})
    assert caught.value.code=='provider_quota' and caught.value.status==429

def test_assessment_variety_uses_real_evidence():
    root=Path(__file__).parent/'fixtures/field-notes'
    files={p.relative_to(root).as_posix():p.read_text(encoding='utf-8') for p in root.rglob('*') if p.is_file()}
    bundle=analyze_snapshot(Snapshot('https://github.com/test/project','main','a'*40,files,0,[]))
    validate_references(bundle)
    assert {'component','reasoning','code-comprehension','scenario','trace'}<={q.kind for q in bundle.assessmentQuestions}
    for question in bundle.assessmentQuestions:
        if question.kind=='code-comprehension':
            source=next(e for e in bundle.evidence if e.id==question.evidenceIds[0])
            assert f'lines {source.startLine}–{source.endLine}' in question.prompt
