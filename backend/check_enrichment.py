"""Manual bounded provider diagnostic; uses the saved public smoke-test bundle."""
import asyncio,json,sys
from datetime import datetime,timezone
from pathlib import Path
import httpx
from app.config import settings
from app.schemas import AnalysisBundle
from app.enrichment import enrich
from app.security import AnalysisError

async def report(response):
    if response.status_code >= 400:
        await response.aread()
        try: message=response.json().get('error',{}).get('message','Provider rejected request')
        except ValueError: message='Provider returned a non-JSON error'
        for secret in (settings.gemini_key,settings.github_token):
            if secret: message=message.replace(secret,'[REDACTED]')
        print('Provider status:',response.status_code,'Reason:',message[:2000],flush=True)

async def main():
    path=Path(__file__).resolve().parents[1]/'artifacts/live-analysis.json'
    report_path=path.with_name('live-enrichment-results.json')
    report={'checkedAt':datetime.now(timezone.utc).isoformat(),'passed':False}
    bundle=AnalysisBundle.model_validate_json(path.read_text(encoding='utf-8'))
    async with httpx.AsyncClient(trust_env=False,event_hooks={'response':[report]}) as client:
        try:
            result=await enrich(bundle,client)
            old_lessons={m.id:m.model_dump() for m in bundle.learningModules}
            changed_lessons=sum(m.model_dump()!=old_lessons.get(m.id) for m in result.learningModules)
            ai_questions=sum(q.id.startswith('ai-') for q in result.assessmentQuestions)
            if not changed_lessons or not ai_questions:
                raise AnalysisError('incomplete_enrichment','No enriched lesson and assessment pair was returned; live teaching verification remains incomplete.',502)
            path.write_text(result.model_dump_json(indent=2),encoding='utf-8')
            report.update(passed=True,changedLessons=changed_lessons,aiQuestions=ai_questions)
            print('Enrichment validated:',ai_questions,'AI questions;',changed_lessons,'enriched lessons',flush=True)
        except AnalysisError as error:
            report.update(code=error.code,message=error.message)
            print(error.code+': '+error.message,flush=True)
            cause=error.__cause__
            if hasattr(cause,'errors'):print([(e['loc'],e['type']) for e in cause.errors()],flush=True)
            elif cause:print('Validation category:',str(cause)[:300],flush=True)
    report_path.write_text(json.dumps(report,indent=2),encoding='utf-8')
    return report['passed']

if __name__=='__main__':sys.exit(0 if asyncio.run(main()) else 1)
