'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.parse('2026-12-27T11:30:00+09:00'),base='https://fixture.local',setlist=fs.readFileSync('rankings/kouhaku-2026-setlist.html','utf8');
 assert.match(fs.readFileSync('worker.js','utf8'),/url\.pathname==='\/rankings\/kouhaku-2026-setlist'/);
 const row=(name,userId,id,more={})=>({home:true,name,userId,id,startedAt:new Date(now-600000).toISOString(),title:'テスト番組',overallScore:100,visitors:20,comments:10,gift:10,advertising:0,...more});
 const nico={status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:[row('あーちゃん','62093186','lv123456'),row('改名後の配信者','129675752','lv123446'),row('にさい','119219698','lv123440'),row('大仏','142531139','lv123441'),row('ユーリー','141891120','lv123442'),row('ユーリー（旧）','133008478','lv123443'),row('にさい（同名別人）','119219699','lv123444'),row('矛盾アカウント','38207525','lv123445',{publicProfile:{id:'123456'}}),row('とかげむし','130834877','lv123468'),row('イケナイ大漁','144404564','lv123469'),row('かなた','124','lv123457'),row('かなた','125','lv123458'),row('ラグナ','126','lv123459',{live:false}),row('らびる。','127','lv123460',{held:true}),row('贅肉ちゃん','128','lv123461',{programKind:'official'}),row('対象外','129','lv123462'),row('ぺるしあ','129675753','lv123464'),row('別IDとの矛盾','140281205','lv123465',{publicProfile:{id:'123456'}}),row('公式放送','44262483','lv123466',{programKind:'official'}),row('チャンネル','134441628','lv123467',{channelId:'1234'})]};
 const kick={...nico,entries:[{...row('あーちゃん','119219698','kickfixture'),viewers:20}]};
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().resourceType()==='media')return r.abort();if(u.pathname==='/rankings/kouhaku-2026-setlist')return r.fulfill({contentType:'text/html',body:setlist});if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick}}});if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  await page.clock.install({time:new Date(now)});await page.goto(base+'/rankings/next');assert.equal(await page.locator('#nicoAward369').count(),0);
  assert.equal(await page.locator('#rankingRightRail384 a[href="/rankings/nico-award-2026"],#rankingRightRail384 a[href="/rankings/kouhaku-2026-setlist"]').count(),0);
  const nominees=JSON.parse(html.match(/const awardRoster369=Object.freeze\((\[[^\n]+\])\);/)[1]);assert.equal(nominees.length,100);
  assert.equal(await page.locator('#annualAwardNav463').getAttribute('href'),'/rankings/nico-award-2026');assert.equal(await page.locator('#annualKouhakuNav463').getAttribute('href'),'/rankings/kouhaku-2026-setlist');
  await page.locator('#rows .award-card369').first().waitFor();assert.equal(await page.locator('#rows .award-card369').count(),1);
  const badge=page.locator('#rows li[data-award-nominee372] .account-line > .award-card369');
  assert.equal(await badge.count(),1);assert.equal(await badge.locator('strong').textContent(),'👑「ニコニコ生放送アワード2026」👑　ノミネート');assert.match(await badge.innerText(),/掲載名一致・ID未確認/);assert.equal(await badge.getAttribute('href'),'/rankings/nico-award-2026');
  const kohaku=page.locator('#rows .kouhaku-card405');
  assert.equal(await kohaku.count(),2);
  assert.deepEqual(await kohaku.evaluateAll(a=>a.map(n=>[n.dataset.team,n.dataset.round]).sort()),[['red','1'],['white','16']]);
  assert.equal(await page.locator('#rows li[data-compare-id388="lv123446"] .kouhaku-card405').getAttribute('href'),'/rankings/kouhaku-2026-setlist');
  assert.equal(await page.locator('#rows li[data-compare-id388="lv123464"] .kouhaku-card405').count(),0);
  assert.equal(await page.locator('#rows li[data-compare-id388="lv123465"] .kouhaku-card405').count(),0);
  assert.equal(await page.locator('#rows li[data-compare-id388="lv123466"] .kouhaku-card405').count(),0);
  assert.equal(await page.locator('#rows li[data-compare-id388="lv123467"] .kouhaku-card405').count(),0);
  await page.locator('button[data-metric="momentum"]').click();
  const sel=page.locator('#nicoProgramType362');assert.deepEqual(await sel.locator('option').allTextContents(),['全番組','ユーザー生','公式番組','チャンネル','ギフトイベント','種別未確認','🏆 アワード','🔴⚪ 紅白']);
  await sel.selectOption('award-2026');assert.deepEqual(await page.locator('#rows>li').evaluateAll(ns=>ns.map(n=>n.dataset.compareId388)),['lv123456']);assert.match(await page.locator('#discoveryStatus').innerText(),/掲載名一致・ID未確認/);
  await sel.selectOption('kouhaku-2026');assert.deepEqual((await page.locator('#rows>li').evaluateAll(ns=>ns.map(n=>n.dataset.compareId388))).sort(),['lv123446','lv123456']);assert.deepEqual(await page.locator('#rows>li').evaluateAll(ns=>ns.map(n=>n.dataset.position)),['1','2']);assert.match(await page.locator('#discoveryStatus').innerText(),/公式出演者ID一致/);
  await sel.selectOption('all');await page.locator('button[data-metric="ai"]').click();assert.equal(await kohaku.count(),2);
  const roster=JSON.parse(html.match(/const kouhakuRoster405=Object.freeze\((\{[^\n]+\})\);/)[1]);assert.equal(roster.red.length,25);assert.equal(roster.white.length,25);assert.equal(new Set([...roster.red,...roster.white]).size,50);
  const familia=page.locator('#rows .nico-familia-badge406');
  assert.equal(await familia.count(),3);
  assert.deepEqual((await familia.evaluateAll(a=>a.map(n=>[n.dataset.member,n.textContent]).sort())),[['daibutu','ニサイチファミリア副キャプテン'],['nisai','ニサイチファミリアボス'],['yuri','ニサイチファミリア']]);
  assert.equal(await familia.first().getAttribute('href'),'https://official.231familia.jp/members.php');
  assert.ok(await familia.evaluateAll(a=>a.every(n=>n.title.startsWith('公式メンバー掲載・現アカウントID確認 2027/01/02：'))));
  // Small screens initially render ten rows; inspect the ordinary expanded list.
  if(width<=850){const more=page.getByRole('button',{name:'さらに10件表示',exact:true});assert.ok(await more.isVisible());await more.click();}
  for(const id of ['lv123468','lv123469']){const card=page.locator('#rows li[data-compare-id388="'+id+'"]');assert.equal(await card.count(),1,'omitted member still ranked');assert.equal(await card.locator('.nico-familia-badge406').count(),0,'only membership badge omitted');}
  assert.equal(await page.locator('#rows li[data-compare-id388="lv123443"] .nico-familia-badge406').count(),0);
  assert.equal(await page.locator('#rows li[data-compare-id388="lv123444"] .nico-familia-badge406').count(),0);
  assert.equal(await page.locator('#rows li[data-compare-id388="lv123445"] .nico-familia-badge406').count(),0);
  const members=JSON.parse(html.match(/const familiaRoster406=Object.freeze\((\{[^\n]+\})\);/)[1]);assert.deepEqual(Object.keys(members).sort(),['119219698','123514112','142531139','38207525','5426098','36591468','2214833','115929197','98454847','2633145','119467866','141891120'].sort());assert.deepEqual(Object.values(members).map(x=>x[2]).sort(),['nisai','bii','daibutu','oju','rikochi','danshaku','isasa','basashi','hiroyuki','ina','venus','yuri'].sort());for(const id of ['133008478','130834877','144404564'])assert.ok(!Object.hasOwn(members,id));assert.deepEqual(Object.values(members).filter(x=>x[1]).map(x=>x[1]).sort(),['ボス','キャプテン','副キャプテン'].sort());
  for(const layout of ['horizontal-full','horizontal-compact','vertical-full','vertical-compact']){
   await page.locator('button[data-card-layout="'+layout+'"]').click();
   assert.ok(await badge.isVisible(),layout+' badge visible');
   assert.ok(await kohaku.evaluateAll(a=>a.every(n=>{const b=n.getBoundingClientRect(),c=n.closest('li').getBoundingClientRect();return b.width>50&&b.left>=c.left-1&&b.right<=c.right+1;})),layout+' kouhaku badge fits');
   assert.ok(await familia.evaluateAll(a=>a.every(n=>{const b=n.getBoundingClientRect(),c=n.closest('li').getBoundingClientRect();return b.width>50&&b.left>=c.left-1&&b.right<=c.right+1;})),layout+' team badge fits');
   assert.ok(await badge.evaluate(n=>{const a=n.closest('li').getBoundingClientRect(),b=n.getBoundingClientRect();return b.width>50&&b.left>=a.left-1&&b.right<=a.right+1;}),layout+' badge fits');
  }
  await page.locator('button[data-card-layout="horizontal-full"]').click();
  await page.locator('button[data-platform="kick"]').click();assert.equal(await page.locator('#nicoAward369').count(),0);assert.equal(await page.locator('#rows .award-card369').count(),0);assert.equal(await kohaku.count(),0);assert.equal(await familia.count(),0);
  await page.locator('button[data-platform="nico"]').click();assert.equal(await page.locator('#nicoAward369').count(),0);
  await page.clock.fastForward(181000);await page.locator('button[data-platform="kick"]').click();await page.locator('button[data-platform="nico"]').click();
  assert.equal(await page.locator('#rows .award-card369').count(),0);assert.equal(await page.locator('#nicoAward369').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);assert.deepEqual(errors,[]);
  await sel.selectOption('award-2026');await page.clock.setSystemTime(new Date('2026-12-27T23:59:50+09:00'));await page.clock.fastForward(12000);assert.equal(await sel.inputValue(),'all');assert.equal(await sel.locator('option[value="award-2026"],option[value="kouhaku-2026"]').count(),0);
  await page.clock.setSystemTime(new Date(now));await page.locator('button[data-platform="kick"]').click();await page.locator('button[data-platform="nico"]').click();await page.locator('#annualKouhakuNav463').click();
  await page.waitForURL(base+'/rankings/kouhaku-2026-setlist');
  assert.equal(await page.locator('tbody tr').count(),25);
  assert.equal(await page.locator('.song').count(),50);
  const performers=page.locator('tbody .name a.performer-link411');
  assert.equal(await performers.count(),50);
  const links=await page.locator('tbody tr').evaluateAll(rows=>rows.map(r=>['red','white'].map(t=>r.querySelector('.'+t+' .name a').getAttribute('href'))));
  assert.deepEqual(links,roster.red.map((id,i)=>['https://www.nicovideo.jp/user/'+id,'https://www.nicovideo.jp/user/'+roster.white[i]]));
  assert.ok(await performers.evaluateAll(a=>a.every(n=>n.target==='_blank'&&n.rel.includes('noopener'))));
  assert.equal(await page.locator('.mc a.performer-link411').count(),4);
  assert.equal(await page.locator('#award a.performer-link411').first().getAttribute('href'),'https://www.nicovideo.jp/user/2162499');
  if(width===1480){
   const url='https://www.nicovideo.jp/user/129675752';
   await page.context().route(url,r=>r.fulfill({contentType:'text/html',body:'<title>公式ユーザーページ</title>'}));
   const [popup]=await Promise.all([page.waitForEvent('popup'),performers.first().click()]);
   await popup.waitForURL(url);await popup.close();
  }
  assert.equal(await page.locator('.point').allTextContents().then(a=>a.reduce((sum,x)=>sum+parseInt(x),0)),39);
  assert.equal(await page.locator('header a.back404').getAttribute('href'),'/rankings/next');
  assert.equal(await page.locator('header a.print[href^="https://live.nicovideo.jp/watch/"]').getAttribute('href'),'https://live.nicovideo.jp/watch/lv351700250');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'setlist overflow '+width);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Nico awards: 100 names, unique live name match, ambiguous/ended/stale excluded, PC/mobile and Kick separation PASS');
};
