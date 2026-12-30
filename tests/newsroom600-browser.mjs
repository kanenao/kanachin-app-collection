import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {draft,edition600 as e} from './newsroom600.mjs';
import {makeAuthorizedReport530} from '../rankings/authorized-local-material-530.mjs';
const browser=await chromium.launch({headless:true});
try{
 const report=makeAuthorizedReport530(draft);
 const entry={id:draft.id,name:'動作検証',title:'調理実演',startedAt:draft.start,visitors:100,comments:10};
 const f={status:'ok',home:true,fetchedAt:new Date().toISOString(),entries:[entry]};
 for(const width of [1360,390,320]){
  const page=await browser.newPage({viewport:{width,height:890}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/rankings/next'||path==='/admin/live-reporter')return route.fulfill({contentType:'text/html',body:path.includes('admin')?fs.readFileSync('rankings/live-reporter-auto-330.html'):createRequire(import.meta.url)('./editorial-enabled-fixture-803.cjs')(fs.readFileSync('rankings/v23.html','utf8'))});
   if(path==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{nico:f,kick:{...f,entries:[]}}}});
   if(path==='/api/live-ai-desk')return route.fulfill({json:{status:'ok',reports:[report]}});
   return route.fulfill({json:{status:'unavailable'}});
  });
  await page.goto('https://fixture.local/rankings/next');
  const click=async key=>{
   const b=page.locator('button[data-metric="'+key+'"]');
   if(!await b.isVisible()&&await page.locator('#navExpand380').isVisible())await page.locator('#navExpand380').click();
   await b.click();
  };
  for(const [metric,selector,copy] of [['aiNews','.news-report',e.flash],['aiPaper','.paper-article',e.paper],['aiArticle','[data-content-article534]',e.article]]){
   await click(metric);
   const box=page.locator('#editorialRows '+selector).first();
   await box.locator('.edition-source600').waitFor({timeout:12000});
   const text=await box.innerText();
   assert.ok(text.includes(copy));assert.match(text,/応援表現 5件/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await page.goto('https://fixture.local/admin/live-reporter');
  await page.locator('#localDraft530').setInputFiles({name:'draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(draft))});
  await page.locator('#localPreview530').waitFor();
  const text=await page.locator('#localPreview530').innerText();
  for(const v of [e.headline,e.flash,e.paper,e.article])assert.ok(text.includes(v));
  assert.equal(await page.locator('#localPublish530').isEnabled(),false);
  assert.deepEqual(errors,[]);await page.close();console.log('Reviewed copy, preview and three layouts PASS',width);
 }
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 let received;
 await page.route('http://127.0.0.1:32180/**',route=>{
  const r=route.request(),path=new URL(r.url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:fs.readFileSync('tools/newsroom600.html')});
  if(path==='/programs')return route.fulfill({json:{programs:[{p:'nico',id:draft.id,start:draft.start,name:'試験',title:'試験放送'}],audio:true}});
  if(path==='/analyze'){received=r.postDataJSON();return route.fulfill({json:{status:'ok',draft}});}
  return route.abort();
 });
 await page.addInitScript(()=>{
  navigator.mediaDevices.getDisplayMedia=async opts=>{
   const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
   canvas.width=512;canvas.height=288;
   const stream=canvas.captureStream(8);
   window.testStream=stream;
   stream.getVideoTracks()[0].getSettings=()=>({displaySurface:'browser'});
   const timer=setInterval(()=>{g.fillStyle=Date.now()%2?'#187fca':'#521399';g.fillRect(0,0,512,288);if(!stream.active)clearInterval(timer)},110);
   if(opts.audio){
    const ac=window.fixtureContext=new AudioContext(),dest=ac.createMediaStreamDestination();
    const zero=ac.createConstantSource();zero.offset.value=0;zero.connect(dest);zero.start();await ac.resume();
    stream.addTrack(dest.stream.getAudioTracks()[0]);
   }
   return stream;
  };
 });
 await page.goto('http://127.0.0.1:32180/');
 await page.waitForFunction(()=>document.querySelector('#program').options.length);
 assert.equal(await page.isEnabled('#go'),false);
 for(const i of ['rights','comments','speech'])await page.check('#'+i);
 await page.click('#go');
 try{await page.locator('#result').waitFor({timeout:42000})}
 catch(err){console.error(await page.innerText('#status'),errors);throw err}
 assert.ok(received.pcm&&Buffer.from(received.pcm,'base64').length>=23*32000);
 assert.equal(Buffer.from(received.frames,'base64').readUInt16BE(),0xffd8);
 assert.equal(await page.evaluate(()=>window.testStream.active),false);
 assert.deepEqual(errors,[]);console.log('24 s canvas tab and silent Web Audio input, JPEG/PCM, automatic stop PASS');
}finally{await browser.close()}
