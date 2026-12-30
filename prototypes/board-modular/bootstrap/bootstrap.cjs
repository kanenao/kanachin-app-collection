'use strict';
// Offline bootstrap proof only. It cannot install on a real server.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),net=require('node:net'),{spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const OLD_SUP='cb3d5710ebe0a52c977b236c3ce455c7e2057805fc17227c6fe990002db3b1eb';
const OLD_BUNDLE='c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b',DERIVED='e5db382e6e88c5ecd6e0d4ee0ff7c9c228c3c54cead3dadc8c3c3eba596e290e';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fingerprint=m=>Buffer.from(JSON.stringify(['kanachin-bootstrap-offline-v1',m.schema,m.version,m.sequence,m.oldSupervisor,m.oldBundle,m.newBundle,m.supervisor,m.helper,m.guard]));
function safe(file){try{if(!fs.lstatSync(file).isFile())throw Error('unsafe file')}catch(e){if(e.code!=='ENOENT')throw e}return file}
function fixture(root,confirm){
 if(process.env.RANKING_OFFLINE_TEST!=='1')throw Error('offline fixture only');
 root=fs.realpathSync(root);const marker=JSON.parse(fs.readFileSync(safe(path.join(root,'offline-bootstrap-fixture.json')),'utf8'));
 if(marker.schema!==1||!/^[a-f0-9]{32}$/.test(marker.token)||confirm!=='INSTALL OFFLINE '+marker.token)throw Error('explicit offline confirmation required');
 return root;
}
function ensureDir(dir){fs.mkdirSync(dir,{recursive:true,mode:0o700});if(!fs.lstatSync(dir).isDirectory())throw Error('unsafe directory');return dir}
function atomic(file,bytes){safe(file);const tmp=file+'.'+crypto.randomBytes(10).toString('hex')+'.tmp';let fd;
 try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=null;fs.renameSync(tmp,file);if(process.platform!=='win32'){const dir=fs.openSync(path.dirname(file),'r');try{fs.fsyncSync(dir)}finally{fs.closeSync(dir)}}}
 finally{if(fd!==null&&fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp)}catch{}}
}
function verifyPackage(m,items,key){
 if(!m||m.schema!==1||m.version!=='1.4.3-offline-bootstrap'||m.sequence!==1||m.oldSupervisor!==OLD_SUP||m.oldBundle!==OLD_BUNDLE||m.newBundle!==DERIVED||typeof m.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.signature))throw Error('invalid bootstrap manifest');
 const required=['oldBundle','newBundle','supervisor','helper','guard'];for(const k of required){if(!Buffer.isBuffer(items[k])||items[k].length>(k.endsWith('Bundle')?2097152:262144)||sha(items[k])!==m[k])throw Error('bootstrap bytes mismatch '+k)}
 if(!crypto.verify(null,fingerprint(m),crypto.createPublicKey(key),Buffer.from(m.signature,'base64')))throw Error('invalid bootstrap signature');
}
function db(root){
 const dir=ensureDir(path.join(root,'.bootstrap-test')),d=new DatabaseSync(safe(path.join(dir,'journal.sqlite')));
 d.exec("PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY CHECK(id=1),install TEXT NOT NULL,run TEXT NOT NULL,version TEXT,pid INTEGER); INSERT OR IGNORE INTO state VALUES(1,'empty','idle',NULL,NULL); CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,at INTEGER NOT NULL,phase TEXT NOT NULL);");return d;
}
function read(d){return d.prepare('SELECT install,run,version,pid FROM state WHERE id=1').get()}
function transition(d,column,value,version=null,pid=null){
 if(!['install','run'].includes(column))throw Error('column');
 d.exec('BEGIN IMMEDIATE');try{if(column==='install')d.prepare('UPDATE state SET install=? WHERE id=1').run(value);else d.prepare('UPDATE state SET run=?,version=?,pid=? WHERE id=1').run(value,version,pid);
 d.prepare('INSERT INTO events(at,phase) VALUES(?,?)').run(Date.now(),column+':'+value);d.exec('COMMIT');}catch(e){d.exec('ROLLBACK');throw e}
}
function lock(root,name){let d;try{d=new DatabaseSync(safe(path.join(ensureDir(path.join(root,'.bootstrap-test')),name)));d.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');return d}catch(e){try{d?.close()}catch{}throw Error('another coordinator or installer owns the fixture')}}
async function free(port){const s=net.createServer();try{await new Promise((r,j)=>{s.once('error',j);s.listen(port,'127.0.0.1',r)});return true}catch{return false}finally{if(s.listening)await new Promise(r=>s.close(r));}}
function stageBundle(root,version,bytes,engine=null){const u=engine||require(path.join(root,'updater.cjs')),files=u.unpack(bytes,{schema:1,channel:'stable',version,bundle:'v'+version+'.json',sha256:sha(bytes)}),dir=path.join(root,'.updates','v'+version);ensureDir(dir);
 for(const [f,s] of Object.entries(files)){const dest=safe(path.join(dir,f));if(fs.existsSync(dest)){if(!fs.readFileSync(dest).equals(Buffer.from(s)))throw Error('existing core byte mismatch');}else atomic(dest,Buffer.from(s));}
 u.testFiles(dir);return dir;
}
function loadPackage(root,key){
 const dir=path.join(root,'.bootstrap-test'),manifest=JSON.parse(fs.readFileSync(safe(path.join(dir,'release.json')),'utf8')),items={};
 for(const [k,f] of [['oldBundle','old.json'],['newBundle','new.json'],['supervisor','candidate.cjs'],['helper','bootstrap.cjs'],['guard','guard.cjs']])items[k]=fs.readFileSync(safe(path.join(dir,f)));
 verifyPackage(manifest,items,key);return {manifest,items,dir};
}
async function runTrial(root,confirm,env,forceFail=false){
 const p=spawn(process.execPath,[path.join(root,'.bootstrap-test','candidate.cjs'),root,confirm,'trial'],{cwd:root,env:{...env,RANKING_OFFLINE_TEST:'1',BOOTSTRAP_TRIAL_FAILURE:forceFail?'1':'0'},stdio:['ignore','ignore','pipe','ipc']});let result;
 const end=new Promise((resolve,reject)=>{p.on('message',m=>{if(m?.kind==='trial-result')result=m});p.once('exit',(code)=>{if(code!==0||!result)reject(Error('trial unknown'));else resolve(result)});p.once('error',reject)});
 // Do not kill by guessed PID; if trial timeout, durable run state remains uncertain.
 const timer=setTimeout(()=>{if(p.connected)p.send('stop',()=>{})},45000);
 try{return await end}finally{clearTimeout(timer)}
}
async function installFixture({root,confirm,manifest,items,key,env,failTrial=false,interruptBeforeReplace=false}){
 root=fixture(root,confirm);verifyPackage(manifest,items,key);
 const guard=lock(root,'installer-lock.sqlite'),d=db(root),dir=path.join(root,'.bootstrap-test'),original=safe(path.join(root,'supervisor.cjs'));
 try{
  const state=read(d);if(state.install!=='empty'||state.run!=='idle'||sha(fs.readFileSync(original))!==OLD_SUP||sha(fs.readFileSync(safe(path.join(root,'updater.cjs'))))!=='a6f363e13f1e0c760b8efe3729158fa95c5ce593bde10ecdd92a4140e2b97290'||sha(fs.readFileSync(safe(path.join(root,'start.cmd'))))!=='d5126f9571da3049de599df91e06003f86bd79eef28d1ae534b043bc6f0da14e')throw Error('unsafe state or original mismatch');
  if(!Number.isInteger(Number(env.RANKING_PORT))||!(await free(Number(env.RANKING_PORT))))throw Error('existing core still answering or port occupied');
  // Actual old/new inputs validated while untouched original is still present.
  stageBundle(root,'1.4.2',items.oldBundle);stageBundle(root,'1.4.3',items.newBundle);
  for(const [k,f] of [['oldBundle','old.json'],['newBundle','new.json'],['supervisor','candidate.cjs'],['helper','bootstrap.cjs'],['guard','guard.cjs']])atomic(path.join(dir,f),items[k]);
  atomic(path.join(dir,'release.json'),Buffer.from(JSON.stringify(manifest)));atomic(path.join(dir,'legacy-supervisor.cjs.bak'),fs.readFileSync(original));
  const keyBytes=Buffer.from(key);atomic(path.join(dir,'trusted-public.pem'),keyBytes);atomic(path.join(dir,'launch.json'),Buffer.from(JSON.stringify({schema:1,token:confirm.slice('INSTALL OFFLINE '.length),keySha256:sha(keyBytes)})));
  transition(d,'install','prepared');
  const outcome=await runTrial(root,confirm,{...env,BOOTSTRAP_TEST_PUBLIC_KEY:key},failTrial);
  if(read(d).run!=='idle')throw Error('trial core exit not proven');
  if(!outcome.updated){transition(d,'install','rollback');return outcome;}
  transition(d,'install','ready-to-replace');
  if(interruptBeforeReplace)throw Error('synthetic interruption before replacement');
  atomic(original,items.supervisor);transition(d,'install','installed');return outcome;
 }finally{d.close();guard.close()}
}
async function recoverFixture({root,confirm,key,port}){
 root=fixture(root,confirm);const guard=lock(root,'installer-lock.sqlite'),d=db(root);
 try{const s=read(d),p=loadPackage(root,key),original=path.join(root,'supervisor.cjs'),backup=fs.readFileSync(safe(path.join(p.dir,'legacy-supervisor.cjs.bak')));
 if(s.run!=='idle'||!['prepared','ready-to-replace','rollback'].includes(s.install)||!(await free(port))||sha(backup)!==OLD_SUP)throw Error('cannot prove safe rollback');
 const digest=sha(fs.readFileSync(original));if(digest!==OLD_SUP&&digest!==p.manifest.supervisor)throw Error('unexpected supervisor bytes');
 atomic(original,backup);transition(d,'install','recovered');
 }finally{d.close();guard.close()}
}
// Exact one-transition offline maintenance gate. No network or activation.
function coreSigning(m){return Buffer.from(JSON.stringify(['kanachin-core-maintenance-offline-v1',m.service,m.sequence,m.from,m.to,m.sha256]))}
async function prepareFixtureCore({root,confirm,key,port,manifest,raw}){
 root=fixture(root,confirm);
 if(manifest?.service!=='core'||manifest.sequence!==1||manifest.from!=='1.4.2'||manifest.to!=='1.4.3'||manifest.sha256!==DERIVED||sha(raw)!==DERIVED||typeof manifest.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(manifest.signature)||!crypto.verify(null,coreSigning(manifest),crypto.createPublicKey(key),Buffer.from(manifest.signature,'base64')))throw Error('unverified core maintenance');
 const a=lock(root,'installer-lock.sqlite');let s,d;
 try{
  s=lock(root,'supervisor-lock.sqlite');d=db(root);
  if(read(d).run!=='idle'||read(d).install!=='empty'||!(await free(port)))throw Error('core maintenance not idle');
  const u=require(path.join(root,'updater.cjs'));if(u.readState(root)!=='1.4.2')throw Error('unexpected active core');
  const m={schema:1,channel:'stable',version:'1.4.3',bundle:'v1.4.3.json',sha256:DERIVED};let calls=0;
  const fetcher=async target=>{calls++;if(target===u.BASE+'manifest.json')return new Response(JSON.stringify(m));if(target===u.BASE+m.bundle)return new Response(raw);throw Error('not an approved offline path')};
  const next=await u.prepare(root,'1.4.2',fetcher,u.testFiles);
  if(next!=='1.4.3'||u.readState(root)!=='1.4.2'||calls!==2)throw Error('prepare-only invariant failed');
  return {prepared:next,active:u.readState(root),calls};
 }finally{d?.close();s?.close();a.close()}
}
module.exports={sha,fingerprint,fixture,atomic,verifyPackage,stageBundle,loadPackage,db,read,transition,lock,free,sleep,installFixture,recoverFixture,coreSigning,prepareFixtureCore};
