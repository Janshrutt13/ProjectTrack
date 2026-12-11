// Bounded manual live verification: at most one call per action, no retries.
import {readFile,writeFile} from 'node:fs/promises';
import {explanationSchema,parseBundle} from '../src/schemas/analysis.ts';
const bundle=parseBundle(JSON.parse(await readFile('artifacts/live-analysis.json','utf8')));
const file=bundle.importantCode.find(f=>f.path==='index.js')??bundle.importantCode.find(f=>['javascript','typescript'].includes(f.language));
if(!file)throw new Error('A live JavaScript/TypeScript analysis is required.');
const evidence=bundle.evidence.find(e=>e.path===file.path&&e.startLine===1);
if(!evidence)throw new Error('Missing source evidence');
const source={id:evidence.id,path:evidence.path,startLine:evidence.startLine,endLine:Math.min(evidence.endLine,30)};
const report={checkedAt:new Date().toISOString(),repository:bundle.repository,commit:bundle.commitSha,results:[]};
for(const action of ['explain','evaluate','interview']){
 const response=await fetch(`http://127.0.0.1:8000/api/${action}`,{method:'POST',headers:{'Content-Type':'application/json','Origin':'http://127.0.0.1:5173'},body:JSON.stringify({repositoryUrl:bundle.repository,commitSha:bundle.commitSha,evidence:[source],question:action==='explain'?'Explain one responsibility supported by these lines in under 100 words.':`Evaluate this statement against the source, in under 150 words. ${action==='interview'?'Return a source-grounded follow-up question.':''}`,answer:action==='explain'?'':'The excerpt declares implementation details and imports. An import shows a dependency; it does not by itself prove execution order.',history:[],difficulty:'Beginner'}),signal:AbortSignal.timeout(150000)});
 const data=await response.json();
 if(!response.ok){report.results.push({action,status:response.status,error:data.error?.code,message:data.error?.message});console.log(`${action}: ${response.status} ${data.error?.code}`);break;}
 const result=explanationSchema.parse(data);
 if(!result.evidenceIds.length||result.evidenceIds.some(id=>id!==evidence.id))throw new Error('Invalid source reference');
 if(action!=='explain'&&result.verdict==='not_evaluated')throw new Error('The answer was not evaluated');
 if(action==='interview'&&!result.followUp.trim())throw new Error('Missing adaptive follow-up');
 report.results.push({action,status:200,result});console.log(`${action}: 200, validated grounded output`);
}
await writeFile('artifacts/live-followups-results.json',JSON.stringify(report,null,2));
if(report.results.length!==3||report.results.some(r=>r.status!==200))process.exitCode=1;
