'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {createDiskCompression323,lightLoad323,coldFile323,sampleWorth323,WAL_LIMIT}=require('../rankings/disk-compression-323.cjs');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rank-disk323-')),now=Date.now(),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
 try{
  const program=path.join(dir,'nico-gift-events-archive-v1','202611-giftevent-test','lv123456');fs.mkdirSync(program,{recursive:true});
  const old=path.join(program,'2026-11-01.json'),recent=path.join(program,'2026-11-02.json'),small=path.join(program,'2026-11-03.json'),image=path.join(program,'picture.jpg'),dbFile=path.join(dir,'ranking-public-archive-v1.sqlite'),secret=path.join(dir,'session.json'),incompressible=path.join(program,'2026-11-04.json');
  const fixture=JSON.stringify({schema:1,events:Array.from({length:3500},(_,i)=>({name:'公式ギフト',point:i%100,at:1793500000+i,program:'lv123456'}))});
  fs.writeFileSync(old,fixture);fs.writeFileSync(recent,fixture);fs.writeFileSync(small,'{}');fs.writeFileSync(image,fixture);fs.writeFileSync(dbFile,fixture);fs.writeFileSync(secret,fixture);fs.writeFileSync(incompressible,crypto.randomBytes(80000));
  for(const f of [old,small,image,dbFile,secret,incompressible])fs.utimesSync(f,new Date(now-7*86400000),new Date(now-7*86400000));
  assert.equal(await sampleWorth323(old),true);assert.equal(await sampleWorth323(incompressible),false);
  assert.equal(coldFile323(fs.lstatSync(old),path.basename(old),now),true);assert.equal(coldFile323(fs.lstatSync(recent),path.basename(recent),now),false);
  assert.equal(lightLoad323({at:now,cpu:42,memory:40},now),false);assert.equal(lightLoad323({at:now,cpu:12,memory:81},now),false);
  const before=hash(old),actions=[],f=async(file,mode,stat)=>{actions.push({file,mode});return mode==='dir'?{state:'directory-marked'}:{state:'compressed',before:stat.size,after:Math.floor(stat.size/2),hashMatched:true};};
  let clock=now;const machine=createDiskCompression323(dir,{platform:'win32',runner:f,clock:()=>clock});
  await machine.tick({at:clock,cpu:90,memory:20},clock);assert.equal(actions.length,0);
  for(let i=0;i<10;i++){clock+=120001;await machine.tick({at:clock,cpu:5,memory:15},clock);await machine.tick({at:clock,cpu:5,memory:15},clock);assert.ok(actions.length<=i+1);}
  assert.deepEqual(actions.filter(x=>x.mode==='file').map(x=>x.file),[old]);assert.equal(hash(old),before);assert.equal(machine.health().filesCompressed,1);assert.equal(machine.health().bytesSaved,fixture.length>0?Buffer.byteLength(fixture)-Math.floor(Buffer.byteLength(fixture)/2):0);assert.equal(machine.health().directoriesMarked,2);
  assert.equal(machine.health().dbCompression,'active-db-not-changed');assert.equal(machine.health().walLimitBytes,WAL_LIMIT);assert.ok(!JSON.stringify(machine.health()).includes(dir));machine.close();
  const unsupported=createDiskCompression323(dir,{platform:'linux',runner:()=>{throw Error('must not run');},clock:()=>clock});await unsupported.tick({at:clock,cpu:0,memory:0},clock);assert.equal(unsupported.health().status,'unsupported-platform');unsupported.close();
  // Real SQLite automatic reset and an old-version SELECT/JSON.parse read.
  const {sqliteArchive308}=require('../rankings/home-archive.cjs'),{DatabaseSync}=require('node:sqlite'),sqliteDir=path.join(dir,'sqlite'),archive=sqliteArchive308(sqliteDir),payload={text:'x'.repeat(20*1024*1024)};
  try{
   await archive.tx(s=>s.put('old-large',payload));const db=path.join(sqliteDir,'ranking-public-archive-v1.sqlite'),wal=db+'-wal',beforeWal=fs.statSync(wal).size;
   await archive.tx(s=>s.put('new-small',{value:0}));const afterWal=fs.statSync(wal).size;
   const previous=new DatabaseSync(db,{readOnly:true});try{const stored=previous.prepare('SELECT v,typeof(v) AS t FROM archive_records WHERE k=?').get('old-large');assert.equal(stored.t,'text');assert.equal(JSON.parse(stored.v).text.length,payload.text.length);assert.equal(previous.prepare('PRAGMA quick_check').get().quick_check,'ok');assert.deepEqual(await archive.storage.get('new-small'),{value:0});}finally{previous.close();}
   assert.ok(afterWal<=WAL_LIMIT);console.log('Real WAL normal reset',beforeWal,'→',afterWal,'bytes; legacy JSON and integrity PASS');
  }finally{archive.close();}
  console.log('Dedicated JSON allowlist, low-load scheduling, non-compressible/active/media/secret exclusion, byte and hash telemetry, no Linux operation PASS');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
