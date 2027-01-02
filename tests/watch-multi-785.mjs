import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {buildSync} from 'esbuild';
import {watchMultiHtml785,multiAddress785,multiKick785,multiRestriction785,multiOffer785,multiKickBulk806} from '../rankings/watch-multi-785.mjs';
import {watchHomeHtml731} from '../rankings/watch-home-731.mjs';
const bundled=buildSync({entryPoints:['rankings/watch-multi-785.mjs'],bundle:true,format:'esm',platform:'browser',keepNames:true,write:false}).outputFiles[0].text;
const publicBundle=await import('data:text/javascript;base64,'+Buffer.from(bundled).toString('base64'));
const html=publicBundle.watchMultiHtml785(),now=Date.now(),start=now-120000;assert.ok(html.includes('__name('));
new Function(html.split('<script>')[1].split('</script>')[0]);
assert.match(watchHomeHtml731(),/href="\/KANACHINTV\/multi"/);assert.match(fs.readFileSync('worker.js','utf8'),/url\.pathname==='\/KANACHINTV\/multi'/);
assert.deepEqual(multiAddress785('https://live.nicovideo.jp/watch/lv100000?popup=on','kick'),{p:'nico',id:'lv100000',fixed:false});
assert.deepEqual(multiAddress785('https://www.nicovideo.jp/user/123','kick'),{p:'nico',id:'u123',fixed:true});
assert.deepEqual(multiAddress785('ch123','nico'),{p:'nico',id:'c123',fixed:true});
for(const v of ['http://kick.com/alpha','https://kick.com.evil.test/alpha','https://evil.test/alpha','javascript:alert(1)','https://x@kick.com/alpha','https://kick.com:999/alpha','https://kick.com/alpha/videos/1','https://kick.com/events'])assert.equal(multiAddress785(v,'kick'),null);
assert.equal(multiRestriction785({p:'kick',id:'notznk',uid:'56962749'}),'公式リンクのみ');
assert.equal(multiOffer785({id:'lv100000',start:start+1,checkedAt:now,status:'offered'},'lv100000',start,now),'unknown');
const p='kick',uids={alpha:'101',beta:'102',charlie:'103',delta:'104',echo:'105',foxtrot:'106',golf:'107',hotel:'108',india:'109',znk2525:'56962749',alias:'101'};
const row=(id,p)=>({id,name:id,title:'fixture '+id,startedAt:new Date(start).toISOString(),live:true,...(p==='kick'?{viewerBroadcasterId288:Number(uids[id]),...(id==='alpha'?{profilePicture:'https://files.kick.com/images/user/101/profile_image/conversion/fixture.webp'}:{})}:{providerKind:'user',userId:'123'})});
const goodFrame={status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:[{id:'alpha',kickOfficialId:'101',viewerBroadcasterId288:101,viewerObservationVerified287:true,viewerObservedAt287:now,startedAt:new Date(start).toISOString(),live:true}]};assert.equal(multiKickBulk806(goodFrame,now).get('alpha').uid,'101');assert.equal(multiKickBulk806({...goodFrame,stale:true},now).size,0);assert.equal(multiKickBulk806({...goodFrame,entries:[...goodFrame.entries,{...goodFrame.entries[0]}]},now).size,0);
const frame=(ids,p)=>({status:'ok',home:true,fetchedAt:new Date(now).toISOString(),entries:ids.map(id=>row(id,p))});
const frames={kick:frame(Object.keys(uids).filter(x=>x!=='alias'),'kick'),nico:frame(['lv100000','lv100001','lv100002'],'nico')};
const browser=await chromium.launch({headless:true});
try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}}),requests=[],embeds=[],errors=[];let at=now,offline=false;page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(['files.kick.com','img.nicoprofile.nimg.jp','secure-dcdn.cdn.nimg.jp'].includes(u.hostname))return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#246844"/></svg>'});if(u.hostname==='player.kick.com'||u.hostname==='ext.live.nicovideo.jp'){embeds.push(u.href);return r.fulfill({contentType:'text/html',body:'<title>fixture empty official iframe</title>'});}
  if(u.pathname==='/KANACHINTV/multi')return r.fulfill({contentType:'text/html',body:html});assert.equal(u.hostname,'fixture.test');requests.push(u.pathname+u.search);
  if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames}});
  if(u.pathname==='/api/watch-creator-live'){const id=u.searchParams.get('id'),p=u.searchParams.get('platform');if(p==='nico'){if(id==='u123')return r.fulfill({json:{p,id,status:'live',checkedAt:at,source:'ニコニコ公式公開番組履歴',rows:[row('lv100000','nico'),row('lv100002','nico')]}});return r.fulfill({json:{p,id,status:'unavailable',rows:[]}});}
   const uid=uids[id];if(!uid)return r.fulfill({json:{p,id,status:'unavailable',rows:[]}});return r.fulfill({json:{p,id,uid,name:id,checkedAt:at,source:'Kick公式公開チャンネル',status:offline&&id==='alpha'?'offline':'live',rows:offline&&id==='alpha'?[]:[{...row(id,p),kickOfficialId:uid}]}});
  }
  if(u.pathname==='/api/viewer-comments'){const id=u.searchParams.get('id'),p=u.searchParams.get('platform');if(u.searchParams.get('state')==='1')return r.fulfill({json:{p,id,status:'ok',start,programState774:{p,id,state:'live',checkedAt:at,start,creator:{kind:'user',userId:'123'}},rows:[]}});return r.fulfill({json:{p,id,status:'ok',start,checkedAt:at,rows:[{at:at-1000,body:'<i>fixture escaped</i>'},...Array.from({length:7},(_,i)=>({at:at-1000,body:'fixture '+i}))]}});
  }
  if(u.pathname==='/api/national-weather')return r.fulfill({json:{status:'ok',source:'気象庁',date:new Date(at+32400000).toISOString().slice(0,10),checkedAt:at,rows:[{id:'130000',weather:'晴れ',max:14,min:3,stale:false}]}});
  if(u.pathname==='/api/viewer-embed-status'){const id=u.searchParams.get('id');return r.fulfill({json:{id,start,checkedAt:at,status:id==='lv100001'?'restricted':'offered',title:'fixture '+id}});}
  throw Error('unexpected '+u.pathname);
 });
 await page.goto('https://fixture.test/KANACHINTV/multi');const grid=page.locator('#multiGrid785'),tile=id=>grid.locator('.tile').filter({has:page.getByText(id,{exact:true})});
 await page.locator('#multiList785 .candidate').first().waitFor();assert.equal(requests.length,1);assert.equal(embeds.length,0);
 const add=async id=>{await page.locator('#multiList785 .candidate').filter({has:page.getByText(id,{exact:true})}).getByRole('button',{name:'＋ 追加',exact:true}).click();await tile(id).waitFor();};
 const manual=async(value,platform='kick')=>{await page.locator('#multiInputPlatform785').selectOption(platform);await page.locator('#multiAddress785').fill(value);await page.locator('#multiAdd785').click();};
 await add('alpha');assert.equal(await tile('alpha').locator('.avatar960 img').getAttribute('src'),'https://files.kick.com/images/user/101/profile_image/conversion/fixture.webp');assert.equal(await grid.locator('iframe').count(),0);const r0=requests.length;await manual('https://kick.com/alpha');assert.match(await page.locator('#multiNotice785').innerText(),/追加済み/);assert.equal(requests.length,r0);
 await manual('https://evil.test/alpha');assert.match(await page.locator('#multiNotice785').innerText(),/入力してください/);assert.equal(requests.length,r0);
 await manual('unknown');await page.waitForFunction(()=>document.querySelector('#multiNotice785').textContent.includes('追加は保留'));assert.equal(await grid.locator('.tile').count(),1);
 await manual('alias');await page.waitForFunction(()=>document.querySelector('#multiNotice785').textContent.includes('同じ公式アカウント'));assert.equal(await grid.locator('.tile').count(),1);
 await tile('alpha').getByRole('button',{name:'▶ 開く',exact:true}).click();await tile('alpha').locator('iframe').waitFor();assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=true/);
 await add('beta');await tile('beta').getByRole('button',{name:'▶ 開く',exact:true}).click();await tile('beta').locator('iframe').waitFor();assert.equal(await grid.locator('iframe').count(),2);
 await tile('alpha').getByRole('button',{name:'音声・操作',exact:true}).click();assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=false/);assert.match(await tile('beta').locator('iframe').getAttribute('src'),/muted=true/);assert.equal(await grid.locator('iframe[data-audio=selected]').count(),1);
 await add('lv100000');await tile('lv100000').getByRole('button',{name:'▶ 開く（音声選択）',exact:true}).click();await tile('lv100000').locator('iframe').waitFor();assert.match(await tile('lv100000').locator('iframe').getAttribute('src'),/^https:\/\/ext\.live\.nicovideo\.jp\/watch\/lv100000$/);assert.equal(await grid.locator('iframe[data-audio=selected]').count(),1);assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=true/);
 await add('lv100001');await tile('lv100001').getByRole('button',{name:'▶ 開く（音声選択）',exact:true}).click();await tile('lv100001').getByText('公式別画面で視聴してください',{exact:true}).waitFor();assert.equal(await tile('lv100001').locator('iframe').count(),0);assert.equal(await tile('lv100001').getByRole('link',{name:'公式で視聴 ↗'}).getAttribute('href'),'https://live.nicovideo.jp/watch/lv100001?popup=on&screenmode=2');
 await add('znk2525');assert.equal(await tile('znk2525').getByRole('button',{name:'▶ 開く',exact:true}).isDisabled(),true);assert.equal(await tile('znk2525').locator('iframe').count(),0);
 await add('charlie');assert.equal(await grid.locator('.tile').count(),6);await manual('delta');await tile('delta').waitFor();await add('echo');assert.equal(await grid.locator('.tile').count(),8);assert.match(await page.locator('#multiCount785').innerText(),/8 枠（追加上限なし）/);for(const id of ['delta','echo'])await tile(id).getByRole('button',{name:'削除',exact:true}).click();
 await tile('charlie').getByRole('button',{name:'削除',exact:true}).click();assert.equal(await grid.locator('.tile').count(),5);await manual('https://live.nicovideo.jp/watch/user/123','nico');await page.locator('#multiChoices785 button').filter({hasText:'fixture lv100002'}).waitFor();await page.locator('#multiChoices785 button').filter({hasText:'fixture lv100002'}).click();await tile('lv100002').waitFor();assert.equal(await tile('lv100002').locator('iframe').count(),0);await tile('lv100002').getByRole('button',{name:'削除',exact:true}).click();
 assert.equal(await page.locator('#multiAllFlow799').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#multiChat785').isVisible(),false);
 for(const slug of ['alpha','beta']){const t=tile(slug);await t.scrollIntoViewIfNeeded();for(let i=0;i<8&&!await t.locator('.flow-item793').count();i++){at=await page.evaluate(()=>Date.now());await page.clock.runFor(2200);await page.waitForTimeout(100);}assert.ok(await t.locator('.flow-item793').count(),slug+' default flow');assert.equal(await t.locator('.flow793 i').count(),0);assert.ok(await t.evaluate(el=>{const stage=el.querySelector('.stage'),flow=el.querySelector('.flow793'),a=stage.getBoundingClientRect(),b=flow.getBoundingClientRect(),n=flow.querySelector('span');return stage.contains(flow)&&b.top>=a.top&&b.bottom<=a.bottom&&getComputedStyle(flow).pointerEvents==='none'&&getComputedStyle(n).color==='rgb(255, 255, 255)'&&getComputedStyle(n).webkitTextStrokeColor==='rgb(0, 0, 0)';}));}
 await tile('alpha').getByRole('button',{name:'コメント ON',exact:true}).click();assert.equal(await tile('alpha').locator('.flow-item793').count(),0);assert.equal(await tile('alpha').getByRole('button',{name:'コメント OFF',exact:true}).count(),1);await tile('alpha').getByRole('button',{name:'コメント OFF',exact:true}).click();await page.locator('#multiFlow793').click();assert.equal(await grid.locator('.flow-item793').count(),0);await page.locator('#multiFlow793').click();await page.locator('#multiAllFlow799').click();assert.equal(await grid.locator('.flow-item793').count(),0);
 await page.locator('#multiAllAudio799').click();assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=false/);assert.match(await tile('beta').locator('iframe').getAttribute('src'),/muted=false/);assert.equal(await grid.locator('iframe[data-audio=selected]').count(),3);assert.equal(await tile('lv100000').locator('iframe').count(),1);await page.locator('#multiMute795').click();await page.locator('#multiIndividual795').click();await tile('lv100000').getByRole('button',{name:'▶ 開く（音声選択）',exact:true}).click();await tile('lv100000').locator('iframe').waitFor();

 if(width>880){const t=tile('alpha'),before=(await t.boundingBox()).width;await t.getByRole('button',{name:'拡大表示',exact:true}).click();assert.ok((await t.boundingBox()).width>=before);await t.getByRole('button',{name:'等幅表示',exact:true}).click();await t.getByRole('button',{name:'全画面',exact:true}).click();await page.waitForFunction(()=>document.fullscreenElement?.classList.contains('tile'));await page.evaluate(()=>document.exitFullscreen());}
 await page.locator('#multiVideo785').click();assert.equal(await page.locator('body').getAttribute('data-video'),'true');assert.equal(await page.locator('.picker').isVisible(),false);await page.locator('#multiVideoAudio785').selectOption('kick:beta');assert.equal(await tile('lv100000').locator('iframe').count(),0);assert.equal(await grid.locator('iframe[data-audio=selected]').count(),1);await page.locator('#multiBackVideo785').click();
 await page.locator('#multiIndividual795').click();assert.equal(await grid.locator('iframe[data-audio=selected]').count(),0);for(const slug of ['alpha','beta'])await tile(slug).getByRole('button',{name:'🔇 個別音声 OFF',exact:true}).click();assert.equal(await grid.locator('iframe[data-audio=selected]').count(),2);assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=false/);assert.match(await tile('beta').locator('iframe').getAttribute('src'),/muted=false/);
 await page.locator('#multiVideo785').click();await page.locator('#multiVideoIndividualList795 button').filter({hasText:'alpha'}).click();assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=true/);assert.match(await tile('beta').locator('iframe').getAttribute('src'),/muted=false/);await page.locator('#multiMuteVideo785').click();assert.equal(await grid.locator('iframe[data-audio=selected]').count(),0);await page.locator('#multiBackVideo785').click();await page.locator('#multiIndividual795').click();assert.equal(await page.locator('#multiIndividual795').getAttribute('aria-pressed'),'false');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 // Walking-view features: current clock, compact header/menu, no remount, optional weather and playback.
 assert.match(await page.locator('#multiClock960').innerText(),/\d{2}:\d{2}:\d{2} JST/);
 await page.locator('#multiColumns960').selectOption('3');await page.locator('#multiVideo785').click();
 assert.equal(await grid.getAttribute('data-columns960'),'3');
 const compact=tile('alpha'),beforeSrc=await compact.locator('iframe').getAttribute('src');
 assert.equal(await compact.locator('.tile-head').isVisible(),true);
 assert.match(await compact.locator('.elapsed960').innerText(),/^LIVE \d{2}:\d{2}:\d{2}$/);
 assert.equal(await compact.locator('.actions').isVisible(),false);
 await compact.getByRole('button',{name:'この枠の操作メニュー'}).click();
 assert.equal(await compact.locator('.actions').isVisible(),true);
 assert.equal(await compact.locator('iframe').getAttribute('src'),beforeSrc);
 await compact.getByRole('button',{name:'この枠の操作メニュー'}).click();
 assert.equal(await compact.locator('.actions').isVisible(),false);
 await page.locator('#multiToolbar960').click();assert.equal(await page.locator('#multiVideoBar785').isVisible(),false);
 await page.locator('#multiToolbar960').click();assert.equal(await page.locator('#multiVideoBar785').isVisible(),true);
 await page.locator('#multiBackVideo785').click();await page.locator('#multiColumns960').selectOption('auto');
 await page.locator('#multiWeatherArea960').selectOption('130000');
 await page.waitForFunction(()=>document.querySelector('#multiWeather960').textContent==='気象庁｜東京 晴れ 最高 14℃ / 最低 3℃');
 await page.locator('#multiWeatherArea960').selectOption('');assert.equal(await page.locator('#multiWeather960').isVisible(),false);
 await add('charlie');await add('delta');await page.locator('#multiOpenSelected960').click();
 await tile('charlie').locator('iframe').waitFor();await tile('delta').locator('iframe').waitFor();
 assert.match(await tile('charlie').locator('iframe').getAttribute('src'),/muted=true/);
 for(const id of ['charlie','delta'])await tile(id).getByRole('button',{name:'削除',exact:true}).click();
 await page.locator('#multiAutoOpen960').check();await add('foxtrot');await tile('foxtrot').locator('iframe').waitFor();
 await tile('foxtrot').getByRole('button',{name:'削除',exact:true}).click();await page.locator('#multiAutoOpen960').uncheck();
 // One rotating check for opened tiles; a verified offline state stops it. No background checks for unopened ones.
 offline=true;for(let i=0;i<5&&await tile('alpha').locator('iframe').count();i++){await page.clock.fastForward(31000);at=await page.evaluate(()=>Date.now());await page.waitForTimeout(100);}assert.equal(await tile('alpha').locator('iframe').count(),0);assert.match(await tile('alpha').locator('.status').textContent(),/終了・停止確認/);assert.equal(await tile('alpha').isVisible(),false);await page.locator('#multiHideEnded960').uncheck();assert.equal(await tile('alpha').isVisible(),true);await page.locator('#multiHideEnded960').check();
 // Add/open more than six distinct eligible Kick players; only explicit opens construct embeds.
 for(const id of ['charlie','delta','echo','foxtrot','golf','hotel','india']){await add(id);await tile(id).getByRole('button',{name:'▶ 開く',exact:true}).click();await tile(id).locator('iframe').waitFor();}
 const beforeHiddenFrames=await grid.locator('iframe').count(),beforeHiddenCards=await grid.locator('.tile').count();assert.ok(beforeHiddenFrames>6);assert.ok(beforeHiddenCards>6);
 // Hiding only pauses the independent requests; official player DOM and saved layout survive.
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await grid.locator('iframe').count(),beforeHiddenFrames);assert.equal(await grid.locator('.tile').count(),beforeHiddenCards);
 const hiddenRequests=requests.length;await page.clock.fastForward(60000);assert.equal(requests.length,hiddenRequests);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await grid.locator('.tile').count(),beforeHiddenCards);
 at=await page.evaluate(()=>Date.now());await page.reload();await page.locator('.tile').first().waitFor();assert.equal(await grid.locator('.tile').count(),beforeHiddenCards);assert.equal(await grid.locator('iframe').count(),0);assert.match(await page.locator('#multiNotice785').innerText(),/前回の .* 枠を復元/);assert.ok(embeds.every(x=>!x.includes('znk2525')&&!x.includes('lv100001')));assert.deepEqual(errors,[]);
 await page.close();console.log('Generic multi: current metadata, exact URLs/IDs, unlimited selection, tab restore, duplicates, mirror/restricted, selected audio/chat, hidden cleanup',width,'PASS');
 }}finally{await browser.close()}

