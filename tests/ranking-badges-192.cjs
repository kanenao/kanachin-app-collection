'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync,spawn}=require('node:child_process');
const read=f=>fs.readFileSync(f,'utf8'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const base='live-ranking-updates/',manifest=JSON.parse(read(base+'manifest.json'));
const home=async()=>{
 const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dashboard192-'));
 let server;
 try{
  const zip=Buffer.from(read(base+'validation/v0.4.7.zip.b64'),'base64');
  assert.equal(hash(zip),'9a7460f9840a7176f49f607183ff576c3d203f346df5f4721ca2f9c1261f9085');
  fs.writeFileSync(path.join(temp,'base.zip'),zip);execFileSync('unzip',['-q','base.zip'],{cwd:temp});
  const root=path.join(temp,'live-ranking-server-v0.4.7'),updater=require(path.join(root,'updater.cjs')),dir=path.join(root,'.updates','v'+manifest.version);
  const files=updater.unpack(fs.readFileSync(base+manifest.bundle),updater.manifest(manifest));fs.mkdirSync(dir,{recursive:true});
  for(const [name,body] of Object.entries(files))fs.writeFileSync(path.join(dir,name),body);
  updater.testFiles(dir);
  const port=31000+process.pid%10000,url='http://127.0.0.1:'+port;
  server=spawn(process.execPath,[path.join(dir,'server.cjs')],{cwd:dir,env:{...process.env,RANKING_PORT:String(port),RANKING_OFFLINE_TEST:'1',RANKING_DATA_DIR:path.join(temp,'data')}});
  server.stderr.pipe(process.stderr);
  for(let i=0;i<60;i++){
   await new Promise(r=>setTimeout(r,100));
   const res=await fetch(url+'/dashboard').catch(()=>null);if(!res?.ok)continue;
   const news=await (await fetch(url+'/api/nico-gift-news')).json();
   assert.ok(Array.isArray(news.liveRoster338.ids));
   return await res.text();
  }
  throw Error('dashboard did not start');
 }finally{if(server&&server.exitCode===null){server.kill();await new Promise(r=>server.once('exit',r));}fs.rmSync(temp,{recursive:true,force:true});}
};
async function test(browser){
 const dashboard=await home(),old=read('rankings/index.html'),next=read('rankings/next.html');
 const now=Date.now(),stamp=new Date(now).toISOString(),id='36867326',entry={rank:1,userId:id,name:'七原くん',id:'lv123456',title:'試験放送',overallScore:81,gift:0,visitors:10,comments:12,trend:'UP',providerKind:'user'};
 const row={userId:id,name:entry.name,rank:1,points:12000},gift={key:'202612-giftevent-demo',period:'active',metric:'gift',at:now,...row},ad={...gift,key:'202612-nicoadevent-demo',metric:'advertising',rank:4};
 const events={status:'ok',checkedAt:stamp,events:[{key:gift.key,title:'テストギフト',period:'active',url:'https://audition.nicovideo.jp/embedded/ranking?key='+gift.key,status:'ok',fetchedAt:stamp,rows:[row]}]};
 const news={status:'ok',observed:1,checkedAt:now,rows:[],rankings:[],events:[],adRankings:[],revenueRankings:[],eventNews:{standings:[],latestStandings:[gift,ad],changes:[],history:[],events:[]}};
 const kick={id:'kickdemo',name:'Kick配信者',title:'Kick番組',rank:1,viewers:246,overallScore:40,trend:'DOWN',kickEventMatches155:[{url:'https://kick.com/events/demo',title:'テストイベント',expiresAt:now+90000}]};
 const snap={server:'LIVE Ranking Server',status:'OK',mode:'hybrid-v'+manifest.version,updatedAt:stamp,niconicoFetchedAt:stamp,kickFetchedAt:stamp,niconicoStale:false,kickStale:false,niconico:[entry],kick:[kick],nicoGiftEvents:events,officialCampaigns142:[],jobs:{}};
 const worker=read('worker.js'),adapter=new Function(worker.slice(worker.indexOf('function enhancedHomeFrames('),worker.indexOf('function homeThumbnailTarget('))+';return enhancedHomeFrames')();
 const homeFrame={...snap,niconicoSource:'ニコニコ生放送・公式直接取得'};
 assert.equal(adapter(homeFrame,now).frames.kick.entries[0].kickEvent192.title,'テストイベント');
 assert.equal(adapter({...homeFrame,kickStale:true},now).frames.kick.entries[0].kickEvent192,undefined);
 const frame={home:true,status:'ok',fetchedAt:stamp,entries:[entry],stale:false},data={status:'ok',checkedAt:now,frames:{nico:frame,kick:{...frame,entries:[kick]}}};
 for(const html of [dashboard,old,next])for(const m of html.matchAll(/<script[^>]*>([^]*?)<\/script>/gi))new Function(m[1]);
 const extract=(html,start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
 const fn=new Function('giftEventCached',extract(dashboard,'function cumulativeLiveIds337(','function cumulativeLiveRefresh337(')+extract(dashboard,'function eventBadgeMembers339(','function newsRank339(')+';return eventBadgeMembers339')(null);
 const direct={...events.events[0],status:'api',checkedAt:stamp,period:undefined,active:true,scoreScope:'event'};
 assert.equal(fn(null,{...snap,stale:true,kickStale:true,officialCampaigns142:[direct]},now).get(id).live,true);
 assert.equal(fn(news,{...snap,niconicoStale:true},now).get(id).live,false);
 assert.equal(fn(null,{...snap,officialCampaigns142:[{...direct,end:now}]},now).size,0);
 const eventRanks=[{key:gift.key,scope:'event',source:'official-api',rank:2,points:0,checkedAt:stamp}];
 const ranks={status:'ok',eventNews:{events:[{key:gift.key,start:now-600000,end:now+600000}]},rows:[{...entry,eventRanks}]};
 assert.equal(fn(ranks,snap,now).get(id).crown,true);
 assert.equal(fn({...ranks,rows:[{...entry,eventRanks:[{...eventRanks[0],source:'estimated'}]}]},snap,now).size,0);
 const ignore=path.resolve('.assetsignore'),ignored=file=>{try{execFileSync('git',['-c','core.excludesFile='+ignore,'check-ignore','-q','--no-index',file]);return true;}catch(e){if(e.status===1)return false;throw e;}};
 if(fs.existsSync('.git')){assert.equal(ignored('assets/event-badges-335/both.webp'),false);assert.equal(ignored('live-ranking-updates/manifest.json'),true);assert.equal(ignored('worker.js'),true);}
 console.log('Stable package, complete LIVE roster, zero gift, latest standings, event dates and provider freshness passed');
 const unconfirmed=fn({status:'ok',eventNews:{standings:[{...gift,period:'unknown'}]}},snap,now).get(id);
 assert.ok(unconfirmed.broadcast&&unconfirmed.uncertain&&!unconfirmed.crown&&!unconfirmed.live);
 if(!browser)return;
 const routes={'/api/nico-gift-events':events,'/api/nico-gift-news':news,'/api/home-ranking-data':data,'/api/rankings/compact':snap};
 for(const [name,html] of [['home',dashboard],['old',old],['next',next]]){
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  try{
   page.on('pageerror',e=>errors.push(String(e.stack).slice(0,320)));
   await page.route('**/*',route=>{
    const u=new URL(route.request().url()),file=u.pathname;
    if(u.hostname==='img.nicoprofile.nimg.jp')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><circle cx="25" cy="25" r="24" fill="teal"/></svg>'});
    if(u.hostname!=='fixture.local')return route.abort();
    if(file==='/dashboard')return route.fulfill({contentType:'text/html',body:html});
    if(/^\/assets\/event-badges-335\/[a-z-]+\.webp$/.test(file))return route.fulfill({path:'.'+file});
    if(routes[file])return route.fulfill({json:routes[file]});
    return route.fulfill({json:{status:'pending',kick:[],niconico:[],rows:[],entries:[]}});
   });
   await page.goto('http://fixture.local/dashboard?rankView=nico');
   if(name==='next'){
    const status=page.locator('#rows .event-status386');await status.first().waitFor({state:'attached',timeout:5000});assert.match(await status.first().innerText(),/ギフト＋広告イベント/);assert.equal(await page.locator('.public-event-badge342').count(),0);
    await page.getByRole('button',{name:'公式イベント',exact:true}).click();await page.locator('#extraRows .event-status386').first().waitFor();assert.equal(await page.locator('.public-event-badge342').count(),0);
    await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log('Lite event text retained, decorative portraits removed');continue;
   }

   const badge=name==='home'?'.home-badge335':'.common-event-badge325';
   const card='[data-platform=nico] .rank-list '+badge;
   await page.locator(card).first().waitFor({state:'attached',timeout:5000});
   if(name!=='next'){
    const direct=(name==='home'?'#nico-gift-event-list table':'#home-nico-gift-list li')+' '+badge;
    for(const target of [direct,'.gn-gift-current299 .gn-event-line188 '+badge,'.gn-ad-current299 .gn-event-line188 '+badge,card]){
     const icon=page.locator(target).first();await icon.waitFor({state:'attached',timeout:4000});
     assert.equal(await icon.getAttribute(name==='home'?'data-kind':'data-badge325'),'both',target);
     assert.equal(await icon.locator('img').count(),2,target);
    }
    const kickCard=page.locator('[data-platform=kick] li[data-rank-id=kickdemo]');
    if(name==='home')assert.ok(await kickCard.locator('.home-badge335[data-kind=other]').count(),'verified Kick event');
   }
   const icon=page.locator(card).first();await icon.scrollIntoViewIfNeeded({timeout:4000});
   await page.waitForFunction(selector=>[...document.querySelectorAll(selector+' img')].filter(i=>i.complete&&i.naturalWidth>0).length>=2,card,{timeout:4000});
   const width=await icon.evaluate(n=>n.getBoundingClientRect().width);assert.ok(width>=32,'badge width '+width);
   await page.setViewportSize({width:390,height:844});
   assert.ok(await icon.evaluate(n=>n.getBoundingClientRect().width>=32));
   if(name==='home'){
    const state=await page.evaluate(({news,gift})=>{
     giftEventCached=null;giftNewsState180={...news,eventNews:{standings:[{...gift,period:'unknown'}]}};
     const badge=()=>document.querySelector('[data-platform=nico] .rank-list .home-badge335');
     homeBadgeRefresh335();const active=[badge()?.dataset.kind,badge()?.title];
     window.homeBadgeFrame335.niconicoStale=true;homeBadgeRefresh335();const offline=badge()?.dataset.kind;
     giftNewsState180.eventNews.endedKeys=[gift.key];homeBadgeRefresh335();return {active,offline,ended:!badge()};
    },{news,gift});
    assert.equal(state.active[0],'gift');assert.match(state.active[1],/開催期間未確認/);assert.equal(state.offline,'member');assert.ok(state.ended);
   }
   assert.deepEqual(errors,[]);console.log(name,'portrait + art rendered on desktop and mobile');
  }catch(e){
   console.error(name,errors.slice(0,3),await page.evaluate(()=>[...document.querySelectorAll('.rank-list,.gn-event-line188,#home-nico-gift-list,#nico-gift-event-list,#rows')].slice(0,10).map(n=>[n.className,n.textContent.slice(0,80),n.querySelectorAll('img').length])));
   throw e;
  }finally{await page.close();}
 }
}
module.exports=test;
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1;});
