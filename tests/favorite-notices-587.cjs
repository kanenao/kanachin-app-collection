'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/v23.html','utf8');
const model=html.slice(html.indexOf('const favoriteAliases587='),html.indexOf('function normalizeFavorites(raw)'));
const defs=String.raw`const validId=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(id);
const validFrame=(f,now)=>f?.status==='ok'&&Array.isArray(f.entries)&&f.entries.length<=150&&Number.isFinite(Date.parse(f.fetchedAt))&&Date.parse(f.fetchedAt)<=now+30000&&now-Date.parse(f.fetchedAt)<=900000;
const staleFrame=(f,now)=>f?.stale===true||now-Date.parse(f.fetchedAt)>(f?.home?180000:120000);
const favoriteKey=(p,id)=>validId(p,id)?p+'|'+id:null;`;
const {creatorFavoriteKey587,creatorFavoriteId587,advanceLiveFavorites587,advanceReservedFavorites587}=new Function(defs+model+'return {creatorFavoriteKey587,creatorFavoriteId587,advanceLiveFavorites587,advanceReservedFavorites587}')();
const base=Date.now(),iso=x=>new Date(x).toISOString(),row=(id,start,user='123456')=>({id,name:'同名',title:'番組',userId:user,providerKind:'user',home:true,overallScore:400,visitors:20,comments:10,startedAt:iso(start)});
const mk=(at,entries)=>({status:'ok',home:true,stale:false,fetchedAt:iso(at),entries});
const key='nico-user|123456',keys=new Set([key,'kick|kicktest']);
assert.equal(creatorFavoriteKey587('nico',row('lv123456',base-2000)),key);
assert.equal(creatorFavoriteKey587('nico',{...row('lv123456',base-2000),publicProfile:{id:'999'}}),null);
assert.equal(creatorFavoriteKey587('nico',{id:'lv123456',channelId:'777',providerKind:'channel'}),'nico-channel|777');
assert.equal(creatorFavoriteId587('nico-channel|777'),'c777');
const a=advanceLiveFavorites587(null,'nico',mk(base,[row('lv123456',base-20000)]),keys,base,base-1000);assert.equal(a.events.length,0);
const b=advanceLiveFavorites587(a.state,'nico',mk(base+20000,[row('lv123457',base+10000),row('lv123458',base+12000,'777777')]),keys,base+20000,base-1000);assert.equal(b.events.length,1);assert.equal(b.events[0].id,'lv123457');
assert.equal(advanceLiveFavorites587(b.state,'nico',mk(base+40000,[row('lv123457',base+10000)]),keys,base+40000,base-1000).events.length,0);
assert.equal(advanceLiveFavorites587(a.state,'nico',{...mk(base+20000,[row('lv123457',base+10000)]),stale:true},keys,base+20000,base-1000).state,null);
assert.equal(advanceLiveFavorites587(null,'nico',mk(base+40000,[row('lv123457',base+10000)]),keys,base+40000,base-1000).events.length,0);
assert.equal(advanceLiveFavorites587(a.state,'nico',mk(base+200000,[row('lv123457',base+180000)]),keys,base+200000,base-1000).events.length,0);
const firstKick=advanceLiveFavorites587(null,'kick',mk(base,[{id:'kicktest',startedAt:iso(base-1000)}]),keys,base,base-1000);
const nextKick=advanceLiveFavorites587(firstKick.state,'kick',mk(base+20000,[{id:'kicktest',startedAt:iso(base+10000)}]),keys,base+20000,base-1000);assert.equal(nextKick.events.length,1);assert.equal(nextKick.events[0].id,'kicktest');
const reserved=(at,rows,complete=true)=>({status:'ok',source:'ニコニコ公式公開予約枠',id:'u123456',checkedAt:at,complete,rows});
const future=(id,start,owner='u123456')=>({id,start,owner,status:'scheduled',name:'対象',title:'予約枠'});
const r1=advanceReservedFavorites587(null,key,reserved(base,[future('lv111111',base+86400000)]),base,base-1000);assert.equal(r1.events.length,0);
const r2=advanceReservedFavorites587(r1.state,key,reserved(base+300000,[future('lv111111',base+90000000),future('lv222222',base+80000000)]),base+300000,base-1000);assert.equal(r2.events.length,1);assert.equal(r2.events[0].id,'lv222222');
assert.equal(advanceReservedFavorites587(r2.state,key,reserved(base+600000,[future('lv222222',base+90000000)]),base+600000,base-1000).events.length,0);
assert.equal(advanceReservedFavorites587(r2.state,key,reserved(base+600000,[future('lv333333',base+90000000,'u999')]),base+600000,base-1000).state,null);
assert.equal(advanceReservedFavorites587(r2.state,key,reserved(base+600000,[],false),base+600000,base-1000).state,null);
(async()=>{
 const {nicoReservedRows587}=await import('../rankings/creator-history.mjs');
 const apiRow=(id,status,start,owner='123456',publicStatus=0)=>({id:{value:id},publicStatus,programProvider:{programProviderId:{value:owner},type:'USER',name:'対象'},program:{title:'予約番組',schedule:{status,beginTime:{seconds:Math.floor(start/1000)}}}});
 const docs={meta:{status:200},data:{hasNext:true,programsList:[apiRow('lv111111','RELEASED',base+86400000),apiRow('lv222222','ENDED',base-86400000)]}};
 const safe=nicoReservedRows587(docs,'u123456',base);assert.equal(safe.complete,true);assert.equal(safe.rows.length,1);
 assert.equal(nicoReservedRows587({...docs,data:{...docs.data,programsList:[apiRow('lv111111','RELEASED',base+86400000)]}},'u123456',base).complete,false);
 assert.equal(nicoReservedRows587({...docs,data:{...docs.data,programsList:[apiRow('lv111111','RELEASED',base+86400000,'777777'),apiRow('lv222222','ENDED',base-86400000)]}},'u123456',base).complete,false);
 const browser=await chromium.launch({headless:true});
 try{
 for(const width of [1440,390]){
  let time=base,session='lv123456',start=base-100000,reserveRows=[future('lv123999',base+86400000)],hits=0;
  const page=await browser.newPage({viewport:{width,height:900}});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(({base})=>{window.__testTime=base;Date.now=()=>window.__testTime;window.__notices=[];window.__permissionCalls=0;
   class MockNotification{static permission='default';static async requestPermission(){window.__permissionCalls++;this.permission='granted';return 'granted';}constructor(title,opts){window.__notices.push({title,opts});}close(){}}
   Object.defineProperty(window,'Notification',{value:MockNotification,configurable:true});
  },{base});
  await page.route('**/*',req=>{const u=new URL(req.request().url());if(u.hostname!=='fixture.test')return req.abort();if(u.pathname==='/rankings/next/niconico')return req.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return req.fulfill({json:{status:'ok',frames:{nico:mk(time,[row(session,start)]),kick:mk(time,[])}}});if(u.pathname==='/api/creator-official-history'&&u.searchParams.get('mode')==='reserved'){hits++;return req.fulfill({json:reserved(time,reserveRows)});}return req.fulfill({json:{status:'unavailable'}});});
  await page.goto('https://fixture.test/rankings/next/niconico');await page.locator('#rows .favorite').first().waitFor();assert.equal(await page.evaluate(()=>window.__permissionCalls),0);assert.equal(hits,0);
  await page.locator('#rows .favorite').first().click();assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('kanachin-ranking-favorites-v1')).includes('nico-user|123456')));
  await page.locator('#favoriteLiveNotice587').click();await page.waitForFunction(()=>document.getElementById('favoriteLiveNotice587').getAttribute('aria-pressed')==='true');assert.equal(await page.evaluate(()=>window.__permissionCalls),1);
  await page.locator('#favoriteReserveNotice587').click();await page.waitForFunction(()=>document.getElementById('favoriteReserveNotice587').getAttribute('aria-pressed')==='true');assert.equal(await page.evaluate(()=>window.__permissionCalls),1);
  async function refresh(next){time=next;await page.evaluate(t=>window.__testTime=t,time);await page.locator('#refresh').click();await page.waitForTimeout(250);}
  await refresh(base+1000);assert.equal(await page.evaluate(()=>window.__notices.length),0);
  session='lv123457';start=base+5000;await refresh(base+20000);await page.waitForFunction(()=>window.__notices.length===1);assert(await page.evaluate(()=>window.__notices[0].title.includes('配信開始')));
  await refresh(base+40000);assert.equal(await page.evaluate(()=>window.__notices.length),1);
  reserveRows=[future('lv123999',base+90000000),future('lv124000',base+80000000)];await refresh(base+310000);await page.waitForFunction(()=>window.__notices.length===2);assert(await page.evaluate(()=>window.__notices[1].title.includes('公開予約枠')));
  await page.locator('#favoriteLiveNotice587').click();await page.waitForFunction(()=>document.getElementById('favoriteLiveNotice587').getAttribute('aria-pressed')==='false');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.equal(errors.length,0,errors.join('\n'));await page.close();
 }

 const context=await browser.newContext({viewport:{width:1200,height:800}});let now=base,session='lv123456',start=base-20000;
 await context.addInitScript(({base})=>{window.__testTime=base;Date.now=()=>window.__testTime;window.__notices=[];if(!localStorage.getItem('kanachin-ranking-favorites-v1'))localStorage.setItem('kanachin-ranking-favorites-v1',JSON.stringify(['nico|lv123456']));class TestNotice{static permission='granted';static async requestPermission(){return 'granted';}constructor(title,opts){window.__notices.push({title,opts});}close(){}}Object.defineProperty(window,'Notification',{value:TestNotice,configurable:true});},{base});
 await context.route('**/*',req=>{const u=new URL(req.request().url());if(u.hostname!=='fixture.test')return req.abort();if(u.pathname==='/rankings/next/niconico')return req.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return req.fulfill({json:{status:'ok',frames:{nico:mk(now,[row(session,start)]),kick:mk(now,[])}}});return req.fulfill({json:{status:'unavailable'}});});
 const first=await context.newPage();await first.goto('https://fixture.test/rankings/next/niconico');await first.waitForFunction(()=>JSON.parse(localStorage.getItem('kanachin-ranking-favorites-v1')).includes('nico-user|123456'));assert.equal(await first.evaluate(()=>window.__notices.length),0);
 await first.locator('#favoriteLiveNotice587').click();await first.waitForFunction(()=>document.getElementById('favoriteLiveNotice587').getAttribute('aria-pressed')==='true');
 const second=await context.newPage();await second.goto('https://fixture.test/rankings/next/niconico');await second.locator('#rows .favorite').first().waitFor();
 async function both(t){now=t;for(const p of [first,second])await p.evaluate(t=>window.__testTime=t,now);await Promise.all([first,second].map(p=>p.locator('#refresh').click()));await first.waitForTimeout(400);}
 await both(base+1000);session='lv123457';start=base+5000;await both(base+20000);const total=(await first.evaluate(()=>window.__notices.length))+(await second.evaluate(()=>window.__notices.length));assert.equal(total,1,'same creator/session across two tabs emitted once');await context.close();
 }finally{await browser.close();}
 console.log('Favorite creator identity, opt-in, live/recovery and new reservation notifications, no duplicate, desktop/mobile PASS');
})().catch(e=>{console.error(e);process.exit(1)});
