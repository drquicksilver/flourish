import {serve} from '../../../tools/serve.js'
import {CARDS} from '../../../src/state.js'
import {cards} from '../../../design-review/cases.js'
import {chromium} from 'playwright'
const site=await serve(), browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try {
for(const name of ['folio','pair','crest','writing']){
 const page=await browser.newPage({viewport:{width:420,height:900},deviceScaleFactor:2})
 const {text,set}=cards[name]||CARDS.folio
 const show='ink'
 if(name!=='writing')await page.route('**/src/sheet.js',async r=>{let response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace(/this.canSim = !!.*;/, 'this.canSim = false;')})})
 await page.route(/fonts\.google/,r=>r.fulfill({body:''}))
 await page.route('**/src/app.js',async r=>{let response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('let quality = 1;', 'let quality = 0.065;')})})
 await page.addInitScript(s=>localStorage.setItem('rhythm-bench-1',JSON.stringify(s)),{show,cam:'whole',text,A:set})
 await page.goto(site.url)
 await page.addStyleTag({content:'.sheet{height:300px!important;width:420px!important}'})
 async function capture(label){
 await page.waitForSelector('#sheets[aria-busy=false]',{timeout:600000})
 console.log(label,await page.locator('#nogl').innerText(),await page.locator('#c0').boundingBox())
 await page.locator('#c0').screenshot({path:'review/ios-visual/studio/'+label+'.png',timeout:180000})
 }
 if(name==='writing'){
 await page.locator('#scrub').evaluate(e=>{e.value=435;e.dispatchEvent(new Event('input'))})
 await capture('writing')
 }
 await page.click('#skip',{timeout:180000})
 await capture(name==='writing'?'dry':name+'-proof')
 await page.close()
}
}finally{await browser.close();site.close()}
