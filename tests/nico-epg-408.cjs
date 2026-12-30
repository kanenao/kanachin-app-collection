'use strict';
const fs=require('fs'),assert=require('node:assert/strict');
module.exports=async browser=>{
 const {parseRecent408,parseTimetable408,nicoEpg408}=await import('../rankings/nico-epg-408.mjs');
 const now=Date.now(),date=new Date(now+9*3600000).toISOString().slice(0,10),start=Date.parse(date+'T00:00:00+09:00'),stamp=new Date(now).toISOString();
 const recent=Array.from({length:75},(_,i)=>({id:'lv88'+String(i).padStart(4,'0'),title:'公開番組 '+i,providerType:'community',programProvider:{id:String(12000+i),name:'出演者 '+String(i).padStart(3,'0'),icon:'https://img.nicoprofile.nimg.jp/usericon/1/123.jpg'},liveCycle:'ON_AIR',beginAt:now-60000*(i+1),endAt:now+60000}));
 const result0=parseRecent408(JSON.stringify({meta:{statusCode:200,totalCount:75},data:recent.slice(0,70)}),now,0),result1=parseRecent408(JSON.stringify({meta:{statusCode:200,totalCount:75},data:recent.slice(70)}),now,1);
 assert.equal(result0.more,true);assert.equal(result1.more,false);assert.equal(result1.rows.length,5);assert.ok(result0.rows.every(r=>r.status==='live'&&r.end===now+60000&&r.endKind==='scheduled'&&r.endCheckedAt===now));
 const official=[{nicoliveProgramId:'lv990001',title:'公式番組・終了',providerType:'official',socialGroup:{id:'ch100001',name:'公式A'},beginTime:Math.floor((now-600000)/1000),endTime:Math.floor((now-300000)/1000),status:'ENDED'},{nicoliveProgramId:'lv990002',title:'公式番組・予定',providerType:'official',socialGroup:{id:'ch100002',name:'公式B'},beginTime:Math.floor((now+600000)/1000),scheduledEndTime:Math.floor((now+1200000)/1000),status:'RELEASED'}];
 const timetable='<div data-props="'+JSON.stringify({view:{pageName:'TimetablePage',date:now,programs:official}}).replaceAll('"','&quot;')+'"></div>',sched=parseTimetable408(timetable,now,date);
 assert.ok(sched.rows.some(r=>r.status==='ended')||now-start<600000);assert.ok(sched.rows.some(r=>r.status==='scheduled')||start+86400000-now<600000);
 const mem=new Map(),requests=[];const args={read:async url=>{requests.push(url);return JSON.stringify({meta:{statusCode:200,totalCount:75},data:recent.slice(0,70)})},cache:{match:async k=>mem.get(k.url)?.clone(),put:async(k,v)=>mem.set(k.url,v.clone())},json:(d,s=200,c='no-store')=>new Response(JSON.stringify(d),{status:s,headers:{'Cache-Control':c}})};
 const route=new Request('https://fixture.test/api/nico-epg?kind=live&page=0');
 assert.equal((await nicoEpg408(route,args,now)).status,200);assert.equal((await nicoEpg408(route,args,now)).status,200);assert.equal(requests.length,1);assert.equal((await nicoEpg408(new Request('https://fixture.test/api/nico-epg?kind=live&page=80'),args,now)).status,400);
 const html=fs.readFileSync('rankings/v23.html','utf8'),frame={status:'ok',home:true,stale:false,fetchedAt:stamp};
 // Duplicate official row must not create a second program or channel.
 const nico={...frame,entries:[{id:recent[0].id,userId:recent[0].programProvider.id,name:recent[0].programProvider.name,title:recent[0].title,startedAt:new Date(recent[0].beginAt).toISOString(),overallScore:8,live:true}]};
 const kick={...frame,entries:[]};
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));const hits=[];
  await page.clock.install({time:new Date(now)});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick}}});if(u.pathname==='/api/nico-epg'){hits.push(u.search);if(u.searchParams.get('kind')==='reserved')return r.fulfill({json:{status:'ok',query:u.searchParams.get('query'),page:Number(u.searchParams.get('page')),checkedAt:now,total:0,rows:[],more:false}});return r.fulfill({json:u.searchParams.get('kind')==='schedule'?sched:u.searchParams.get('page')==='0'?result0:result1});}if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  await page.goto('https://fixture.test/rankings/next');await page.locator('#rows li').first().waitFor();assert.equal(hits.length,0);
  await page.locator('[data-metric="programGuide"]').click();const host=page.locator('#programGuideCenter');await host.locator('.epg-source408').filter({hasText:'75番組／公式掲載 75件'}).waitFor();assert.equal(hits.filter(x=>!x.includes('kind=reserved')).length,3);await host.locator('.epg-source408').filter({hasText:'4ページ取得'}).waitFor();assert.equal(hits.filter(x=>x.includes('kind=reserved')).length,4);
  assert.match(await host.locator('.epg-summary').innerText(),/配信中 75件/);assert.equal(await host.locator('.epg-tv-header').count(),width===1480?24:12);
  const pager=host.locator('.epg-page408 select');await pager.selectOption(String((await pager.locator('option').count())-1));assert.ok(await host.locator('.epg-tv-header').count()>0);
  const search=host.getByRole('searchbox',{name:'配信者・番組検索'});await search.fill('出演者 074');await search.press('Tab');
  assert.equal(await host.locator('.epg-tv-header').count(),1);assert.match(await host.locator('.epg-tv-header').innerText(),/出演者 074/);assert.equal(await host.locator('a.epg-tv-program').first().getAttribute('href'),'/rankings/watch?platform=nico&id='+recent[74].id);
  assert.equal(await host.locator('.epg-tv-axis span').count(),24);assert.ok(await host.locator('.epg-tv-scroll').evaluate(n=>n.scrollHeight>n.clientHeight));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);assert.deepEqual(errors,[]);
  await page.close();console.log('Nico EPG all public pages, dedup, date, search, 24h axis, pagination and viewport',width,'PASS');
 }
};
