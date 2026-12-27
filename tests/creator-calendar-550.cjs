'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('rankings/creator.html','utf8'),begin=html.indexOf('/* Creator calendar:'),end=html.indexOf('let calSelected550=',begin);
const model=new Function(html.slice(begin,end)+'\nreturn {calBuild550,calEntries550,calKind550,calMonthDays550,calShiftMonth550,calDay550,calDuration550}')();
const {calBuild550,calEntries550,calKind550,calMonthDays550,calShiftMonth550,calDay550,calDuration550}=model;
const now=Date.parse('2026-12-28T03:00:00+09:00'),start=Date.parse('2026-12-26T23:30:00+09:00'),first=start+60000,last=start+5400000,ended=start+7200000,id='u42',slug='calendarfixture',uuid='12345678-1234-1234-1234-123456789abc';
const daily=[{creator:id,platform:'nico',date:'2026-12-25',ranks:{followers:{lastValue:42}}}];
function saved(platform,program,extra={}){return {platform,creator:id,program,slug,title:'保存番組',startedAt:start,firstSeen:first,lastSeen:last,bestRank:3,lastRank:4,samples:2,metrics:{},...extra};}
function official(platform,program,extra={}){return {program,title:'公式番組',startedAt:start,endedAt:platform==='nico'?ended:null,duration:platform==='kick'?3600:null,live:false,url:platform==='nico'?'https://live.nicovideo.jp/watch/'+program:'https://kick.com/'+slug+'/videos/'+program,...extra};}
const nicoSaved=saved('nico','lv123456'),nicoOfficial=official('nico','lv123456');
const n=calBuild550([nicoSaved,saved('nico','lv999999',{creator:'u43'}),saved('nico','lv777777',{startedAt:now+1})],[nicoOfficial,official('nico','lv999999',{url:'https://evil.invalid/watch/lv999999'})],daily,'nico',id,slug,now);
assert.equal(n.items.length,1);assert.equal(n.items[0].official,true);assert.equal(n.items[0].saved,true);assert.equal(n.items[0].end,ended);
assert.equal(calEntries550(n,'2026-12-26').length,1);assert.equal(calEntries550(n,'2026-12-27').length,1);assert.equal(calEntries550(n,'2026-12-28').length,0);
assert.equal(calKind550(calEntries550(n,'2026-12-26'),'2026-12-26',false,'2026-12-28'),'start');assert.equal(calKind550(calEntries550(n,'2026-12-27'),'2026-12-27',false,'2026-12-28'),'continued');
assert.equal(calKind550([], '2026-12-25',n.ranks.has('2026-12-25'),'2026-12-28'),'rank');assert.equal(calKind550([], '2026-12-24',false,'2026-12-28'),'unknown');assert.equal(calKind550([], '2026-12-29',false,'2026-12-28'),'future');
const k=calBuild550([saved('kick',slug)],[official('kick',uuid)],[],'kick',id,slug,now);assert.equal(k.items.length,1);assert.equal(k.items[0].url,'https://kick.com/'+slug+'/videos/'+uuid);assert.equal(k.items[0].end,null);assert.equal(k.items[0].vodDuration,3600000);assert.equal(k.items[0].last,last);
const k2=calBuild550([saved('kick',slug)],[official('kick',uuid),official('kick','ab345678-1234-1234-1234-123456789abc')],[],'kick',id,slug,now);assert.equal(k2.items.length,3);assert.ok(!k2.items.some(r=>r.saved&&r.official),'ambiguous time must not merge');
assert.equal(calMonthDays550('2028-02').days.length,29);assert.equal(calShiftMonth550('2026-01',-1),'2025-12');assert.equal(calDay550(Date.parse('2026-12-26T15:00:00Z')),'2026-12-27');assert.equal(calDuration550(7200000),'2時間0分');
console.log('Creator calendar model: exact creator/session, rejected wrong owner and URL, dedup, JST midnight, unknown/future/rank-only, month/leap PASS');
if(process.argv.includes('--model-only'))process.exit(0);
const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320])for(const platform of ['nico','kick']){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const program=platform==='nico'?'lv123456':slug,theOfficial=platform==='nico'?nicoOfficial:official('kick',uuid),olderStart=Date.parse('2026-11-20T12:00:00+09:00');
 await page.route('**/*',async route=>{const u=new URL(route.request().url());switch(u.pathname){
 case '/rankings/creator':return route.fulfill({contentType:'text/html',body:html});
 case '/api/creator-records':return route.fulfill({json:{status:'ok',profile:{name:'カレンダー配信者',slug},rows:u.searchParams.has('before')?[saved(platform,platform==='nico'?'lv654321':slug,{startedAt:olderStart,firstSeen:olderStart,lastSeen:olderStart+60000})]:[saved(platform,program)],nextCursor:u.searchParams.has('before')?null:'fixture-cursor'}});
 case '/api/creator-official-history':return route.fulfill({json:{status:'ok',rows:[theOfficial],hasNext:false}});
 case '/api/creator-daily':return route.fulfill({json:{status:'ok',rows:[{...daily[0],platform}],nextCursor:null}});
 default:return route.fulfill({json:{status:'unavailable',rows:[]}});}});
 try{await page.clock.install({time:new Date(now)});await page.goto('https://fixture.local/rankings/creator?platform='+platform+'&id='+id+(platform==='kick'?'&slug='+slug:''));
  const cal=page.locator('#creatorCalendar550'),day=d=>cal.locator('[data-date="'+d+'"]');await page.locator('#calScope550').filter({hasText:/公式公開履歴 1件/}).waitFor();assert.match(await cal.locator('#calSummary550').innerText(),/2日.*1件/);assert.equal(await day('2026-12-26').getAttribute('data-kind'),'start');assert.equal(await day('2026-12-27').getAttribute('data-kind'),'continued');
  await day('2026-12-26').click();assert.match(await cal.locator('#calDetail550').innerText(),/公式公開履歴.*保存観測/s);assert.equal(await cal.locator('#calDetail550 .record-title').getAttribute('href'),theOfficial.url);
  if(platform==='nico')assert.match(await cal.locator('#calDetail550').innerText(),/2時間0分/);else{assert.match(await cal.locator('#calDetail550').innerText(),/終了・全配信時間未確認/);assert.match(await cal.locator('#calDetail550').innerText(),/公式VODの長さ 1時間0分/);}
  await day('2026-12-25').click();assert.match(await cal.locator('#calDetail550').innerText(),/配信は未確認/);await day('2026-12-24').click();assert.match(await cal.locator('#calDetail550').innerText(),/0件だったという意味ではありません/);
  await cal.locator('#calPrev550').click();assert.match(await cal.locator('#calMonth550').innerText(),/11月/);await cal.locator('#calMoreSaved550').click();await day('2026-11-20').filter({hasText:'1件'}).waitFor();await day('2026-11-20').click();assert.match(await cal.locator('#calDetail550').innerText(),/保存観測のみ/);await cal.locator('#calToday550').click();assert.match(await cal.locator('#calMonth550').innerText(),/12月/);
  assert.ok(await cal.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'calendar overflow '+width);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+width);assert.deepEqual(errors,[]);console.log('Creator calendar',platform,width,'PASS');
 }finally{await page.close();}
}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
