'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const root=path.resolve(process.env.HOME110_BASE||'live-ranking-server-v0.4.7'),u=require(path.join(root,'updater.cjs'));
const raw=fs.readFileSync('live-ranking-updates/v1.1.0.json'),m={version:'1.1.0',sha256:'744c3c90721cadc21c518da8f0bb431f99af8fd991389241659e8f5a125de515'};
const bundle=u.unpack(raw,m),base=JSON.parse(fs.readFileSync('live-ranking-updates/v1.0.0.json','utf8'));
assert.equal(u.validVersion('1.1.0'),true);assert.equal(u.newer('1.1.0','1.0.0'),true);assert.equal(u.newer('1.0.0','1.1.0'),false);
for(const p of Object.keys(bundle))if(p!=='live-stats.cjs')assert.equal(bundle[p],base.files[p].replaceAll('1.0.0','1.1.0'),p);
assert(bundle['live-stats.cjs'].includes('listener_annual_receipt627'));assert(bundle['live-stats.cjs'].includes('annualGiftResponse627'));
const temp=path.join(os.tmpdir(),'exact-annual-'+process.pid+'.json');try{cp.execFileSync(process.execPath,['rankings/build-annual-support-627.cjs','live-ranking-updates/v1.0.0.json',temp]);assert.deepEqual(fs.readFileSync(temp),raw);}finally{fs.rmSync(temp,{force:true});}
const dir=u.codeDir(root,m.version);fs.mkdirSync(dir,{recursive:true});for(const [k,s] of Object.entries(bundle))fs.writeFileSync(path.join(dir,k),s);
u.testFiles(dir);u.activate(root,m.version);assert.equal(u.readState(root),m.version);
(async()=>{
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'annual-home-test-')),now=Math.floor(Date.now()/1000)*1000,year=new Date(now+9*3600000).getUTCFullYear(),port=Number(process.env.HOME110_PORT||31491),url='http://127.0.0.1:'+port;
 const A=new DatabaseSync(path.join(data,'ranking-public-archive-v1.sqlite'));A.exec('CREATE TABLE archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');
 const p='lv123456',key=p+':'+'a'.repeat(24);A.prepare('INSERT INTO archive_records VALUES(?,?)').run('creator-gift-detail-304:x:gift:'+key,JSON.stringify({key,programId:p,program:'試験番組',creator:'u123',kind:'gift',name:'試験ギフト',points:600,at:now}));A.close();
 const listener=require('../rankings/listener-gifts-627.cjs').createListenerGiftStore375(data,()=>now-60000);listener.nico(p,{meta:{status:200},data:{histories:[{nicoadId:'1',userId:100,advertiserName:'公開試験名',adPoint:500,startedAt:now/1000,item:{name:'試験ギフト'}}]}},now);listener.close();
 const env={...process.env,RANKING_PORT:String(port),RANKING_OFFLINE_TEST:'1',RANKING_DATA_DIR:data};delete env.KICK_CLIENT_ID;delete env.KICK_CLIENT_SECRET;
 const app=cp.spawn(process.execPath,[path.join(dir,'server.cjs')],{cwd:dir,env,stdio:['ignore','ignore','pipe']});let error='';app.stderr.on('data',d=>error+=d);
 try{
  let health;for(let n=0;n<80;n++){try{const r=await fetch(url+'/health?summary=1');health=await r.json();if(r.ok)break}catch{}await new Promise(r=>setTimeout(r,250));}
  assert.ok(health,error);assert.equal(health.mode,'hybrid-v1.1.0');
  const a=await fetch(url+'/api/home-archive/nico-annual-support?platform=nico&year='+year),ad=await a.json();assert.equal(a.status,200);assert.equal(ad.status,'ok');assert.equal(ad.totalPoints,600);assert.equal(ad.rows[0].owner,'user:123');assert.equal(ad.partial,true);
  const l=await fetch(url+'/api/home-archive/listener-gifts?platform=nico&year='+year+'&sort=points&page=1'),ld=await l.json();assert.equal(l.status,200);assert.equal(ld.status,'ok');assert.equal(ld.year,year);assert.equal(ld.rows[0].points,500);assert.equal(ld.detailsRetentionDays,30);
  const short=await(await fetch(url+'/api/home-archive/listener-gifts?platform=nico&days=30&sort=points&page=1')).json();assert.equal(short.rows[0].points,500);
  assert.equal((await fetch(url+'/api/home-archive/listener-gifts?platform=nico&year='+year+'&days=30&sort=points')).status,400);
  assert.equal((await fetch(url+'/api/home-archive/listener-gifts?platform=kick&year='+year+'&sort=kicks')).status,400);
  const past=await(await fetch(url+'/api/home-archive/nico-annual-support?platform=nico&year='+(year-1))).json();assert.equal(past.status,'waiting');assert.equal(past.totalPoints,null);
  console.log('Original updater, exact v1.1.0 bundle, actual offline home year endpoints and rolling lookup PASS');
 }finally{app.kill();await new Promise(r=>app.once('close',r));fs.rmSync(data,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
