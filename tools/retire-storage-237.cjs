'use strict';
// One-time removal of retired, application-owned data on the designated home
// server. No command or path can be supplied by a browser or by a remote API.
const fs=require('node:fs'),p=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const version=[0,5,237].join('.');
const owner='kane-nao.tail7d733c.ts.net';
const tables=[
 ['nico-program-archive-v1.sqlite',['programs','archive_status']],
 ['nico-program-comments-v1.sqlite',['comments','comment_capture']],
 ['nico-local-recording-index-v1.sqlite',['recordings']]
];
const suffixes=['-journal','-shm','-wal',''];
const generated=/^lv[0-9]{5,15}_[a-f0-9]{24}(?:_[0-9]{6,}\.mp4|\.(?:mp4|mkv|webm|ts|mov)(?:\.partial-[a-f0-9]{12})?)$/;
function check(path,directory=false){
 const st=fs.lstatSync(path,{throwIfNoEntry:false});
 if(!st)return false;
 if(st.isSymbolicLink()||!(directory?st.isDirectory():st.isFile()&&st.nlink===1)||p.relative(fs.realpathSync.native(path),path)!=='')throw Error('unexpected storage path');
 return true;
}
function verifiedFiles(dir,name,required){
 const file=p.join(dir,name);
 for(const suffix of suffixes)check(file+suffix);
 if(check(file)&&fs.statSync(file).size){
  const db=new DatabaseSync(file,{readOnly:true});
  try{
   const has=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?");
   if(!required.every(t=>has.get(t)))throw Error('unexpected storage schema');
  }finally{db.close();}
 }
 return suffixes.map(s=>file+s);
}
function removeOwned(dir){
 if(!check(dir,true)||p.parse(dir).root===dir||/^\\\\/.test(dir))throw Error('invalid data directory');
 const archive=p.join(dir,'nico-local-recording-archive'),inbox=p.join(dir,'nico-authorized-recording-inbox');
 // Only generated names are eligible. Do not traverse subdirectories or remove import originals.
 const clips=check(archive,true)?fs.readdirSync(archive).filter(n=>generated.test(n)).map(n=>p.join(archive,n)):[];
 for(const file of clips)check(file);
 const databases=tables.flatMap(([name,required])=>verifiedFiles(dir,name,required));
 for(const file of [...clips,...databases]){
  if(!check(dir,true)||!check(p.dirname(file),true))throw Error('storage changed');
  if(check(file))fs.unlinkSync(file);
 }
 for(const folder of [archive,inbox]){
  if(check(folder,true)&&!fs.readdirSync(folder).length)fs.rmdirSync(folder);
 }
 if(databases.some(f=>check(f))||(check(archive,true)&&fs.readdirSync(archive).some(n=>generated.test(n))))throw Error('incomplete');
}
async function selfName(){
 // Use the local Tailscale client's own identity, never the machine's short name or a peer.
 const bin=p.join(process.env.ProgramFiles||'C:\\Program Files','Tailscale','tailscale.exe');
 const {stdout}=await require('node:util').promisify(require('node:child_process').execFile)(
  bin,['status','--json'],{windowsHide:true,timeout:8000,maxBuffer:4194304});
 return JSON.parse(stdout).Self?.DNSName;
}
async function migrate(root,dir,identity){
 const state=p.join(root,'.updates'),active=p.join(state,'active.json'),mark=p.join(state,'storage-revision-237');
 const current=()=>check(state,true)&&check(active)&&JSON.parse(fs.readFileSync(active,'utf8')).version===version;
 if(!current())return false;
 if(check(mark))return fs.readFileSync(mark,'utf8')==='done';
 const name=await identity();
 if(typeof name!=='string'||name.toLowerCase().replace(/\.$/,'')!==owner||!current())return false;
 removeOwned(dir);
 fs.writeFileSync(mark,'done',{flag:'wx',mode:0o600});
 return true;
}
function start(root,onComplete){
 if(process.platform!=='win32'||process.env.RANKING_OFFLINE_TEST==='1'||!process.send||
   !process.env.RANKING_DATA_DIR||!p.isAbsolute(process.env.RANKING_DATA_DIR))return;
 const dir=p.resolve(process.env.RANKING_DATA_DIR);
 let tries=0;
 async function run(){
  try{
   if(await migrate(root,dir,selfName)){onComplete();return;}
  }catch{console.warn('[update] Storage maintenance 237 deferred.');}
  if(++tries<5)setTimeout(run,60000).unref();
 }
 // The supervisor first activates a healthy update. Allow the previous recorder to close.
 setTimeout(run,45000).unref();
}
module.exports={start,migrate};
