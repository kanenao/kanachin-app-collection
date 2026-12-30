import fs from 'node:fs';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {watchHomeHtml731,watchHomeTarget731,watchHomeRows731,watchHomeImage731,watchHomeAvatar731,watchHomeMerge731} from '../rankings/watch-home-731.mjs';
import {watchStandaloneTarget721,watchStandaloneHtml721} from '../rankings/watch-721.mjs';
const now=Date.now(),start=now-600000,base='https://fixture.test',home=watchHomeHtml731(),player=watchStandaloneHtml721(fs.readFileSync('rankings/v23.html','utf8'));
assert.ok(home.length<30000);assert.doesNotMatch(home,/<iframe|watchChatTick353|AI新聞|クルーズ|googletagmanager|kicktrends\.jp/);new Function(home.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(watchHomeTarget731('https://kick.com/nogi20110821','nico'),{platform:'kick',id:'nogi20110821'});
assert.deepEqual(watchHomeTarget731('https://live.nicovideo.jp/watch/lv352117158?popup=on','kick'),{platform:'nico',id:'lv352117158'});
assert.deepEqual(watchHomeTarget731('nogi20110821','kick'),{platform:'kick',id:'nogi20110821'});
for(const v of ['https://kick.com/videos','https://evil.test/kick.com/nogi20110821','https://kick.com@evil.test/nogi20110821','https://live.nicovideo.jp/watch/lv123456/else','javascript:alert(1)'])assert.equal(watchHomeTarget731(v,'kick'),null,v);
const f=(entries,age=0)=>({status:'ok',home:true,fetchedAt:new Date(now-age).toISOString(),entries});
const nico=f([{id:'lv352117158',name:'Nico Fixture',title:'ユーザー番組',providerKind:'user',userId:'123',startedAt:new Date(start).toISOString(),live:true},{id:'lv352117158',name:'重複'},{id:'lv352117159',name:'保持枠',held:true},{id:'lv352117160',name:'終了枠',live:false}]),kick=f([{id:'nogi20110821',name:'Kick Fixture',title:'生放送',startedAt:new Date(start).toISOString(),live:true}]);
assert.equal(watchHomeRows731(nico,'nico',now).length,1);assert.equal(watchHomeRows731(f(nico.entries,181000),'nico',now).length,0);
assert.equal(watchHomeImage731({p:'nico',id:'lv352117158',home:true}),'/api/home-ranking-thumbnail?service=nico&id=lv352117158');
assert.equal(watchHomeImage731({p:'kick',id:'nogi20110821',thumbnail:'https://evil.test/thumbnail.png'}),null);
assert.equal(watchHomeImage731({p:'nico',id:'lv352117158',thumbnail:'https://listing-thumbnail.live.nicovideo.jp/?image=prod-lv352117159%2Fthumbnail_1798600000.jpg'}),null);
assert.equal(watchHomeAvatar731({p:'kick',kickOfficialId:123,avatar:'https://files.kick.com/images/user/999/profile_image/icon.webp'}),null);
assert.equal(watchHomeAvatar731({p:'kick',kickOfficialId:123,avatar:'https://files.kick.com/images/user/123/profile_image/icon.webp'}),'https://files.kick.com/images/user/123/profile_image/icon.webp');
assert.equal(watchHomeAvatar731({p:'nico',kind:'user',userId:'123'}),'https://img.nicoprofile.nimg.jp/usericon/0/123.jpg');

assert.equal(watchHomeMerge731(watchHomeRows731(nico,'nico',now),[{id:'lv352117158',kind:'user'}]).length,1);
const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[],comments=[],frames=[],requests=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='fixture.test'&&u.pathname==='/KANACHINTV'){const t=watchStandaloneTarget721(u.search);return r.fulfill({contentType:'text/html',body:!t.invalid&&!t.id?home:player});}
 if(u.pathname==='/api/home-ranking-data'){const p=u.searchParams.get('lite');requests.push(p);return r.fulfill({json:{status:'ok',frames:{[p]:p==='kick'?kick:nico}}});}
 if(u.pathname==='/api/nico-epg'){assert.equal(u.searchParams.get('kind'),'live');const i=Number(u.searchParams.get('page'));const rows=i===0?[{id:'lv352117158',name:'Nico Fixture',title:'ユーザー番組',kind:'user',start,status:'live'},{id:'lv352117161',name:'公式 Fixture',title:'公式番組',kind:'official',start:start+5000,status:'live',thumbnail:'https://nicolive-img.cdn.nimg.jp/fixture.jpg'}]:[{id:'lv352117162',name:'チャンネル Fixture',title:'チャンネル番組',kind:'channel',start,status:'live'}];return r.fulfill({json:{status:'ok',checkedAt:now,page:i,total:3,rows,more:i===0}});}
 if(u.hostname==='player.kick.com'||u.hostname==='ext.live.nicovideo.jp'){frames.push(u.href);return r.fulfill({contentType:'text/html',body:'<!doctype html><title>fixture no media</title>'});}
 if(u.pathname==='/api/viewer-comments'){comments.push(u.searchParams.get('id'));return r.fulfill({json:{status:'ok',p:'kick',id:'nogi20110821',start,checkedAt:now,servedAt:now,refreshMs:3000,rows:[{at:now-100,body:'fixture comment'}]}});}
 if(r.request().resourceType()==='image'||r.request().resourceType()==='media')return r.abort();return r.fulfill({status:404,json:{status:'unavailable'}});
 });
 await page.goto(base+'/KANACHINTV');await page.locator('a[data-program731=lv352117162]').waitFor();assert.equal(await page.locator('[data-program731]').count(),3);assert.deepEqual(requests,['nico']);assert.deepEqual(frames,[]);assert.deepEqual(comments,[]);
 assert.equal(await page.locator('[data-program731=lv352117158]').getAttribute('href'),'/KANACHINTV?platform=nico&id=lv352117158');assert.equal(await page.locator('[data-program731=lv352117159]').count(),0);assert.equal(await page.locator('[data-program731=lv352117160]').count(),0);
 await page.locator('#kind731').selectOption('official');assert.equal(await page.locator('[data-program731]').count(),1);assert.ok(await page.locator('[data-program731=lv352117161]').count());
 await page.locator('#kind731').selectOption('all');await page.locator('#search731').fill('チャンネル');assert.equal(await page.locator('[data-program731]').count(),1);assert.ok(await page.locator('[data-program731=lv352117162]').count());await page.locator('#search731').fill('');
 await page.locator('#address731').fill('https://evil.test/watch');await page.locator('#manual731 button').click();assert.match(await page.locator('#manualError731').innerText(),/公式/);assert.equal(new URL(page.url()).search,'');
 await page.locator('button[data-p=kick]').click();await page.locator('[data-program731=nogi20110821]').waitFor();assert.equal(await page.locator('[data-program731]').count(),1);assert.equal(await page.locator('#kind731').isVisible(),false);assert.equal(await page.locator('[data-program731=nogi20110821]').getAttribute('href'),'/KANACHINTV?platform=kick&id=nogi20110821');assert.deepEqual(comments,[]);assert.deepEqual(frames,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('[data-program731=nogi20110821]').click();await page.locator('#siteWatchFrame347').waitFor();await page.locator('#watchChatList353').getByText('fixture comment').waitFor();assert.ok(comments.every(x=>x==='nogi20110821'));assert.equal(await page.locator('#watchBack721').getAttribute('href'),'/KANACHINTV?platform=kick');assert.equal(frames.length,1);await page.locator('#watchBack721').click();await page.locator('[data-program731=nogi20110821]').waitFor();const count=comments.length;await page.clock.fastForward(10000);assert.equal(comments.length,count);assert.equal(await page.locator('iframe').count(),0);assert.deepEqual(errors,[]);await page.close();console.log('KANACHINTV top: all live source pages, dedup, tabs, filters, search, safe selection, no home media/comments',width,'PASS');
 }}finally{await browser.close();}
