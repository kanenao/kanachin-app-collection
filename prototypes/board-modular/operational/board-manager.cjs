'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{fork}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const MAX=262144,TIME=1800;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const signing=m=>Buffer.from(JSON.stringify(['kanachin-board-module-v1',m.service,m.abi,m.sequence,m.sha256]));
const fault=(status=503)=>Object.assign(Error('board unavailable'),{status});
function safeFile(file){try{if(!fs.lstatSync(file).isFile())throw fault()}catch(e){if(e.code!=='ENOENT')throw e}return file}
function safeDir(dir){fs.mkdirSync(dir,{recursive:true,mode:0o700});if(!fs.lstatSync(dir).isDirectory())throw fault();return dir}
function exclusive(file){let db;try{db=new DatabaseSync(safeFile(file));db.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');return db}catch(e){try{db?.close()}catch{}throw fault()}}
function bounded(p,ms=TIME){let t;return Promise.race([p,new Promise((_,r)=>{t=setTimeout(()=>r(fault()),ms)})]).finally(()=>clearTimeout(t))}
function exited(p){return new Promise((resolve,reject)=>{if(p.exitCode!==null||p.signalCode!==null)return resolve();p.once('exit',resolve);p.once('error',reject)})}
function pack(p,key,bootstrap){
 if(!p||!p.manifest||typeof p.code!=='string'||p.code.length>MAX*2)throw fault();
 const m=p.manifest,code=Buffer.from(p.code,'base64');
 if(!code.length||code.length>MAX||code.toString('base64')!==p.code||m.service!=='board'||m.abi!==1||!Number.isSafeInteger(m.sequence)||m.sequence<1||sha(code)!==m.sha256)throw fault();
 if(m.sequence===1){if(m.signature!==null||m.sha256!==sha(bootstrap))throw fault()}
 else if(!key||typeof m.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.signature)||!crypto.verify(null,signing(m),key,Buffer.from(m.signature,'base64')))throw fault();
 return {manifest:m,code:p.code};
}
class BoardModuleStage{
 constructor({data,bootstrap,childCode,key,secret,packageDir}){
  if(typeof secret!=='string'||secret.length<32)throw fault();
  this.root=safeDir(path.join(data,'board-modular'));this.filename=safeFile(path.join(data,'board-v1.sqlite'));
  this.lock=exclusive(path.join(this.root,'coordinator.sqlite'));
  try{
   this.db=new DatabaseSync(safeFile(path.join(this.root,'control.sqlite')));
   this.db.exec('PRAGMA busy_timeout=1200; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS release(id INTEGER PRIMARY KEY CHECK(id=1),floor INTEGER NOT NULL,active TEXT NOT NULL,previous TEXT);');
   const cols=new Set(this.db.prepare('PRAGMA table_info(release)').all().map(x=>x.name));for(const [name,decl] of [['seen','INTEGER NOT NULL DEFAULT 1'],['pending','INTEGER'],['pending_sha','TEXT'],['rejected','INTEGER']])if(!cols.has(name))this.db.exec('ALTER TABLE release ADD COLUMN '+name+' '+decl);
   this.db.exec('UPDATE release SET seen=MAX(seen,floor)');
   this.bootstrap=Buffer.from(bootstrap);this.childCode=childCode;this.key=key?crypto.createPublicKey(key):null;this.secret=secret;this.packageDir=packageDir;
   this.base={manifest:{service:'board',abi:1,sequence:1,sha256:sha(this.bootstrap),signature:null},code:this.bootstrap.toString('base64')};
   this.db.prepare('INSERT OR IGNORE INTO release(id,floor,active,previous,seen,pending,pending_sha,rejected) VALUES(1,1,?,NULL,1,NULL,NULL,NULL)').run(JSON.stringify(this.base));
   // An interrupted attempt was never committed. Do not replay it after crash.
   this.db.exec('UPDATE release SET rejected=MAX(COALESCE(rejected,0),pending),pending=NULL,pending_sha=NULL WHERE pending IS NOT NULL');
   this.priorRuns=fs.readdirSync(this.root).filter(x=>/^run-/.test(x)).length;if(this.priorRuns>=3)throw fault();
   this.temp=fs.mkdtempSync(path.join(this.root,'run-'));this.childScript=path.join(this.temp,'child.cjs');fs.writeFileSync(this.childScript,childCode,{flag:'wx',mode:0o600});
   this.pending=new Map();this.owned=new Map();this.blockedDirs=0;this.id=0;this.phase='offline';this.child=null;this.busy=false;this.unsafe=false;this.closed=false;this.draining=false;this.drained=false;this.failureFingerprint=null;this.failUntil=0;
  }catch(e){try{this.db?.close()}catch{}try{this.lock.close()}catch{}throw e}
 }
 state(){const r=this.db.prepare('SELECT floor,active,previous,seen,pending,pending_sha,rejected FROM release WHERE id=1').get();if(!Number.isSafeInteger(r.seen)||r.seen<r.floor||(r.pending!==null&&(!Number.isSafeInteger(r.pending)||r.pending<=r.floor||r.pending>r.seen||!/^([a-f0-9]{64})$/.test(r.pending_sha||''))))throw fault();return {floor:r.floor,seen:r.seen,pending:r.pending,pendingSha:r.pending_sha,rejected:r.rejected,active:pack(JSON.parse(r.active),this.key,this.bootstrap),previous:r.previous?pack(JSON.parse(r.previous),this.key,this.bootstrap):null}}
 status(){let s=null;try{s=this.state()}catch{}return {state:this.phase,sequence:s?.active.manifest.sequence||null,floor:s?.floor??null,seen:s?.seen??null,pending:s?.pending??null,rejected:s?.rejected??null,retainedDirs:this.owned.size+this.blockedDirs,priorRuns:this.priorRuns,drained:this.drained}}
 rejectPending(){this.db.exec('UPDATE release SET rejected=MAX(COALESCE(rejected,0),pending),pending=NULL,pending_sha=NULL WHERE pending IS NOT NULL')}
 reject(){for(const x of this.pending.values())x.reject(fault());this.pending.clear()}
 cleanupOwned(p){const rec=this.owned.get(p);if(!rec)return;this.owned.delete(p);try{if(!fs.lstatSync(rec.dir).isDirectory())throw fault();const names=fs.readdirSync(rec.dir),allowed=rec.temporary?new Set(['board.cjs','board.sqlite','board.sqlite-wal','board.sqlite-shm','board.sqlite-journal','lock.sqlite','lock.sqlite-journal','lock.sqlite-wal','lock.sqlite-shm']):new Set(['board.cjs']);for(const name of names){const file=path.join(rec.dir,name);if(!allowed.has(name)||!fs.lstatSync(file).isFile()||(name==='board.cjs'&&sha(fs.readFileSync(file))!==rec.sha))throw fault()}for(const name of names)fs.unlinkSync(path.join(rec.dir,name));fs.rmdirSync(rec.dir)}catch{this.blockedDirs++}}
 async stop(p,{force=true}={}){if(!p)return;const end=exited(p);if(p.connected)try{p.send({kind:'drain'},()=>{})}catch{}try{await bounded(end)}catch{if(!force){this.unsafe=true;this.phase='quarantined';throw fault()}p.kill();try{await bounded(end,700)}catch(e){this.unsafe=true;this.phase='quarantined';throw e}}this.cleanupOwned(p)}
 async launch(p,temporary=false){
  if(this.owned.size+this.blockedDirs>=3)throw fault();const dir=fs.mkdtempSync(path.join(this.temp,'candidate-'));const source=path.join(dir,'board.cjs');fs.writeFileSync(source,Buffer.from(p.code,'base64'),{flag:'wx',mode:0o600});
  const instance=fork(this.childScript,[temporary?'preflight':'serve',source,p.manifest.sha256,temporary?path.join(dir,'board.sqlite'):this.filename,temporary?path.join(dir,'lock.sqlite'):path.join(this.root,'writer.sqlite')],{env:{PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',BOARD_HOME_LINK_SECRET:temporary?crypto.randomBytes(32).toString('hex'):this.secret},stdio:['ignore','ignore','ignore','ipc']});
  this.owned.set(instance,{dir,sha:p.manifest.sha256,temporary});let ready=false;
  try{
   await bounded(new Promise((resolve,reject)=>{
    instance.on('message',m=>{if(m?.kind==='ready'&&!ready){ready=true;resolve()}else if(m?.kind==='failed'&&!ready)reject(fault());else if(m?.kind==='result'&&this.child===instance){const x=this.pending.get(m.id);if(x){this.pending.delete(m.id);m.ok?x.resolve(m.data):x.reject(fault(m.status))}}});
    instance.once('error',reject);instance.once('exit',()=>{this.cleanupOwned(instance);if(!ready)reject(fault());if(this.child===instance){this.child=null;this.phase='offline';this.reject()}});
   }));
   if(temporary){await bounded(exited(instance));this.cleanupOwned(instance)}return instance;
  }catch(e){await this.stop(instance);throw e}
 }
 async boot(){
  if(this.closed||this.draining||this.busy||this.unsafe||this.child)return;this.busy=true;
  try{const state=this.state();try{this.child=await this.launch(state.active)}
   catch(e){if(!state.previous||this.unsafe)throw e;this.child=await this.launch(state.previous);this.db.prepare('UPDATE release SET active=?,previous=NULL,rejected=MAX(COALESCE(rejected,0),?) WHERE id=1').run(JSON.stringify(state.previous),state.active.manifest.sequence)}
   this.phase='ready';
  }finally{this.busy=false}
 }
 async update(){
  if(this.closed||this.draining||this.busy||this.unsafe||!this.packageDir||!this.child||!this.key)return;
  this.busy=true;let stopped=false,state,fingerprint;
  try{
   state=this.state();const file=safeFile(path.join(this.packageDir,'board-release.json'));if(!fs.existsSync(file))return;
   const st=fs.statSync(file);if(st.size>MAX*2)throw fault();
   const bytes=fs.readFileSync(file);if(bytes.length>MAX*2)throw fault();fingerprint=sha(bytes);if(fingerprint===this.failureFingerprint&&Date.now()<this.failUntil)return;
   const candidate=pack(JSON.parse(bytes.toString('utf8')),this.key,this.bootstrap);if(candidate.manifest.sequence<=state.seen)return;
   this.db.prepare('UPDATE release SET seen=?,pending=?,pending_sha=? WHERE id=1').run(candidate.manifest.sequence,candidate.manifest.sequence,candidate.manifest.sha256);
   await this.launch(candidate,true);if(this.closed||this.draining){this.rejectPending();return;}
   this.phase='updating';const until=Date.now()+TIME;while(this.pending.size&&Date.now()<until)await new Promise(r=>setTimeout(r,10));this.reject();
   const old=this.child;this.child=null;await this.stop(old);stopped=true;
   this.child=await this.launch(candidate);
   try{this.db.prepare('UPDATE release SET floor=?,active=?,previous=?,pending=NULL,pending_sha=NULL WHERE id=1').run(candidate.manifest.sequence,JSON.stringify(candidate),JSON.stringify(state.active))}
   catch(e){const p=this.child;this.child=null;await this.stop(p);throw e}
   this.phase='ready';
  }catch(e){
   if(fingerprint){this.failureFingerprint=fingerprint;this.failUntil=Date.now()+60000;}try{this.rejectPending()}catch{}
   if(stopped&&!this.unsafe&&!this.closed){try{this.child=await this.launch(state.active);this.phase='ready'}catch{this.phase='offline'}}
   else if(this.unsafe)this.phase='quarantined';else if(!this.child)this.phase='offline';
   throw e;
  }finally{this.busy=false}
 }
 async call(headers,body){
  if(this.closed||this.draining||this.phase!=='ready'||!this.child?.connected||this.pending.size>=8||typeof body!=='string'||Buffer.byteLength(body)>8192)throw fault();
  const p=this.child,id=++this.id;const promise=new Promise((resolve,reject)=>this.pending.set(id,{resolve,reject}));
  try{p.send({kind:'request',id,headers:{'x-board-time':headers['x-board-time'],'x-board-nonce':headers['x-board-nonce'],'x-board-signature':headers['x-board-signature']},body},e=>{if(e){const x=this.pending.get(id);this.pending.delete(id);x?.reject(fault())}});return await bounded(promise)}
  finally{this.pending.delete(id)}
 }
 async drainForCoreStop(){
  if(this.drained)return true;if(this.unsafe)throw fault();this.draining=true;this.phase='draining';const until=Date.now()+TIME*3;
  while((this.busy||this.pending.size)&&Date.now()<until)await new Promise(r=>setTimeout(r,10));
  if(this.busy||this.pending.size)throw fault();
  const p=this.child;await this.stop(p,{force:false});this.child=null;this.reject();
  this.db.close();this.lock.close();this.closed=true;this.drained=true;this.phase='drained';
  // Remove only our verified child script and empty owned run folder. Never
  // recursively erase prior runs, unknown files, or the real board DB.
  try{if(this.owned.size||this.blockedDirs||fs.readdirSync(this.temp).join(',')!=='child.cjs'||!fs.lstatSync(this.childScript).isFile()||sha(fs.readFileSync(this.childScript))!==sha(Buffer.from(this.childCode)))throw fault();fs.unlinkSync(this.childScript);fs.rmdirSync(this.temp)}catch{}
  return true;
 }
 async close(){return this.drainForCoreStop()}
}
module.exports={BoardModuleStage,signing};
