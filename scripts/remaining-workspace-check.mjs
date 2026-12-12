import {chromium,expect as baseExpect} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
const expect=baseExpect.configure({timeout:30000});
const fixture=JSON.parse(await readFile('public/fixtures/field-notes.json','utf8'));
// This suite exercises real-analysis behavior with mocked provider responses.
fixture.fixture=false;
fixture.repository='https://github.com/test/project';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));
const home='http://127.0.0.1:5173';
async function section(name){await page.getByRole('complementary',{name:'Workspace navigation',exact:true}).getByRole('button',{name,exact:true}).click();}
async function imported(bundle){await page.goto(home+'/analyze');await page.getByLabel('Import analysis bundle').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bundle))});await expect(page.getByRole('heading',{name:"A map of what you've built."})).toBeVisible();}
async function exported(){await page.getByRole('button',{name:'Export',exact:true}).click();const waiting=page.waitForEvent('download');await page.getByRole('button',{name:'Download complete JSON',exact:true}).click();const download=await waiting;await download.saveAs('artifacts/remaining-roundtrip.json');await page.getByRole('button',{name:'Close export panel',exact:true}).click();return JSON.parse(await readFile('artifacts/remaining-roundtrip.json','utf8'));}
try{
 await imported(fixture);await section('Learning path');await page.getByRole('button',{name:'Mark as studied',exact:true}).click();
 await page.getByRole('button',{name:'Export',exact:true}).click();await page.getByRole('checkbox').check();
 await expect(page.getByRole('status')).toContainText('Analysis saved');
 await page.goto(home+'/analyze');await page.getByRole('button',{name:'Restore saved analysis'}).click();
 await section('Learning path');await expect(page.getByRole('button',{name:'Marked as studied',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Next lesson',exact:true}).click();await page.getByRole('button',{name:'Mark as studied',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>new Promise((resolve,reject)=>{const open=indexedDB.open('projecttrack-local',1);open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result;const get=db.transaction('analysis').objectStore('analysis').get('current');get.onsuccess=()=>{resolve(get.result?.learningProgress.studied.length??0);db.close();};get.onerror=()=>{reject(get.error);db.close();};};}))).toBe(2);
 await page.getByRole('button',{name:'Export',exact:true}).click();await page.getByRole('button',{name:'Clear local analysis and progress'}).click();
 await page.getByRole('button',{name:'Restore saved analysis'}).click();await expect(page.getByRole('alert')).toContainText('No analysis is saved');
 checks.push('IndexedDB save, reload, restore, continued autosave and clear');
 for(const [code,message] of [['repository_unavailable','Repository unavailable.'],['repository_limit','Repository exceeds the configured safety limit.'],['github_rate_limit','GitHub rate limit reached.']]){
  await page.route('**/api/analyze',r=>r.fulfill({status:200,contentType:'text/event-stream',body:`event: error\ndata: ${JSON.stringify({code,message})}\n\n`}));
  await page.goto(home+'/analyze?repo=test/project');await expect(page.getByRole('alert')).toContainText(message);await expect(page.getByRole('button',{name:'Retry analysis'})).toBeVisible();await page.unroute('**/api/analyze');
 }
 await page.goto(home+'/analyze');await page.getByLabel('Import analysis bundle').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{invalid')});await expect(page.getByRole('alert')).toContainText('not a compatible');
 const unsupported=structuredClone(fixture);Object.assign(unsupported,{architecture:{nodes:[],edges:[],groups:[]},knowledgeGraph:{nodes:[],edges:[],groups:[]},systemFlows:[],learningModules:[],assessmentQuestions:[],interviewQuestions:[],analysisWarnings:['Unsupported language: no JavaScript or TypeScript source was found.']});unsupported.coverageMetadata.partial=true;
 await imported(unsupported);await section('Learning path');await expect(page.getByRole('heading',{name:'No grounded lessons available'})).toBeVisible();
 checks.push('repository, size, rate-limit, malformed import and unsupported-language UI states');

 // Controlled streaming fetch tests use the real frontend decoder/state logic.
 await page.addInitScript(({bundle})=>{
  const original=window.fetch.bind(window);
  window.fetch=(url,options)=>{
   if(String(url)!=='/api/analyze')return original(url,options);
   const stream=new ReadableStream({start(controller){
    const send=(type,data)=>controller.enqueue(new TextEncoder().encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`));
    send('stage',{stage:'Retrieving snapshot'});
    window.testPartial=()=>send('partial',bundle);
    window.testComplete=()=>{send('complete',{...bundle,overview:'Enriched briefing received.'});controller.close();};
    options.signal.addEventListener('abort',()=>controller.error(new DOMException('Cancelled','AbortError')),{once:true});
   }});
   return Promise.resolve(new Response(stream,{headers:{'Content-Type':'text/event-stream'}}));
  };
 },{bundle:fixture});
 await page.goto(home+'/analyze?repo=test/project');await page.getByRole('button',{name:'Cancel analysis'}).click();await expect(page.getByRole('heading',{name:'Analysis cancelled.'})).toBeVisible();
 await page.getByRole('button',{name:'Retry analysis'}).click();await expect(page.getByText('Retrieving snapshot',{exact:true}).first()).toBeVisible();
 await page.evaluate(()=>window.testPartial());await page.getByRole('button',{name:'Explore partial results'}).click();await section('Learning path');await page.getByRole('button',{name:'Mark as studied',exact:true}).click();await page.evaluate(()=>window.testComplete());
 await expect(page.getByRole('button',{name:'Marked as studied',exact:true})).toBeVisible();await section('Overview');await expect(page.getByText('Enriched briefing received.',{exact:true})).toBeVisible();
 await page.goto(home+'/analyze?repo=test/project');await expect(page.getByRole('button',{name:'Cancel analysis'})).toBeVisible();await page.evaluate(()=>window.testPartial());await page.getByRole('button',{name:'Explore partial results'}).click();await page.getByRole('button',{name:'Cancel enrichment'}).click();await section('Code explorer');await expect(page.locator('.source-code')).toBeVisible();
 checks.push('retrieval cancellation, partial-to-final progress preservation and enrichment cancellation');

 const large=structuredClone(fixture),file=large.importantCode[0];file.content=Array.from({length:1200},(_,i)=>`export const value${i+1} = ${i+1};`).join('\n');file.symbols.push({name:'lateSymbol',kind:'function',startLine:1050,endLine:1052});
 const evidence={...large.evidence[0],id:'late-evidence',path:file.path,startLine:1050,endLine:1052};large.evidence.push(evidence);large.learningModules[0].evidenceIds=[evidence.id];
 for(let i=0;i<100;i++){const n={...large.architecture.nodes[0],id:`extra-${i}`,label:`Module ${i}`,group:'large-test'};large.architecture.nodes.push(n);large.knowledgeGraph.nodes.push(n);}large.architecture.groups.push('large-test');large.knowledgeGraph.groups.push('large-test');
 await imported(large);await section('Architecture');await expect(page.locator('.react-flow__node').first()).toBeVisible();expect(await page.locator('.react-flow__node').count()).toBeLessThanOrEqual(80);
 await page.getByLabel('Graph view',{exact:true}).selectOption('system');await page.locator('.graph-text summary').click();await page.locator('.graph-text button').filter({hasText:'large-test — module group'}).click();await expect(page.getByLabel('Graph group',{exact:true})).toHaveValue('large-test');
 await section('Learning path');await page.locator('.evidence-list button').filter({hasText:'L1050'}).click();await expect(page.locator('.source-line.highlighted').first()).toContainText('value1050');expect(await page.locator('.source-line').count()).toBeLessThanOrEqual(200);
 await page.getByRole('button',{name:'Previous source page'}).click();await expect(page.getByText('Lines 801–1000 of 1200',{exact:true})).toBeVisible();
 checks.push('large graph cap/group expansion, exact evidence navigation and bounded code pagination');

 const aiBundle=structuredClone(fixture);aiBundle.fixture=false;await imported(aiBundle);
 const aiCalls=[];
 await page.route('**/api/interview',async route=>{const request=route.request().postDataJSON();aiCalls.push(request);await route.fulfill({json:{title:'Grounded review',text:'Good source reference; explain failure handling.',evidenceIds:request.evidence.map(e=>e.id),classification:'inferred',rubricFeedback:['Revision: distinguish imported dependencies from runtime guarantees.'],followUp:'How would this boundary handle a rejected dependency?',verdict:'partial'}});});
 await page.route('**/api/evaluate',async route=>{const request=route.request().postDataJSON();await route.fulfill({json:{title:'Written evaluation',text:'Revise the failure reasoning.',evidenceIds:request.evidence.map(e=>e.id),classification:'inferred',rubricFeedback:['Cite the error path.'],followUp:'',verdict:'partial'}});});
 await section('Mock interview');await page.getByRole('button',{name:'Start practice'}).click();await page.getByLabel('Your answer',{exact:true}).fill('This source imports a persistence boundary.');await page.getByRole('button',{name:'Submit for self-review'}).click();await page.getByRole('button',{name:'Get adaptive follow-up'}).click();await expect(page.locator('.ai-result')).toBeVisible();await page.getByRole('button',{name:'Next question'}).click();await expect(page.getByRole('heading',{name:'How would this boundary handle a rejected dependency?'})).toBeVisible();
 await page.getByLabel('Your answer',{exact:true}).fill('I would inspect the rejection path and test propagation.');await page.getByRole('button',{name:'Submit for self-review'}).click();await page.getByRole('button',{name:'Get adaptive follow-up'}).click();await expect(page.locator('.ai-result')).toBeVisible();expect(aiCalls[1].evidence).toEqual(aiCalls[0].evidence);
 await section('Assessments');const written=aiBundle.assessmentQuestions.find(q=>!q.options.length);await page.locator('.question-list button').filter({hasText:written.prompt}).click();await page.getByLabel('Your reasoning').fill('The dependency may reject; the source must determine how callers handle it.');await page.getByRole('button',{name:'Evaluate written answer'}).click();await expect(page.getByRole('heading',{name:'Feedback',exact:true})).toBeVisible();
 const saved=await exported();expect(saved.assessmentHistory.at(-1).questionId).toBe(written.id);expect(saved.assessmentHistory.at(-1).result).toBe('needs revision');expect(Object.keys(saved.generatedExplanations).length).toBeGreaterThanOrEqual(3);await imported(saved);const restored=await exported();expect(restored.generatedExplanations).toEqual(saved.generatedExplanations);expect(restored.interviewHistory).toEqual(saved.interviewHistory);
 checks.push('mocked AI adaptive evidence, assessment verdict targeting and cached-result JSON round-trip');
 if(errors.length)throw new Error(errors.join('\n'));
 await writeFile('artifacts/remaining-workspace-results.json',JSON.stringify({passed:true,checks,errors,ai:'Mocked provider responses; no live AI claim'},null,2));console.log(checks.join('\n'));
}finally{await browser.close();}
