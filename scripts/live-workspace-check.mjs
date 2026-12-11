import {chromium,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:5173/analyze');
 await page.getByLabel('Import analysis bundle').setInputFiles('artifacts/live-analysis.json');
 await expect(page.getByRole('heading',{name:"A map of what you've built."})).toBeVisible({timeout:30000});
 await page.getByRole('button',{name:'Code explorer',exact:true}).click();
 await expect(page.locator('.source-code')).toBeVisible({timeout:30000});
 const reply=page.waitForResponse(r=>r.url().endsWith('/api/explain'),{timeout:150000});
 await page.getByRole('button',{name:'Request grounded AI explanation',exact:true}).click();
 const response=await reply;
 if(response.ok())await expect(page.locator('.ai-result')).toBeVisible({timeout:10000});
 else await expect(page.locator('.ai-assist [role=alert]')).toBeVisible({timeout:10000});
 await page.screenshot({path:'artifacts/live-source-explanation.png'});
 if(errors.length)throw Error(errors.join('\n'));
 await writeFile('artifacts/live-workspace-results.json',JSON.stringify({importedLiveBundle:true,sourceVisible:true,explanationStatus:response.status(),errors},null,2));
 console.log('Live workspace imported; source explanation HTTP status:',response.status());
}finally{await browser.close();}
