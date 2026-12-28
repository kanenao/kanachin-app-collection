'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/v23.html','utf8'),base='https://fixture.local',now=Date.now(),stamp=new Date(now).toISOString();
 const ids={nonmember:100,first:101,second:102,second2:103,multi:104,expired:105};const row=(id,viewers)=>({id,viewerBroadcasterId288:ids[id],profilePicture:ids[id]?'https://files.kick.com/images/user/'+ids[id]+'/profile_image/conversion/fixture-medium.webp':undefined,name:id,title:id+' 番組',startedAt:new Date(now-60000).toISOString(),overallScore:viewers,viewers,activeUsers:1,activeWindowSeconds:600,rankChange:1,live:true});
 const frame={status:'ok',home:true,stale:false,fetchedAt:stamp};
 const legacy=(id,accountId,teams)=>({source:'legacy-home-reference',slug:id,accountId:String(accountId),teams,observedAt:now,membershipCheckedAt:null});
 const kick={...frame,entries:[{...row('nonmember',100),kickTeamReference538:legacy('nonmember',100,['無法地帯','キッカーズ'])},{...row('first',90),kickTeamReference538:legacy('first',101,['イルカの輪','本流キラッカーズ','ユキッカーズ'])},row('second',80),row('second2',70),row('multi',60),{...row('expired',50),kickTeamReference538:legacy('expired',999,['フラワーズ'])}]};
 const nico={...frame,entries:[{...row('nico',30),id:'lv123456',userId:'123',nicoConcurrentEstimate:{value:30,at:now}}]};
 const sources=[
 {kind:'kickers',source:'https://kickers.tokyo/members',teams:{'キッカーズ':['first'],'キッカーズ2':['second','second2'],'キッカーズ3':[],'キッカーズマネ':['multi']}},
 {kind:'yukickers',source:'https://yukickers.jp/members',teams:{'ユキッカーズ':['multi']}},
 {kind:'asukkers',source:'https://asukkers.vercel.app/members',teams:{'アスッカーズ':[]}},
 {kind:'rhap',source:'https://rhapkkers.boo.jp/members.html',teams:{'ラプッカーズ':[]}},
 {kind:'skippers',source:'https://www.ufkkjp.com/skippers',teams:{'スキッパーズ':['expired'],'スキッパーズ2':[]}}
 ].map((s,i)=>({...s,checkedAt:i===4?now-604800001:now}));
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname==='/rankings/creator')return r.fulfill({contentType:'text/html',body:fs.readFileSync('rankings/creator.html','utf8')});if(u.pathname==='/api/creator-records')return r.fulfill({json:{status:'ok',profile:{name:'first',slug:'first'},rows:[{creator:'u101',slug:'first',program:'first',startedAt:now-60000,lastSeen:now,metrics:{viewers:{last:90}}}],nextCursor:null}});if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick}}});if(u.pathname==='/api/kick-team-rosters')return r.fulfill({json:{status:'partial',sources,provided573:{source:'https://killakers-77v.pages.dev/members.html',operatorVerified:false,checkedAt:now,rows:[{slug:'first',channelId:'777',tier:'1'},{slug:'nonmember',channelId:'888',tier:'2'}]}}});if(u.pathname==='/api/kick-followers'){return r.fulfill({json:{status:'ok',profiles:(u.searchParams.get('ids')||'').split(',').map(slug=>({slug,source:'Kick公式チャンネルページ',count:100,checkedAt:now,identityChecked552:true,accountId:String(ids[slug]||'999'),channelId:slug==='first'?'777':'999'}))}});}if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  await page.clock.install({time:new Date(now)});await page.goto(base+'/rankings/next');
  const filter=page.locator('#kickTeamFilter407'),tag=n=>page.locator('[data-team407="'+n+'"]'),rows=page.locator('#rows>li');
  assert.equal(await filter.isVisible(),false);
  await page.locator('button[data-platform="kick"]').click();await page.locator('button[data-metric="viewers"]').click();
  await tag('キッカーズ2').filter({hasText:'(2)'}).waitFor();
  assert.equal(await filter.isVisible(),true);assert.equal(await page.locator('#kickTeamTags407 button').count(),10);
  assert.match(await tag('スキッパーズ').innerText(),/—/);
  assert.deepEqual(errors,[]);await page.waitForFunction(()=>document.querySelectorAll('#rows>li').length===6);assert.equal(await rows.count(),6);
  const refTag=tag('ref:本流キラッカーズ');await refTag.waitFor();assert.match(await refTag.innerText(),/参考 1/);assert.equal(await tag('ref:フラワーズ').isVisible(),false);assert.equal(await rows.filter({has:page.locator('a[href="https://kick.com/expired"]')}).locator('.kick-team-badge.reference').count(),0);
  await refTag.click();assert.equal(await rows.count(),1);assert.equal(await rows.first().getAttribute('data-compare-id388'),'first');assert.match(await rows.first().locator('.kick-team-badge.reference:not(.provided573)').innerText(),/本流キラッカーズ.*参考/s);assert.match(await rows.first().locator('.kick-team-badge.official').innerText(),/キッカーズ1軍/);await rows.first().locator('.provided573').waitFor();assert.equal(await rows.first().locator('.kick-team-logo545').count(),2);assert.equal(await rows.first().locator('.kick-team-icon-missing545').count(),1);assert.equal(await rows.first().locator('.kick-team-badge.official img').getAttribute('src'),"https://kickers.tokyo/image/favicon-180.png?v=2");assert.equal(await tag('キッカーズ2').locator('img').getAttribute('src'),"https://kickers.tokyo/image/favicon-180.png?v=2");assert.equal(await tag('ユキッカーズ').locator('img').getAttribute('src'),"https://yukickers.jp/images/ui/rogo.jpg");assert.equal(await tag('ref:本流キラッカーズ').locator('img').count(),0);assert.equal(await tag('ref:本流キラッカーズ').locator('.kick-team-icon-missing545').getAttribute('title'),'チーム画像未確認');assert.match(await page.locator('#kickTeamStatus407').innerText(),/所属未確認/);assert.equal(await tag('ref:イルカの輪').count(),0);assert.equal(await page.locator('#providedSitePanel573 a').count(),2);assert.equal(await page.locator('#providedSitePanel573 [data-provided-team575]').count(),2);assert.match(await page.locator('[data-provided-summary575="killakers"]').innerText(),/掲載一致 1配信.*90人/);assert.equal(await page.locator('[data-provided-summary575="iruka"]').innerText(),'集計未確認');assert.equal(await page.locator('[data-provided-team575="iruka"] button').count(),0);assert.match(await page.locator('#providedSitePanel573').innerText(),/公式順位・合算対象外/);await tag('all').click();assert.equal(await rows.count(),6);await page.locator('#providedTeamFilter573').filter({hasText:'1件'}).click();assert.equal(await rows.count(),1);assert.equal(await rows.first().getAttribute('data-compare-id388'),'first');
  await tag('キッカーズ2').click();assert.equal(await rows.count(),2);
  assert.deepEqual(await rows.evaluateAll(a=>a.map(r=>[r.dataset.compareId388,r.dataset.position,r.dataset.overallPosition363])),[['second','1','3'],['second2','2','4']]);
  assert.match(await page.locator('#title').innerText(),/キッカーズ2軍/);
  await page.locator('#discoveryQuery').fill('second2');assert.equal(await rows.count(),1);assert.equal(await rows.first().getAttribute('data-position'),'2');
  await page.locator('#discoveryQuery').fill('');await tag('ユキッカーズ').click();assert.equal(await rows.count(),1);assert.equal(await rows.first().getAttribute('data-compare-id388'),'multi');
  await tag('キッカーズマネ').click();assert.equal(await rows.first().getAttribute('data-compare-id388'),'multi');
  await tag('アスッカーズ').click();assert.equal(await rows.count(),0);assert.equal(await page.locator('#empty').isVisible(),true);
  await page.locator('#discoveryClear').click();assert.equal(await rows.count(),6);assert.equal(await tag('all').getAttribute('aria-pressed'),'true');
  await tag('キッカーズ').click();await page.locator('button[data-metric="momentum"]').click();assert.equal(await rows.count(),1);
  assert.equal(await rows.first().getAttribute('data-compare-id388'),'first');
  await page.locator('button[data-platform="nico"]').click();assert.equal(await filter.isVisible(),false);
  await page.locator('button[data-platform="kick"]').click();assert.equal(await filter.isVisible(),true);assert.equal(await rows.count(),1);
  assert.ok(await filter.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'filter overflow '+width);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+width);assert.deepEqual(errors,[]);
  await page.goto(base+'/rankings/creator?platform=kick&id=u101&slug=first');const creator=page.locator('#creatorTeams538');await creator.waitFor();assert.match(await creator.locator('[data-official538]').innerText(),/キッカーズ1軍/);assert.match(await creator.locator('[data-ref538]').innerText(),/本流キラッカーズ.*所属未確認/);await creator.locator('[data-provided573]').waitFor();assert.equal(await creator.locator('img.creator-team-logo545').count(),2);assert.equal(await creator.locator('[data-official538] img.creator-team-logo545').getAttribute('src'),"https://kickers.tokyo/image/favicon-180.png?v=2");assert.equal(await creator.locator('.creator-team-icon-missing545').count(),1);assert.equal(await creator.locator('[data-ref538] img').count(),0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('Kick team tags: official rosters, team order, multi-team, unavailable, search, reset, platform switch, desktop/mobile PASS');
};
