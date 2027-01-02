'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const doc530=fs.readFileSync('rankings/v23.html','utf8'),start530=doc530.indexOf('function kickCommandSession530('),end530=doc530.indexOf('async function updateKickCommandHistory530(',start530);assert.ok(start530>=0&&end530>start530);const {session530,window530}=new Function(doc530.slice(start530,end530)+';return {session530:kickCommandSession530,window530:kickCommandWindow530};')();
const moment530=Date.UTC(2026,11,28),cmd530={to:'target',at:moment530},sessionFixture530={id:'target',creator:'u99',start:moment530-600000,lastSeen:moment530+180000,provider:'target'},docFixture530={status:'ok',scope:'observed-kick-programs',records:[sessionFixture530]};assert.deepEqual(session530(cmd530,docFixture530),sessionFixture530);assert.equal(session530(cmd530,{...docFixture530,records:[sessionFixture530,{...sessionFixture530,creator:'u100'}]}),null);const point530=(at,raw)=>({id:'target',creator:'u99',start:sessionFixture530.start,kind:'rank',at:moment530+at,recordedAt:moment530+at,raw});const archiveFixture530={status:'ok',retention:'no-expiry',rows:[point530(-10000,120),point530(10000,150)]};assert.equal(window530(cmd530,sessionFixture530,archiveFixture530,moment530+180000).delta,30);assert.equal(window530(cmd530,sessionFixture530,{...archiveFixture530,rows:[point530(-10000,120),point530(10000,120)]},moment530+180000).delta,0);assert.equal(window530(cmd530,sessionFixture530,{...archiveFixture530,rows:[...archiveFixture530.rows,point530(10000,151)]},moment530+180000),null);assert.equal(window530(cmd530,sessionFixture530,{...archiveFixture530,rows:[point530(-85000,120),point530(85000,150)]},moment530+180000),null);assert.equal(window530(cmd530,sessionFixture530,{...archiveFixture530,rows:[point530(-10000,120),{...point530(10000,150),creator:'u100'}]},moment530+180000),null);
// A verified route's small same-session gain is recovered even below the general growth top five.
const from543=doc530.indexOf('function commandTargetGrowth543('),to543=doc530.indexOf('function currentGrowth287(',from543);
const verified543={id:'a',confirmed:false,targetVerified:true,from:'sender',to:'target',at:moment530},row543={id:'target',startedAt:moment530-600000};
const make543=(commands,points)=>new Function('kickCommands319','kickViewerHistory','validId',doc530.slice(from543,to543)+';return commandTargetGrowth543;')({rows:new Map(commands.map(x=>[x.id,x]))},{points:()=>points},(p,id)=>typeof id==='string'&&!!id);
const sample543=[{at:moment530-5000,value:100},{at:moment530+10000,value:102}];
assert.equal(make543([verified543],sample543)([row543],moment530+30000,[])[0].delta,2);
assert.equal(make543([{...verified543,targetVerified:false}],sample543)([row543],moment530+30000,[]).length,0);
assert.equal(make543([verified543],sample543)([{...row543,startedAt:moment530-20000}],moment530+30000,[]).length,0);
assert.equal(make543([verified543],sample543)([row543],moment530+30000,[{id:'target',start:row543.startedAt,beforeAt:moment530-10000,at:moment530+20000}]).length,0);
assert.equal(make543([verified543],[{at:moment530-5000,value:100},{at:moment530+10000,value:100}])([row543],moment530+30000,[]).length,0);
module.exports=async function(browser){
 const now=Date.now(),start=now-600000,cmd={id:'a'.repeat(64),at:now-30000,from:'caster',to:'target',kind:'raid',targetVerified:true,confirmed:false},noTarget={id:'b'.repeat(64),at:now-31000,from:'caster',to:'',kind:'host',targetVerified:false,confirmed:false},older={...cmd,id:'c'.repeat(64),at:now-86400000,from:'older'};
 const surge={kind:'viewer-surge',id:'target',name:'target',start,at:now-20000,beforeAt:now-40000,before:100,after:150,delta:50,confirmed:false,sourceStatus:'unknown'};
 const smallCommand={...cmd,id:'d'.repeat(64),to:'smalltarget'},conflicting={...cmd,id:'e'.repeat(64),to:'other'},competing={...cmd,id:'f'.repeat(64),to:'other',from:'another'};
 const smallGrowth={...surge,kind:'viewer-growth',id:'smalltarget',name:'smalltarget',before:200,after:208,delta:8},other={...surge,id:'other',name:'other',sourceStatus:'correlated',senderCandidate:{id:'different',name:'different',before:100,after:50,drop:50}};
 const startup={...surge,id:'startup',name:'startup',start:now-50000};const startupVerified={...startup,id:'startupconfirmed',name:'startupconfirmed'};const startupCmd={...cmd,id:'9'.repeat(64),to:'startupconfirmed'};const routeOnly={...cmd,id:'8'.repeat(64),to:'identifiedwithoutgrowth'};const archiveOnly={...cmd,id:'7'.repeat(64),at:now-240000,to:'historytarget'};const commands={status:'ok',rows:[cmd,noTarget,smallCommand,conflicting,competing,startupCmd,routeOnly,archiveOnly],nextCursor:'kick-command-319:'+String(archiveOnly.at).padStart(13,'0')+':'+archiveOnly.id,retention:'no-expiry'};
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];let growthCalls=0,historyCalls=0;page.on('pageerror',e=>errors.push(e.message));
  const live={status:'ok',home:true,fetchedAt:new Date(now).toISOString(),stale:false,entries:[{id:'caster',name:'caster',title:'live',kickOfficialId:101,viewers:42,chatSubscriptionVerified:true,startedAt:new Date(start).toISOString()}]};
  const creator={platform:'kick',creator:'u101',program:'caster',slug:'caster',name:'caster',title:'live',startedAt:start,firstSeen:now-60000,lastSeen:now-1000,samples:2,bestRank:2,lastRank:3,metrics:{viewers:{last:42,peak:50}}};
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.pathname==='/rankings/next'||u.pathname==='/rankings/creator')return route.fulfill({contentType:'text/html',body:fs.readFileSync(u.pathname.endsWith('next')?'rankings/v23.html':'rankings/creator.html','utf8')});
   if(u.pathname==='/api/home-ranking-data'){if(width===390)await new Promise(resolve=>setTimeout(resolve,250));return route.fulfill({json:{status:'ok',frames:{nico:{...live,entries:[]},kick:live}}});}
   if(u.pathname==='/api/kick-raid-archive')return route.fulfill({json:{status:'ok',rows:[surge,other,startup,startupVerified],retention:'no-expiry',commands319:width===1480?null:commands,nextCursor:null}});
   if(u.pathname==='/api/kick-growth-archive'){growthCalls++;return route.fulfill({json:{status:'ok',rows:[smallGrowth],retention:'no-expiry',nextCursor:null}});}
   if(u.pathname==='/api/kick-raid-commands')return route.fulfill({json:u.searchParams.has('before')?{status:'ok',rows:[older],nextCursor:null,retention:'no-expiry'}:{...commands,checkedAt:now}});
   if(u.pathname==='/api/kick-program-archive'){if(u.searchParams.get('q')!=='historytarget')return route.fulfill({json:{status:'unavailable'}});return route.fulfill({json:{status:'ok',scope:'observed-kick-programs',records:[{id:'historytarget',creator:'u999',start,lastSeen:now,provider:'historytarget'}]}});}
   if(u.pathname==='/api/kick-viewer-rank-archive'&&u.searchParams.get('creator')==='u999'){historyCalls++;assert.equal(u.searchParams.get('through'),String(archiveOnly.at+90000));const rows=[[-15000,100],[10000,150]].map(([delta,raw])=>({id:'historytarget',creator:'u999',start,at:archiveOnly.at+delta,recordedAt:archiveOnly.at+delta,raw,kind:'rank'}));return route.fulfill({json:{status:'ok',retention:'no-expiry',rows}});}
   if(u.pathname==='/api/creator-records')return route.fulfill({json:{status:'ok',profile:{name:'caster',slug:'caster'},rows:[creator],nextCursor:null}});
   if(u.pathname==='/api/creator-insights')return route.fulfill({json:{status:'ok',slug:'caster',session:null,raids:[surge,{...startup,id:'caster',name:'caster'}],commands319:commands,nextCursor:null}});
   return route.fulfill({json:{status:'unavailable'}});
  });
  try{
   await page.goto('https://fixture.local/rankings/next');await page.locator('button[data-platform="kick"]').click();
   const rail=page.locator('#kiSide'), raid=rail.locator('.raid-compact-feed543'),growth=rail.locator('.ki-growth287');
   await raid.getByText('target',{exact:true}).waitFor({timeout:10000});await rail.getByText(/^チャット購読 1\/1番組/).waitFor({timeout:10000});assert.match(await rail.innerText(),/チャット購読 1\/1番組/);
   assert.equal(await rail.locator('.ki-command-section319').count(),0,'same routes not repeated on right rail');
   assert.equal(await rail.locator('.raid-compact-feed543').count(),1);
   // Test actual inherited foreground/background pairs, including dark device preference.
   for(const colorScheme of ['light','dark']){
    await page.emulateMedia({colorScheme});
    const contrast=await rail.evaluate(root=>{
     const rgb=s=>{const n=s.match(/[0-9.]+/g)?.map(Number);return n&&n.length>=3?n:null;};
     const l=rgb=>{if(!rgb)throw Error('Unrecognized computed RGB color');return rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((r,v,i)=>r+v*[.2126,.7152,.0722][i],0);};
     const background=n=>{while(n){const c=rgb(getComputedStyle(n).backgroundColor);if(c&&c[3]!==0)return c;n=n.parentElement;}return [255,255,255];};
     const selectors=['.raid-compact-head543 h3','.raid-compact-head543 small','.raid-compact-count543 b','.raid-compact-count543 small','.raid-compact-actions543 button','.raid-compact-coverage543','.raid-compact-fold543>summary','.raid-compact-feed543 .raid-person398','.raid-compact-feed543 .raid-arrow499','.kick-ban-status510 h3','.kick-ban-status510 p','.kick-ban-status510 a','.kick-ban-badge510'];
     return selectors.flatMap(selector=>[...root.querySelectorAll(selector)].filter(n=>n.getClientRects().length).map(n=>{const fg=rgb(getComputedStyle(n).color),bg=background(n),levels=[l(fg),l(bg)].sort((a,b)=>a-b);return {selector,ratio:(levels[1]+.05)/(levels[0]+.05)};}));
    });
    assert.ok(contrast.some(x=>x.selector==='.raid-compact-head543 h3'));
    assert.deepEqual(contrast.filter(x=>x.ratio<4.5),[],colorScheme+' readable raid rail');
    assert.ok(await rail.locator('.raid-compact-head543').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'heading overflow');
   }

   await raid.getByText('smalltarget',{exact:true}).waitFor();await raid.getByText('startupconfirmed',{exact:true}).waitFor();
   await raid.getByText('historytarget',{exact:true}).waitFor({timeout:15000});assert.equal(await raid.locator('[data-raid-evidence398="command"]').count(),4);assert.equal(historyCalls,1);
   const route=raid.locator('.raid-command-route507');await route.getByText('identifiedwithoutgrowth',{exact:true}).waitFor();assert.equal(await route.count(),1);assert.match(await route.innerText(),/本人・宛先照合済み.*視聴者増加・実行・移動人数は未確認/s);assert.equal(await route.locator('.ki-gain366').count(),0);assert.equal(await route.getByText('宛先不明',{exact:true}).count(),0);assert.equal(await route.getByText('other',{exact:true}).count(),0);
   assert.equal(await raid.getByText('startup',{exact:true}).count(),0);assert.equal(await raid.getByText('other',{exact:true}).count(),0);
   assert.equal(await rail.locator('[data-side-key354="raid-growth543"]').getAttribute('open'),null);await rail.locator('[data-side-key354="raid-growth543"] > summary').click();
   await growth.getByText('startup',{exact:true}).waitFor();assert.equal(growthCalls,1,'standalone home growth archive is loaded');assert.equal(await growth.getByText('smalltarget',{exact:true}).count(),0);assert.equal(await growth.getByText('other',{exact:true}).count(),1);assert.match(await growth.innerText(),/配信開始後5分以内の増加/);
   assert.ok(await rail.locator('.kick-ban-status510').isVisible());await rail.getByRole('button',{name:'速報を更新',exact:true}).click();await page.waitForTimeout(250);assert.equal(growthCalls,1,'manual raid refresh does not repeatedly fetch the growth archive');assert.notEqual(await rail.locator('[data-side-key354="raid-growth543"]').getAttribute('open'),null,'fold state stays open');
   await rail.getByRole('button',{name:'全読込分',exact:true}).click();await rail.locator('[data-side-key354="raid-saved543"] > summary').click();await rail.getByRole('button',{name:'過去のコマンド観測'}).click();await raid.getByText('older',{exact:true}).waitFor();
   await rail.getByRole('button',{name:'全履歴・グラフ'}).click();const side=page.locator('#kiCenter .ki-command-section319');await side.getByText('caster → target',{exact:true}).waitFor();assert.match(await side.innerText(),/公式レイドコマンド観測.*実行未確認/s);assert.doesNotMatch(await side.innerText(),/宛先不明/);assert.match(await side.innerText(),/チャット購読確認 1\/1番組/);assert.ok(await side.locator('[data-command-refresh367]').isVisible());assert.match(await side.innerText(),/同じ観測区間の宛先視聴者増加 \+50人/);assert.match(await side.innerText(),/同じ観測区間の宛先視聴者増加 \+8人/);assert.equal(await side.locator('.command-row367').filter({hasText:'other'}).count(),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.goto('https://fixture.local/rankings/creator?platform=kick&id=u101&slug=caster');await page.locator('#tab-raid').click();
   const host=page.locator('#raidRows');await host.getByText('caster → target',{exact:true}).waitFor();assert.match(await host.innerText(),/実行未確認/);assert.doesNotMatch(await host.innerText(),/宛先不明/);assert.match(await host.innerText(),/配信開始後5分以内の増加/);await host.getByRole('button',{name:'過去のコマンド観測'}).click();await host.getByText('older → target',{exact:true}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   console.log('Kick command global and creator page',width,'PASS');
  }finally{await page.close();}
 }
};
