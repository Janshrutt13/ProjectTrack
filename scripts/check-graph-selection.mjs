import {chromium,expect} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
try{
 await page.goto('http://127.0.0.1:5173/analyze?example=1');
 await page.getByRole('button',{name:'Architecture',exact:true}).click();
 const node=page.locator('.react-flow__node').first();await expect(node).toBeVisible({timeout:60000});
 await page.waitForTimeout(1000);
 await node.click();
 await expect(page.getByRole('complementary',{name:'Contextual inspector'})).toBeVisible();
 await page.getByRole('button',{name:'Close inspector',exact:true}).click();
 await node.getByRole('button').focus();await page.keyboard.press('Enter');
 await expect(page.getByRole('complementary',{name:'Contextual inspector'})).toBeVisible();
 await page.screenshot({path:'artifacts/graph-selection-verified.png'});
 console.log('Graph pointer and keyboard selection passed');
}finally{await browser.close();}
