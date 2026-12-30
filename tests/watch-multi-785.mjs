import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {buildSync} from 'esbuild';
import {watchMultiHtml785,multiAddress785,multiKick785,multiRestriction785,multiOffer785} from '../rankings/watch-multi-785.mjs';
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
const p='kick',uids={alpha:'101',beta:'102',charlie:'103',delta:'104',echo:'105',znk2525:'56962749',alias:'101'};
const row=(id,p)=>({id,name:id,title:'fixture '+id,startedAt:new Date(start).toISOString(),live:true,...(p==='kick'?{viewerBroadcasterId288:Number(uids[id])}:{providerKind:'user',userId:'123'})});
const frame=(ids,p)=>({status:'ok',home:true,fetchedAt:new Date(now).toISOString(),entries:ids.map(id=>row(id,p))});
const frames={kick:frame(Object.keys(uids).filter(x=>x!=='alias'),'kick'),nico:frame(['lv100000','lv100001','lv100002'],'nico')};
const browser=await chromium.launch({headless:true});
try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}}),requests=[],embeds=[],errors=[];let at=now,offline=false;page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='player.kick.com'||u.hostname==='ext.live.nicovideo.jp'){embeds.push(u.href);return r.fulfill({contentType:'text/html',body:'<title>fixture empty official iframe</title>'});}
  if(u.pathname==='/KANACHINTV/multi')return r.fulfill({contentType:'text/html',body:html});assert.equal(u.hostname,'fixture.test');requests.push(u.pathname+u.search);
  if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames}});
  if(u.pathname==='/api/watch-creator-live'){const id=u.searchParams.get('id'),p=u.searchParams.get('platform');if(p==='nico'){if(id==='u123')return r.fulfill({json:{p,id,status:'live',checkedAt:at,source:'ニコニコ公式公開番組履歴',rows:[row('lv100000','nico'),row('lv100002','nico')]}});return r.fulfill({json:{p,id,status:'unavailable',rows:[]}});}
   const uid=uids[id];if(!uid)return r.fulfill({json:{p,id,status:'unavailable',rows:[]}});return r.fulfill({json:{p,id,uid,name:id,checkedAt:at,source:'Kick公式公開チャンネル',status:offline&&id==='alpha'?'offline':'live',rows:offline&&id==='alpha'?[]:[{...row(id,p),kickOfficialId:uid}]}});
  }
  if(u.pathname==='/api/viewer-comments'){const id=u.searchParams.get('id'),p=u.searchParams.get('platform');if(u.searchParams.get('state')==='1')return r.fulfill({json:{p,id,status:'ok',start,programState774:{p,id,state:'live',checkedAt:at,start,creator:{kind:'user',userId:'123'}},rows:[]}});return r.fulfill({json:{p,id,status:'ok',start,checkedAt:at,rows:[{at:at-1000,body:'<i>fixture escaped</i>'}]}});
  }
  if(u.pathname==='/api/viewer-embed-status'){const id=u.searchParams.get('id');return r.fulfill({json:{id,start,checkedAt:at,status:id==='lv100001'?'restricted':'offered',title:'fixture '+id}});}
  throw Error('unexpected '+u.pathname);
 });
 await page.goto('https://fixture.test/KANACHINTV/multi');const grid=page.locator('#multiGrid785'),tile=id=>grid.locator('.tile').filter({has:page.getByText(id,{exact:true})});
 await page.locator('#multiList785 .candidate').first().waitFor();assert.equal(requests.length,1);assert.equal(embeds.length,0);
 const add=async id=>{await page.locator('#multiList785 .candidate').filter({has:page.getByText(id,{exact:true})}).getByRole('button',{name:'＋ 追加',exact:true}).click();await tile(id).waitFor();};
 const manual=async(value,platform='kick')=>{await page.locator('#multiInputPlatform785').selectOption(platform);await page.locator('#multiAddress785').fill(value);await page.locator('#multiAdd785').click();};
 await add('alpha');assert.equal(await grid.locator('iframe').count(),0);const r0=requests.length;await manual('https://kick.com/alpha');assert.match(await page.locator('#multiNotice785').innerText(),/追加済み/);assert.equal(requests.length,r0);
 await manual('https://evil.test/alpha');assert.match(await page.locator('#multiNotice785').innerText(),/入力してください/);assert.equal(requests.length,r0);
 await manual('unknown');await page.waitForFunction(()=>document.querySelector('#multiNotice785').textContent.includes('追加は保留'));assert.equal(await grid.locator('.tile').count(),1);
 await manual('alias');await page.waitForFunction(()=>document.querySelector('#multiNotice785').textContent.includes('同じ公式アカウント'));assert.equal(await grid.locator('.tile').count(),1);
 await tile('alpha').getByRole('button',{name:'▶ 開く',exact:true}).click();await tile('alpha').locator('iframe').waitFor();assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=true/);
 await add('beta');await tile('beta').getByRole('button',{name:'▶ 開く',exact:true}).click();await tile('beta').locator('iframe').waitFor();assert.equal(await grid.locator('iframe').count(),2);
 await tile('alpha').getByRole('button',{name:'音声・操作',exact:true}).click();assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=false/);assert.match(await tile('beta').locator('iframe').getAttribute('src'),/muted=true/);assert.equal(await grid.locator('iframe[data-audio=selected]').count(),1);
 await add('lv100000');await tile('lv100000').getByRole('button',{name:'▶ 開く（音声選択）',exact:true}).click();await tile('lv100000').locator('iframe').waitFor();assert.match(await tile('lv100000').locator('iframe').getAttribute('src'),/^https:\/\/ext\.live\.nicovideo\.jp\/watch\/lv100000$/);assert.equal(await grid.locator('iframe[data-audio=selected]').count(),1);assert.match(await tile('alpha').locator('iframe').getAttribute('src'),/muted=true/);
 await add('lv100001');await tile('lv100001').getByRole('button',{name:'▶ 開く（音声選択）',exact:true}).click();await tile('lv100001').getByText('公式別画面で視聴してください',{exact:true}).waitFor();assert.equal(await tile('lv100001').locator('iframe').count(),0);assert.equal(await tile('lv100001').getByRole('link',{name:'公式で視聴 ↗'}).getAttribute('href'),'https://live.nicovideo.jp/watch/lv100001?popup=on&screenmode=2');
 await add('znk2525');assert.equal(await tile('znk2525').getByRole('button',{name:'▶ 開く',exact:true}).isDisabled(),true);assert.equal(await tile('znk2525').locator('iframe').count(),0);
 await add('charlie');assert.equal(await grid.locator('.tile').count(),6);const max0=requests.length;await manual('delta');assert.match(await page.locator('#multiNotice785').innerText(),/最大6枠/);assert.equal(requests.length,max0);
 await tile('charlie').getByRole('button',{name:'削除',exact:true}).click();assert.equal(await grid.locator('.tile').count(),5);await manual('https://live.nicovideo.jp/watch/user/123','nico');await page.locator('#multiChoices785 button').filter({hasText:'fixture lv100002'}).waitFor();await page.locator('#multiChoices785 button').filter({hasText:'fixture lv100002'}).click();await tile('lv100002').waitFor();assert.equal(await tile('lv100002').locator('iframe').count(),0);await tile('lv100002').getByRole('button',{name:'削除',exact:true}).click();
 await tile('alpha').getByRole('button',{name:'コメント',exact:true}).click();await page.locator('#multiChatRows785 li').waitFor();assert.match(await page.locator('#multiChatRows785').innerText(),/<i>fixture escaped<\/i>/);assert.equal(await page.locator('#multiChatRows785 i').count(),0);await tile('alpha').locator('.flow793 .flow-item793').first().waitFor();assert.equal(await tile('alpha').locator('.flow793 i').count(),0);assert.equal(await tile('beta').locator('.flow793').isVisible(),false);assert.ok(await tile('alpha').evaluate(el=>{const stage=el.querySelector('.stage').getBoundingClientRect(),flow=el.querySelector('.flow793').getBoundingClientRect();return flow.top>=stage.bottom&&getComputedStyle(el.querySelector('.flow793')).pointerEvents==='none';}));await page.locator('#multiFlow793').click();assert.equal(await tile('alpha').locator('.flow793').isVisible(),false);await page.locator('#multiFlow793').click();assert.ok(requests.some(x=>x.includes('viewer-comments?platform=kick&id=alpha&start=')));
 await tile('beta').getByRole('button',{name:'コメント',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#multiChatTitle785').textContent.includes('beta'));await page.locator('#multiChatRows785 li').waitFor();assert.ok(requests.some(x=>x.includes('viewer-comments?platform=kick&id=beta&start=')));await page.locator('#multiChatClose785').click();
 if(width>880){const t=tile('alpha'),before=(await t.boundingBox()).width;await t.getByRole('button',{name:'拡大表示',exact:true}).click();assert.ok((await t.boundingBox()).width>=before);await t.getByRole('button',{name:'等幅表示',exact:true}).click();await t.getByRole('button',{name:'全画面',exact:true}).click();await page.waitForFunction(()=>document.fullscreenElement?.classList.contains('tile'));await page.evaluate(()=>document.exitFullscreen());}
 await page.locator('#multiVideo785').click();assert.equal(await page.locator('body').getAttribute('data-video'),'true');assert.equal(await page.locator('.picker').isVisible(),false);await page.locator('#multiVideoAudio785').selectOption('kick:beta');assert.equal(await tile('lv100000').locator('iframe').count(),0);assert.equal(await grid.locator('iframe[data-audio=selected]').count(),1);await page.locator('#multiBackVideo785').click();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 // One rotating check for opened tiles; a verified offline state stops it. No background checks for unopened ones.
 offline=true;at+=31000;await page.clock.fastForward(31000);await page.waitForFunction(()=>document.querySelector('.tile .status')?.textContent.includes('終了・停止'));assert.equal(await tile('alpha').locator('iframe').count(),0);
 // Hidden page stops and aborts everything; advancing time cannot make requests.
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await grid.locator('iframe').count(),0);const hiddenRequests=requests.length;await page.clock.fastForward(60000);assert.equal(requests.length,hiddenRequests);assert.ok(embeds.every(x=>!x.includes('znk2525')&&!x.includes('lv100001')));assert.deepEqual(errors,[]);
 await page.close();console.log('Generic multi: current metadata, exact URLs/IDs, max6, duplicates, mirror/restricted, selected audio/chat, hidden cleanup',width,'PASS');
 }}finally{await browser.close()}
