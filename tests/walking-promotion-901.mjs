import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['rankings/watch-home-731.mjs'],bundle:true,keepNames:true,format:'esm',platform:'browser',write:false});
const mod=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const html=mod.watchHomeHtml731(),end=Date.parse('2027-01-01T13:41:28+09:00');
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
const browser=await chromium.launch({headless:true});
try{
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date(end-10000)});
  await page.clock.pauseAt(new Date(end-9000));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='fixture.test'&&u.pathname==='/KANACHINTV')return r.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/api/home-ranking-data'){const p=u.searchParams.get('lite');requests.push(p);return r.fulfill({json:{frames:{[p]:{status:'ok',home:true,fetchedAt:new Date(end-9000).toISOString(),entries:[]}}}});}
   if(u.pathname==='/api/nico-epg'){requests.push('epg');return r.fulfill({json:{status:'ok',page:0,checkedAt:end-9000,total:0,rows:[],more:false}});}
   if(u.pathname==='/api/ranking-fallback')return r.fulfill({json:{status:'unavailable'}});
   if(r.request().resourceType()==='image')return r.abort();
   throw Error('Unexpected request '+u.pathname);
  });
  await page.goto('https://fixture.test/KANACHINTV');
  const panel=page.locator('#walking746');
  await panel.waitFor({state:'visible'});
  assert.equal(await panel.locator('a[href="/rankings/kick-walking-2026"]').count(),1);
  assert.equal(await panel.locator('a[href="/KANACHINTV/kick-walking-2026"]').count(),1);
  await page.clock.fastForward(10000);
  await panel.waitFor({state:'hidden'});
  assert.equal(await panel.locator('a[href="/rankings/kick-walking-2026"]').count(),1);
  assert.equal(await page.locator('iframe').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.goto('https://fixture.test/KANACHINTV');
  assert.equal(await panel.isVisible(),false);
  await page.close();
  console.log('PASS: event banner hides at closure without removing archive links, width',width);
 }
}finally{await browser.close();}
