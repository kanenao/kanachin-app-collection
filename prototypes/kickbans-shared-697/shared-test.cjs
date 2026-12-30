'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
process.env.RANKING_OFFLINE_TEST='1';
const base=path.resolve(process.argv[2]),bytes=fs.readFileSync(process.argv[3]),sha=crypto.createHash('sha256').update(bytes).digest('hex'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'kickban697-')),root=path.join(tmp,'base'),data=path.join(tmp,'data');
fs.cpSync(base,root,{recursive:true,force:false,errorOnExist:true});fs.mkdirSync(data);
const u=require(path.join(root,'updater.cjs')),files=u.unpack(bytes,{schema:1,channel:'stable',version:'1.4.2',bundle:'v1.4.2.json',sha256:sha}),stage=path.join(root,'.updates','v1.4.2');
fs.mkdirSync(stage,{recursive:true});for(const [name,value] of Object.entries(files))fs.writeFileSync(path.join(stage,name),value);
u.testFiles(stage);console.log('Original updater exact offline suite PASS');
const mod=require(path.join(stage,'live-stats.cjs')).homeArchiveApi308;
const DAY=86400000,t0=Date.UTC(2026,11,30,8),icon=id=>'https://files.kick.com/images/user/'+id+'/profile_image/conversion/fixture.webp';
let now=t0,mode='first',recentCalls=0,individualCalls=0,home;
const stamp=at=>new Date(at).toISOString().slice(0,19).replace('T',' '),ev=(type,at)=>({type,createdAt:stamp(at)}),row=(slug,id,type,at)=>({...ev(type,at),slug,profilePicture:icon(id),userId:777}),response=d=>new Response(JSON.stringify(d),{headers:{'content-type':'application/json'}});
const identities=[{id:'known_jp',bid:'888',name:'Fixture JP'},{id:'still_banned',bid:'999',name:'Fixture active'}];
const fetcher=async(url,opt)=>{
 assert.equal(opt.redirect,'error');assert.equal(opt.method,'GET');
 if(url==='https://api.kickbans.app/actions/recent'){
  recentCalls++;
  if(mode==='error')return new Response('',{status:503});
  if(mode==='rate')return new Response('',{status:429,headers:{'Retry-After':'600'}});
  if(mode==='empty')return response([]);
  if(mode==='release')return response([row('known_jp','888','UNBAN',t0+120000)]);
  return response([row('known_jp','888','BAN',t0-2*DAY),row('still_banned','999','BAN',t0-DAY),row('unknown','777','BAN',t0-DAY),row('mismatch','888','UNBAN',t0-1000)]);
 }
 individualCalls++;
 if(url==='https://api.kickbans.app/users/known_jp')return response({slug:'known_jp',profilePicture:icon('888'),isBanned:mode!=='release',actions:[ev('BAN',t0-60*DAY),ev('UNBAN',t0-20*DAY),ev('BAN',t0-2*DAY),...(mode==='release'?[ev('UNBAN',t0+120000)]:[])]});
 if(url==='https://api.kickbans.app/users/still_banned')return response({slug:'still_banned',profilePicture:icon('999'),isBanned:true,actions:[ev('BAN',t0-DAY)]});
 throw Error('unapproved fixture URL');
};
const open=enabled=>mod.createHomeArchive308(data,mod,{clock:()=>now,recoveryEnabled:false,endedEventEnabled:false,banHistoryEnabled:enabled,banHistoryFetcher:fetcher});
const url=new URL('http://127.0.0.1/api/home-archive/kickbans-history-697');
(async()=>{
 try{
  home=open(false);assert.equal((await home.route(url)).shared,false);assert.equal(recentCalls,0);home.close();home=open(true);
  const frame={status:'ok',home:true,fetchedAt:new Date(now).toISOString(),stale:false,entries:identities.map((x,i)=>({id:x.id,name:x.name,viewerBroadcasterId288:Number(x.bid),viewers:100-i,startedAt:new Date(now-3600000).toISOString(),viewerObservationVerified287:true,viewerObservedAt287:now,profilePicture:icon(x.bid)}))};
  const rows=mod.creatorObservation292('kick',frame,now);assert.equal(rows.length,2);assert.equal(await mod.saveCreatorObservations292(home.storage,'kick',rows,now),2);
  assert.equal((await home.route(url)).status,'waiting');await home.banHistoryFixture697.tick();let d=await home.route(url);
  assert.equal(d.status,'ok');assert.equal(d.official,false);assert.equal(d.shared,true);assert.equal(d.completeHistory,false);assert.equal(d.observedSince,t0);assert.equal(d.rows.length,3);const {projectKickBansShared697}=await import('./project.mjs');assert.deepEqual(projectKickBansShared697(d,now),d);const exposed=projectKickBansShared697({...d,secret:'PRIVATE',rows:[...d.rows.map(r=>({...r,raw:'PRIVATE'})),{...d.rows[0],slug:'bad<script>'}]},now);assert.equal(exposed.rows.length,3);assert.ok(!JSON.stringify(exposed).includes('PRIVATE'));assert.equal(projectKickBansShared697({...d,shared:false},now),null);
  assert.equal(d.rows.filter(x=>x.type==='ban-report').length,2);assert.equal(d.rows.find(x=>x.releaseAt)?.banAt,t0-60*DAY);assert.equal(d.rows.find(x=>x.releaseAt)?.releaseAt,t0-20*DAY);
  assert.ok(!JSON.stringify(d).includes('"unknown"')&&!JSON.stringify(d).includes('"mismatch"')&&!JSON.stringify(d).includes('userId'));assert.equal(individualCalls,2);
  await home.banHistoryFixture697.tick();assert.equal(recentCalls,1);assert.equal(individualCalls,2);
  home.close();home=open(true);assert.deepEqual(await home.route(url),d);await home.banHistoryFixture697.tick();assert.equal(recentCalls,1,'durable due prevents restart burst');
  now+=120000;mode='release';await home.banHistoryFixture697.tick();d=await home.route(url);assert.equal(d.rows.filter(x=>x.type==='unban-report').length,2);assert.equal(d.rows.find(x=>x.releaseAt===t0+120000).banAt,t0-2*DAY);assert.equal(d.rows.find(x=>x.releaseAt===t0+120000).expiresAt,t0+120000+30*DAY);assert.equal(d.rows.filter(x=>x.type==='ban-report').length,1);assert.equal(individualCalls,2,'15-minute account backoff retained');
  now+=120000;mode='error';await home.banHistoryFixture697.tick();d=await home.route(url);assert.equal(d.stale,true);assert.equal(d.sourceStatus,'unavailable');assert.equal(d.rows.length,3);assert.equal(d.rows.filter(x=>x.type==='ban-report').length,1);
  now=t0+120000+30*DAY;assert.equal((await home.route(url)).rows.filter(x=>x.type==='unban-report').length,1);now++;assert.equal((await home.route(url)).rows.filter(x=>x.type==='unban-report').length,0);assert.equal((await home.route(url)).rows.filter(x=>x.type==='ban-report').length,1);
  mode='rate';await home.banHistoryFixture697.tick();const n=recentCalls;now+=300000;await home.banHistoryFixture697.tick();assert.equal(recentCalls,n);assert.equal((await home.route(url)).rows.length,1);
  const invalid=await home.route(new URL(url+'?account=888'));assert.equal(invalid.status,'error');
  home.close();home=null;
  const sqlite=new DatabaseSync(path.join(data,'ranking-public-archive-v1.sqlite'),{readOnly:true});try{assert.equal(sqlite.prepare("SELECT count(*) AS n FROM archive_records WHERE k='kickbans-shared-observations-697'").get().n,1);assert.ok(sqlite.prepare("SELECT count(*) AS n FROM archive_records WHERE k LIKE 'creator-record-292:kick:%'").get().n>=2)}finally{sqlite.close()}
  console.log('Actual home archive single SQLite writer: verified Japanese identity, old BAN+release, reban/release, durable cooldown and restart, upstream failure/rate limit, exact 30-day boundary, unclosed retained, read-only shared view PASS');
 }finally{try{home?.close()}finally{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:250})}}
})().catch(e=>{console.error(e);process.exitCode=1});
