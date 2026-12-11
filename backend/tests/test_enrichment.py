import json
import pytest
import httpx
from app.analyzer import analyze_snapshot,validate_references
from app.repository import Snapshot
from app.enrichment import enrich
from app.provider import GeminiProvider
from app.security import AnalysisError

def fixture():
    return analyze_snapshot(Snapshot('https://github.com/test/project','main','a'*40,{'index.ts':"import {read} from './read';\nexport const run=()=>read();",'read.ts':'export const read=()=>1;'},0,[]))

@pytest.mark.asyncio
async def test_enrichment_preserves_source_graph_and_validates_teaching(monkeypatch):
    bundle=fixture();original=bundle.model_dump_json()
    async def structured(self,instructions,payload,schema):
        if 'overview' in schema['properties']:
            node=payload['components'][0]
            return json.dumps({'overview':'A small module delegates a read operation.','components':[{'id':node['id'],'responsibility':'A source module with an imported dependency.','evidenceIds':node['evidenceIds']}],'systemFlows':[{'id':'ordinary-model-id','title':'Read operation','description':'Inferred from source','steps':[{'nodeId':node['id'],'title':'Read','explanation':'Inspect the implementation','evidenceIds':node['evidenceIds']}]}]})
        lesson=bundle.learningModules[0].model_dump()
        question=bundle.assessmentQuestions[0].model_dump();question['id']='ai-check'
        interview=bundle.interviewQuestions[0].model_dump();interview['id']='ai-interview'
        return json.dumps({'learningModules':[lesson],'assessmentQuestions':[question],'interviewQuestions':[interview]})
    monkeypatch.setattr(GeminiProvider,'structured',structured)
    async with httpx.AsyncClient() as client:result=await enrich(bundle,client)
    validate_references(result)
    assert result.assessmentQuestions[0].id.startswith('ai-assessment-')
    assert result.systemFlows[0].id.startswith('ai-flow-')
    assert bundle.model_dump_json()==original
    assert result.architecture.edges==bundle.architecture.edges
    assert result.importantCode==bundle.importantCode

@pytest.mark.asyncio
async def test_invented_source_is_rejected_without_mutating_bundle(monkeypatch):
    bundle=fixture();original=bundle.model_dump_json()
    async def structured(self,instructions,payload,schema):
        if 'overview' in schema['properties']:
            return json.dumps({'overview':'Invalid claim','components':[{'id':bundle.architecture.nodes[0].id,'responsibility':'Invalid','evidenceIds':['invented']}],'systemFlows':[]})
        return json.dumps({'learningModules':[],'assessmentQuestions':[],'interviewQuestions':[]})
    monkeypatch.setattr(GeminiProvider,'structured',structured)
    async with httpx.AsyncClient() as client:
        with pytest.raises(AnalysisError,match='validation'):await enrich(bundle,client)
    assert bundle.model_dump_json()==original

@pytest.mark.asyncio
async def test_cancel_enrichment_cancels_both_provider_requests(monkeypatch):
    import asyncio
    started=asyncio.Event();count=0;cancelled=0
    async def structured(*args):
        nonlocal count,cancelled
        count+=1
        if count==2:started.set()
        try:await asyncio.Event().wait()
        finally:cancelled+=1
    monkeypatch.setattr(GeminiProvider,'structured',structured)
    async with httpx.AsyncClient() as client:
        task=asyncio.create_task(enrich(fixture(),client))
        await asyncio.wait_for(started.wait(),3)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):await task
    assert cancelled==2
