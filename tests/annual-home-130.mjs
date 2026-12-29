import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import cp from 'node:child_process';import crypto from 'node:crypto';import {createRequire} from 'node:module';import {DatabaseSync} from 'node:sqlite';
import {annualRankingPublic130,annualRankingQuery130} from '../rankings/annual-ranking-130.mjs';
import {boardDeployment643} from '../rankings/board-deployment-643.mjs';
import {boardApi600} from '../rankings/board-relay-600.mjs';
const require=createRequire(import.meta.url),source=path.resolve(process.env.HOME130_BASE||'live-ranking-server-v0.4.7'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'home-annual-130-')),root=path.join(tmp,'base'),data=path.join(tmp,'data');
fs.cpSync(source,root,{recursive:true,filter:p=>!p.split(path.sep).includes('.updates')});fs.mkdirSync(data,{recursive:true});
const u=require(path.join(root,'updater.cjs')),raw=fs.readFileSync('live-ranking-updates/v1.3.0.json'),manifest={version:'1.3.0',sha256:'ca40548d8d4d659707509480c84aae60e015c5bac280557c6d8ea94455abfbe0'},bundle=u.unpack(raw,manifest),stage=u.codeDir(root,manifest.version);
try{const file=path.join(tmp,'regenerated.json');cp.execFileSync(process.execPath,['rankings/build-annual-ranking-130.cjs','live-ranking-updates/v1.2.0.json',file]);assert.deepEqual(fs.readFileSync(file),raw);fs.mkdirSync(stage,{recursive:true});for(const [k,v] of Object.entries(bundle))fs.writeFileSync(path.join(stage,k),v);u.testFiles(stage);u.activate(root,'1.3.0');assert.equal(u.readState(root),'1.3.0');
 const prior=JSON.parse(fs.readFileSync('live-ranking-updates/v1.2.0.json','utf8'));for(const k of Object.keys(bundle))if(!['live-stats.cjs','details.cjs'].includes(k))assert.equal(bundle[k],prior.files[k].replaceAll('1.2.0','1.3.0'),k);assert.equal(Object.keys(bundle).length,12);
 const now=Date.now(),year=new Date(now+32400000).getUTCFullYear()-1,at=Date.UTC(year,5,1,12),day=86400000,program='lv123456';
 const a=new DatabaseSync(path.join(data,'ranking-public-archive-v1.sqlite'));a.exec('CREATE TABLE archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');const put=a.prepare('INSERT INTO archive_records VALUES(?,?)');
 const key=program+':'+('a'.repeat(24));put.run('creator-gift-detail-304:x:gift:'+key,JSON.stringify({key,programId:program,program:'合成番組',creator:'u123',kind:'gift',name:'合成ギフト',points:600,at}));
 for(const [i,total,points] of [[1,100,10],[2,150,50]]){const t=at+i*60000,r={creator:'u123',kind:'support',key:'ad:'+program,metric:'advertising',programId:program,at:t,points,totalPoints:total,explicit:true};put.run('creator-gift-detail-304:u123:support:'+t+':ad:'+program,JSON.stringify(r));}
 const daily=(p,id,t,n)=>{const date=new Date(t+32400000).toISOString().slice(0,10);put.run('creator-daily-293:'+p+':'+id+':'+date,JSON.stringify({platform:p,creator:id,date,name:'合成配信',ranks:{followers:{lastAt:t,lastValue:n}}}));};for(const p of ['nico','kick']){daily(p,'u123',at,100);daily(p,'u123',at+day,140);}
 a.close();
 const k=new DatabaseSync(path.join(data,'kick-webhook.sqlite'));k.exec('CREATE TABLE gift_daily(bid INTEGER NOT NULL,kind TEXT NOT NULL,day TEXT NOT NULL,total INTEGER NOT NULL,events INTEGER NOT NULL,PRIMARY KEY(bid,kind,day))');const date=year+'-06-01';k.prepare('INSERT INTO gift_daily VALUES(?,?,?,?,?)').run(123,'kicks.gifted',date,90,2);k.prepare('INSERT INTO gift_daily VALUES(?,?,?,?,?)').run(123,'channel.subscription.gifts',date,3,1);k.close();
 // Existing exact candidate advertisement writer, no test-only data path in production.
 const ledger=new DatabaseSync(path.join(data,'nico-gift-lifetime-v1.sqlite')),details=require(path.join(stage,'details.cjs')),t0=Date.now()+1000;
 const row=t=>({id:'lv999999',name:'合成広告',advertisingAt:t,startedAt:t0-60000,advertisingSource:'公式一覧',advertising:t===t0?20:30});details.saveAdRank300(ledger,row(t0),'user:123',t0,false);details.saveAdRank300(ledger,row(t0+1),'user:123',t0+1,false);assert.equal(ledger.prepare('SELECT SUM(points) AS n FROM ad_annual_program_next').get().n,10);ledger.close();
 const listener=require('../rankings/listener-gifts-627.cjs').createListenerGiftStore375(data,()=>now-60000);listener.nico(program,{meta:{status:200},data:{histories:[{nicoadId:'1',userId:100,advertiserName:'公開合成名',adPoint:500,startedAt:Math.floor(now/1000),item:{name:'合成ギフト'}}]}},now);listener.close();
 const port=Number(process.env.HOME130_PORT||31531),url='http://127.0.0.1:'+port,secret='isolated-board-test-secret-130-not-real';let app;
 async function start(enabled){const env={...process.env,RANKING_PORT:String(port),RANKING_OFFLINE_TEST:'1',RANKING_DATA_DIR:data,RANKING_BOARD_ENABLED:enabled?'1':'0',BOARD_HOME_LINK_SECRET:secret};delete env.KICK_CLIENT_ID;delete env.KICK_CLIENT_SECRET;app=cp.spawn(process.execPath,[path.join(stage,'server.cjs')],{cwd:stage,env,stdio:['ignore','ignore','pipe']});let error='';app.stderr.on('data',d=>error+=d);for(let n=0;n<80;n++){try{const r=await fetch(url+'/health?summary=1');if(r.ok){assert.equal((await r.json()).mode,'hybrid-v1.3.0');return}}catch{}if(app.exitCode!==null)throw Error(error);await new Promise(r=>setTimeout(r,250));}throw Error('home not ready '+error);}
 async function stop(){if(app&&app.exitCode===null){app.kill();await new Promise(r=>app.once('close',r));}app=null;}
 try{await start(false);
 const get=async(platform,kind,mode,y=year,page=1)=>{const qs=new URLSearchParams({platform,kind,mode,year:String(y),page:String(page)}),q=annualRankingQuery130(qs,Date.now()),r=await fetch(url+'/api/home-archive/annual-ranking?'+qs),d=await r.json();assert.equal(r.status,200);const publicDoc=annualRankingPublic130(d,q,Date.now());assert.equal(publicDoc.featureReady,true);return publicDoc;};
 const gift=await get('nico','programGift','points');assert.equal(gift.rows[0].points,600);assert.equal(gift.rows[0].rank,1);assert.equal((await get('nico','giftTypes','points')).rows[0].points,600);
 const ad=await get('nico','ad','points');assert.equal(ad.totalPoints,50);assert.equal(ad.rows[0].owner,'user:123');assert.equal(ad.rows[0].intervals,1);
 assert.equal((await get('nico','followers','increase')).rows[0].change,40);assert.equal((await get('kick','followers','latest')).rows[0].lastValue,140);assert.equal((await get('kick','received','kicks')).rows[0].amount,90);assert.equal((await get('kick','received','giftSubs')).rows[0].amount,3);assert.equal((await get('kick','giftTypes','count')).rows.length,2);
 const missing=await get('nico','ad','points',year-1);assert.equal(missing.status,'waiting');assert.equal(missing.totalPoints,null);
 assert.equal((await fetch(url+'/api/home-archive/annual-ranking?platform=nico&kind=ad&mode=points&year='+year+'&year='+year)).status,400);
 const oldGift=await(await fetch(url+'/api/home-archive/nico-annual-support?platform=nico&year='+year)).json();assert.equal(oldGift.totalPoints,600);
 const roll=await(await fetch(url+'/api/home-archive/listener-gifts?platform=nico&days=30&sort=points&page=1')).json();assert.equal(roll.rows[0].points,500);
 assert.equal((await fetch(url+'/api/internal/board-v1',{method:'POST',body:'{}'})).status,503);assert.ok(!fs.existsSync(path.join(data,'board-v1.sqlite')));await stop();
 await start(true);
 const cfg={env:{BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,KICK_ADMIN_PASSWORD:'offline-admin-password'},adminReady:true,homeOrigin:'https://home.test',adminAuthorized:async()=>true,fetcher:(_url,opt)=>fetch(url+'/api/internal/board-v1',opt)};
 // v1.3.0 is an immutable pre-1000-response home. Its signed health route
 // must work, but the current public gate must reject this older capability.
 const directHealth=await boardApi600(new Request('https://board.test/api/board/health'),{enabled:true,secret,homeOrigin:cfg.homeOrigin,fetcher:cfg.fetcher});
 assert.equal(directHealth.status,200);const capability=await directHealth.json();
 assert.equal(capability.state,'ready');assert.equal(capability.perThread,500);assert.notEqual(capability.nextThreads,true);
 assert.equal((await boardDeployment643(new Request('https://board.test/api/board/health'),cfg)).status,503);
 assert.equal((await fetch(url+'/api/internal/board-v1',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,401);assert.equal((await fetch(url+'/api/rankings/compact')).status,200);
 console.log('Exact v1.3.0 original updater, all annual home API types, prior annual/rolling, direct ad writer and disabled/signed board gates PASS');
 }finally{await stop();}
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
