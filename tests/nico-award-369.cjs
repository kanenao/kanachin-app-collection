'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),base='https://fixture.local',setlist=fs.readFileSync('rankings/kouhaku-2026-setlist.html','utf8');
 assert.match(fs.readFileSync('worker.js','utf8'),/url\.pathname==='\/rankings\/kouhaku-2026-setlist'/);
 const row=(name,userId,id,more={})=>({home:true,name,userId,id,startedAt:new Date(now-600000).toISOString(),title:'テスト番組',overallScore:100,visitors:20,comments:10,gift:10,advertising:0,...more});
 const nico={status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:[row('あーちゃん','123','lv123456'),row('かなた','124','lv123457'),row('かなた','125','lv123458'),row('ラグナ','126','lv123459',{live:false}),row('らびる。','127','lv123460',{held:true}),row('贅肉ちゃん','128','lv123461',{programKind:'official'}),row('対象外','129','lv123462')]};
 const kick={...nico,entries:[{...row('あーちゃん','777','kickfixture'),viewers:20}]};
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().resourceType()==='media')return r.abort();if(u.pathname==='/rankings/kouhaku-2026-setlist')return r.fulfill({contentType:'text/html',body:setlist});if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick}}});if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  await page.clock.install({time:new Date(now)});await page.goto(base+'/rankings/next');await page.locator('#awardList369 .award-live369').waitFor();
  const prizes=page.locator('.award-prizes374 li');assert.equal(await prizes.count(),6);
  assert.deepEqual(await prizes.locator('b').allTextContents(),['最大10組','最大1組','最大3組','最大3組','最大9企画','最大3作品']);
  assert.match(await prizes.nth(4).innerText(),/最優秀企画賞1企画/);
  assert.match(await page.locator('.award-time374').innerText(),/12月27日（日）15:30〜/);
  assert.equal(await page.locator('#nicoAward369 .award-head369 a').first().getAttribute('href'),'https://live.nicovideo.jp/watch/lv351700250');
  assert.equal(await page.locator('#nicoAward369 .award-head369 a').nth(1).getAttribute('href'),'https://blog.nicovideo.jp/niconews/18418');
  assert.equal(await page.locator('#kouhakuSetlist404').getAttribute('href'),'/rankings/kouhaku-2026-setlist');
  assert.ok(await page.locator('#kouhakuSetlist404').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  assert.ok(await page.locator('#nicoAward369 .award-prizes374').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  assert.equal(await page.locator('#awardList369 li').count(),100);assert.equal(await page.locator('#awardList369 .award-live369').count(),1);
  assert.equal(await page.locator('#awardList369 .award-live369').getAttribute('href'),'https://live.nicovideo.jp/watch/lv123456');
  await page.locator('#rows .award-card369').first().waitFor();assert.equal(await page.locator('#rows .award-card369').count(),1);
  assert.match(await page.locator('#awardStatus369').innerText(),/掲載名一致 1組/);
  const badge=page.locator('#rows li[data-award-nominee372] .account-line > .award-card369');
  assert.equal(await badge.count(),1);assert.equal(await badge.locator('strong').textContent(),'👑「ニコニコ生放送アワード2026」👑　ノミネート');assert.match(await badge.innerText(),/掲載名一致・ID未確認/);
  for(const layout of ['horizontal-full','horizontal-compact','vertical-full','vertical-compact']){
   await page.locator('button[data-card-layout="'+layout+'"]').click();
   assert.ok(await badge.isVisible(),layout+' badge visible');
   assert.ok(await badge.evaluate(n=>{const a=n.closest('li').getBoundingClientRect(),b=n.getBoundingClientRect();return b.width>50&&b.left>=a.left-1&&b.right<=a.right+1;}),layout+' badge fits');
  }
  await page.locator('button[data-card-layout="horizontal-full"]').click();
  assert.ok(await page.locator('#awardList369').evaluate(n=>n.scrollHeight>n.clientHeight&&n.scrollWidth<=n.clientWidth+1));
  await page.locator('#awardSearch369').fill('秋やぼ');assert.equal(await page.locator('#awardList369 li').innerText(),'秋やぼ');
  await page.locator('#awardSearch369').fill('');await page.locator('#awardLiveOnly369').check();assert.equal(await page.locator('#awardList369 li').count(),1);
  await page.locator('#awardLiveOnly369').uncheck();await page.locator('#rows .award-card369').click();assert.equal(await page.locator('#awardSearch369').inputValue(),'あーちゃん');
  await page.locator('button[data-platform="kick"]').click();assert.equal(await page.locator('#nicoAward369').isVisible(),false);assert.equal(await page.locator('#rows .award-card369').count(),0);
  await page.locator('button[data-platform="nico"]').click();assert.equal(await page.locator('#nicoAward369').isVisible(),true);
  await page.locator('#awardSearch369').fill('');await page.clock.fastForward(181000);await page.locator('button[data-platform="kick"]').click();await page.locator('button[data-platform="nico"]').click();
  assert.equal(await page.locator('#awardList369 .award-live369').count(),0);assert.equal(await page.locator('#rows .award-card369').count(),0);assert.match(await page.locator('#awardStatus369').innerText(),/最新取得待ち/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);assert.deepEqual(errors,[]);
  await page.locator('#kouhakuSetlist404').click();
  await page.waitForURL(base+'/rankings/kouhaku-2026-setlist');
  assert.equal(await page.locator('tbody tr').count(),25);
  assert.equal(await page.locator('.song').count(),50);
  assert.equal(await page.locator('.point').allTextContents().then(a=>a.reduce((sum,x)=>sum+parseInt(x),0)),39);
  assert.equal(await page.locator('header a.back404').getAttribute('href'),'/rankings/next');
  assert.equal(await page.locator('header a.print').getAttribute('href'),'https://live.nicovideo.jp/watch/lv351700250');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'setlist overflow '+width);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Nico awards: 100 names, unique live name match, ambiguous/ended/stale excluded, PC/mobile and Kick separation PASS');
};
