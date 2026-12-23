'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createRankingAcquisition325}=require('../rankings/ranking-acquisition-325.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ranking-acquisition-325-'));
const stamp=Date.parse('2026-12-23T14:00:00Z');
let now=stamp;
let release;
const job=(d,name)=>d.jobs.find(j=>j.name===name);
(async()=>{
 try{
  let a=createRankingAcquisition325(dir,{clock:()=>now});
  assert.equal(a.view().persistence,'waiting');assert.equal(a.view().observedSince,now);
  assert.equal(a.view().reservationMs,null);
  let pending=a.run('niconico',()=>new Promise(resolve=>release=resolve));
  assert.equal(job(a.view(),'niconico').running,true);
  now+=750;
  assert.equal(job(a.view(),'niconico').ongoingMs,750);assert.equal(job(a.view(),'niconico').workMs,0);
  assert.equal(await a.run('detail-kick',async()=>42),42); // unrelated job not tracked.
  await a.run('kick',async()=>{now+=1100;return 17;});
  now+=250;release(11);assert.equal(await pending,11);
  let m=a.view();assert.equal(job(m,'niconico').workMs,2100);assert.equal(job(m,'kick').workMs,1100);
  assert.equal(job(m,'niconico').completed,1);assert.equal(job(m,'kick').started,1);assert.equal(m.persistence,'saved');
  a=createRankingAcquisition325(dir,{clock:()=>now});assert.equal(job(a.view(),'niconico').workMs,2100);
  await assert.rejects(a.run('bridge',async()=>{now+=100;throw Error('collector error');}),/collector error/);
  assert.equal(job(a.view(),'bridge').completed,1);assert.equal(job(a.view(),'bridge').workMs,100);
  // Crash while a task was pending: persisted start remains; its unmeasured
  // duration is excluded and status becomes interrupted.
  let resolveCrash;const old=a.run('kick',()=>new Promise(r=>resolveCrash=r));now+=500;
  const b=createRankingAcquisition325(dir,{clock:()=>now});
  m=b.view();assert.equal(job(m,'kick').started,2);assert.equal(job(m,'kick').completed,1);assert.equal(job(m,'kick').interrupted,1);assert.equal(job(m,'kick').running,false);assert.equal(job(m,'kick').workMs,1100);
  // A new UTC day starts with independently measured values. Crossing task
  // belongs to its start day; its duration is not copied into today.
  now=Date.parse('2026-12-23T23:59:59.500Z');
  let next;const cross=b.run('niconico',()=>new Promise(r=>next=r));now+=1000;
  let day2=b.view();assert.equal(day2.day,'2026-12-24');assert.equal(day2.observedSince,now);
  assert.equal(job(day2,'niconico').started,0);
  next();await cross;
  await b.run('bridge',async()=>{now+=300;});
  assert.equal(job(b.view(),'bridge').started,1);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'ranking-acquisition-325','2026-12-23.json'))).jobs.niconico.started,2);
  // Do not overwrite damaged prior journal or interrupt the ranking pipeline.
  const invalid=path.join(dir,'ranking-acquisition-325','2026-12-25.json');
  now=Date.parse('2026-12-25T01:00:00Z');fs.writeFileSync(invalid,'not-json');
  const c=createRankingAcquisition325(dir,{clock:()=>now});
  assert.equal(c.view().status,'unavailable');assert.equal(await c.run('kick',async()=>99),99);assert.equal(fs.readFileSync(invalid,'utf8'),'not-json');
  const w=fs.readFileSync('worker.js','utf8'),segment=w.slice(w.indexOf('const LIVE_INTERVAL='),w.indexOf('const RANKING_ORIGIN='));
  const f=vm.runInNewContext(segment+';({safeHomeAcquisition325,safeHomeCompression325,homeBudgetSnapshot314})',{Date,Number,Math,JSON,Object,Array});
  const meta=f.safeHomeAcquisition325(day2,day2.checkedAt);assert.equal(meta.status,'ok');assert.equal(meta.jobs.length,3);assert.equal(meta.reservationMs,null);
  assert.equal(f.safeHomeAcquisition325({...day2,reservationMs:120000},day2.checkedAt),null);
  assert.equal(f.safeHomeAcquisition325(day2,day2.checkedAt+90001),null);
  const comp={status:'waiting-load',checkedAt:null,dbCompression:'active-db-not-changed',filesCompressed:0,filesChecked:0,bytesSaved:0,dbBytes:4000,walBytes:200,walLimitBytes:16777216};
  assert.equal(f.safeHomeCompression325(comp,now).bytesSaved,null);assert.equal(f.safeHomeCompression325(comp,now).dbBytes,4000);
  const measured=f.safeHomeCompression325({...comp,status:'compressed',checkedAt:now,filesCompressed:1,bytesSaved:65536,filesChecked:1},now);
  assert.equal(measured.bytesSaved,65536);assert.equal(measured.filesCompressed,1);
  const real=process.env.ADMIN_BUDGET_ACTUAL;if(real){const d=JSON.parse(fs.readFileSync(real));const a=f.homeBudgetSnapshot314(d,d.checkedAt);assert.equal(a.status,'ok');assert.equal(a.kick.count,d.frames.kick.entries.length);assert.equal(a.rankingAcquisition325,null);}
  // Verify the actual builder patches the existing scheduler wrapper; no
  // substitute data source, reservation projection, or extra DO write.
  const builder=fs.readFileSync('rankings/build-home-archive-308.cjs','utf8');assert.match(builder,/getRankAcquisition325\(\)\.run\(name,fn,/);assert.match(builder,/rankingAcquisition325:getRankAcquisition325\(\)\.view\(\)/);
  console.log('Acquisition: active measurements, persistent completed/interrupted runs, UTC rollover, malformed journal, strict relay and real old-snapshot fallback passed');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
