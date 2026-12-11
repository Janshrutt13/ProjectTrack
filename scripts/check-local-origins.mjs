import {chromium,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:5173';
const checks=[];
for(const origin of ['http://127.0.0.1:5173','http://localhost:5173','http://127.0.0.1:5174']){
 const response=await fetch(base+'/api/analyze',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({repositoryUrl:'invalid'})});
 const data=await response.json();
 expect(response.status).toBe(origin.endsWith(':5174')?403:400);
 expect(data.error.code).toBe(origin.endsWith(':5174')?'origin_denied':'invalid_repository');
 checks.push({origin,status:response.status,code:data.error.code});
}
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 await page.route('**/api/analyze',route=>route.fulfill({status:403,json:{error:{code:'origin_denied',message:'This origin is not allowed.'}}}));
 await page.goto(base+'/analyze?repo=test/project');
 await expect(page.getByRole('alert')).toHaveText('This origin is not allowed.');
 await writeFile('artifacts/local-origin-results.json',JSON.stringify({checkedAt:new Date().toISOString(),passed:true,checks,misleadingConnectionHintRemoved:true},null,2));
 console.log('Allowed frontend origins, rejected alternate port and accurate error message verified.');
}finally{await browser.close();}
