import {writeFile} from 'node:fs/promises';
const response=await fetch('http://127.0.0.1:8000/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({repositoryUrl:'sindresorhus/p-limit',useAI:process.argv.includes('--ai')})});
if(!response.ok)throw new Error(`API failed: ${response.status} ${await response.text()}`);
let buffer='',bundle;
const decoder=new TextDecoder();
for await(const chunk of response.body){buffer+=decoder.decode(chunk,{stream:true});const events=buffer.split('\n\n');buffer=events.pop()??'';for(const event of events){const type=event.split('\n').find(l=>l.startsWith('event:'))?.slice(6).trim();const raw=event.split('\n').find(l=>l.startsWith('data:'))?.slice(5);if(!raw)continue;const data=JSON.parse(raw);if(type==='stage')console.log(data.stage);if(type==='warning')console.log('Warning: '+data.message);if(type==='error')throw new Error(data.code+': '+data.message);if(type==='complete')bundle=data;}}
if(!bundle)throw new Error('No final bundle received');
await writeFile('artifacts/live-analysis.json',JSON.stringify(bundle,null,2));
console.log(JSON.stringify({files:bundle.coverageMetadata.analyzedFiles,nodes:bundle.architecture.nodes.length,flows:bundle.systemFlows.length,lessons:bundle.learningModules.length,aiQuestions:bundle.assessmentQuestions.filter(q=>q.id.startsWith('ai-')).length,warnings:bundle.analysisWarnings}));
