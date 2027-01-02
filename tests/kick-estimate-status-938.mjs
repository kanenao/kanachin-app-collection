import assert from 'node:assert/strict';
import fs from 'node:fs';
import {estimateKick287} from '../rankings/kick-estimates-shared.mjs';
const html=fs.readFileSync('rankings/v23.html','utf8'),start=html.indexOf('function kickEstimateBasis938('),end=html.indexOf('  const derived=',start);
assert.ok(start>=0&&end>start);
const diagnose=new Function(html.slice(start,end)+';return kickEstimateBasis938;')();
const now=Date.now(),at=now-10000,viewer={viewerObservedAt287:at,viewerObservationVerified287:true},points=Array.from({length:10},(_,i)=>({at:at-(9-i)*60000,value:100+i})),pairs=points.map(p=>[p.at,p.value,10,30]);
const model=(raw,h=points,e=pairs)=>estimateKick287(raw,h,[],now,e);
let d=diagnose(viewer,{},null,points,model(null),now,false);assert.equal(d.raw,'公式同接の最新取得待ち');assert.match(d.detail,/前回の公式観測 .* JST.*代用なし/);assert.equal(model(null).real,null);assert.equal(model(null).power,null);
d=diagnose({...viewer,viewerObservationVerified287:false},{},null,points,model(null),now,true);assert.equal(d.raw,'公式同接の根拠未照合');
let newer=[...points,{at:now-1000,value:110}],e=model(109,newer);assert.equal(e.real,null);assert.equal(e.power,null);assert.equal(diagnose(viewer,{},109,newer,e,now,true).real,'公式同接・保存観測の同期待ち');
e=model(109,points,[]);assert.equal(e.real,null);assert.equal(diagnose(viewer,{},109,points,e,now,true).real,'コメント・発言者観測不足');
e=model(109,points,pairs);assert.ok(Number.isFinite(e.real)&&Number.isFinite(e.power));assert.equal(diagnose(viewer,{},109,points,e,now,true).real,'5分持続参考');
const short=points.slice(-4),shortPairs=pairs.slice(-4);e=model(109,short,shortPairs);assert.ok(Number.isFinite(e.real));assert.equal(e.power,null);assert.equal(diagnose(viewer,{},109,short,e,now,true).power,'10分の持続観測不足');
for(const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Function(m[1]);console.log('Official wait, exact mismatch, missing chat, independent ten-minute gate and recovered unchanged model PASS');
if(process.env.RUN_BROWSER==='1'){
 const {chromium}=await import('playwright'),browser=await chromium.launch({headless:true});
 try{for(const width of [1480,390,320]){for(const stale of [true,false]){const page=await browser.newPage({viewport:{width,height:900}}),t=Date.now(),start=t-900000,viewAt=t-20000,latest=t-10000;
 const values=[100,110,120,130,140,150,175,200,225,250];
 const data=(id,viewers,extra={})=>({id,name:id,title:'fixture',viewers,startedAt:new Date(start).toISOString(),viewerObservedAt287:viewAt,viewerObservationVerified287:true,home:true,...extra});
 const frame={status:'ok',home:true,fetchedAt:new Date(viewAt).toISOString(),stale,entries:[data('alpha',250),data('beta',250),data('gamma',250)]};
 const track=(id,chat,mismatch)=>({id,start,points:[...values.map((v,i)=>[viewAt-(9-i)*60000,v]),...(mismatch?[[latest,260]]:[])],engagement:chat?values.map((v,i)=>[viewAt-(9-i)*60000,v,10,30]):[]});
 const doc={status:'ok',observedAt:t,tracks:[track('alpha',true,false),track('beta',true,true),track('gamma',false,false)],events:[]};
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname==='/rankings/next/kick')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico:{...frame,entries:[]},kick:frame}}});if(u.pathname==='/api/kick-viewer-observations')return r.fulfill({json:doc});return r.fulfill({json:{status:'unavailable'}});});
 await page.goto('https://fixture.local/rankings/next/kick');const card=id=>page.locator('#rows>li,#aiRows>li').filter({hasText:id}).first().locator('.ki-card-counts');
 if(stale){await card('alpha').getByText('公式同接の最新取得待ち',{exact:true}).waitFor();for(const cls of ['raw','real','power']){assert.match(await card('alpha').locator('.'+cls+' b').innerText(),/未判定/);assert.match(await card('alpha').locator('.'+cls).innerText(),/順位未判定/);}assert.doesNotMatch(await card('alpha').innerText(),/250 人/);}
 else{await card('alpha').locator('.real b').filter({hasText:/\d+ 人/}).waitFor();await card('beta').getByText(/公式同接・保存観測の同期待ち・代用なし/).first().waitFor();await card('gamma').getByText(/コメント・発言者観測不足・代用なし/).first().waitFor();for(const id of ['beta','gamma']){assert.match(await card(id).locator('.raw b').innerText(),/250 人/);assert.match(await card(id).locator('.real b').innerText(),/未判定/);assert.match(await card(id).locator('.power b').innerText(),/未判定/);}}
 assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.close();console.log('Actual Kick card estimate diagnosis PASS',width,stale?'stale':'fresh/unsynced/missing/recovered');}}
 }finally{await browser.close();}
}
