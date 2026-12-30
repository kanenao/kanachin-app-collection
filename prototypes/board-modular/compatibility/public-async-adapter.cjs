'use strict';
// Independent public async updater candidate. OFFLINE proof gate remains closed
// to installed/production use; no reviewed input file is ever executed.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const {inspect}=require('../feeds/signed-feeds.cjs');
const SHA='a6f363e13f1e0c760b8efe3729158fa95c5ce593bde10ecdd92a4140e2b97290';
function hash(b){return crypto.createHash('sha256').update(b).digest('hex')}
function assertRegular(p){if(!fs.lstatSync(p).isFile())throw Error('unsafe validated input')}
function assertDir(p){if(!fs.lstatSync(p).isDirectory())throw Error('unsafe validation folder')}
function isolatedEnv(data){
 const env={RANKING_OFFLINE_TEST:'1',RANKING_DATA_DIR:data};
 for(const k of ['PATH','SystemRoot','WINDIR','ComSpec','TEMP','TMP','HOME','USERPROFILE','LOCALAPPDATA','APPDATA','HOMEDRIVE','HOMEPATH','PATHEXT','ProgramFiles','ProgramFiles(x86)'])if(process.env[k])env[k]=process.env[k];
 return env;
}
function run(args,{cwd,env,timeout}){
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,args,{cwd,env,windowsHide:true,stdio:'ignore'});
  let timedOut=false,settled=false;
  const finish=e=>{if(settled)return;settled=true;clearTimeout(timer);e?reject(e):resolve()};
  const timer=setTimeout(()=>{timedOut=true;child.kill()},timeout);
  child.once('error',()=>finish(Error('isolated candidate test could not start')));
  child.once('exit',(code)=>finish(timedOut?Error('isolated candidate test timed out'):code===0?null:Error('isolated candidate test failed')));
 });
}
function createPublicAsyncAdapter(legacy,publicPath,coreKey){
 if(process.env.RANKING_OFFLINE_TEST!=='1')throw Error('offline candidate gate');
 assertRegular(publicPath);if(hash(fs.readFileSync(publicPath))!==SHA)throw Error('public legacy helper not pinned');
 const key=crypto.createPublicKey(coreKey);
 async function testFilesAsync(dir){
  assertDir(dir);const data=fs.mkdtempSync(path.join(os.tmpdir(),'ranking-async-validation-'));
  try{
   const env=isolatedEnv(data);
   for(const n of legacy.FILES){const f=path.join(dir,n);assertRegular(f);if(n.endsWith('.cjs'))await run(['--check',f],{cwd:dir,env,timeout:10000})}
   for(const n of legacy.TESTS)await run([path.join(dir,n)],{cwd:dir,env,timeout:20000});
  }finally{fs.rmSync(data,{recursive:true,force:true,maxRetries:5,retryDelay:100})}
 }
 async function prepare(root,current,fetcher,validate,explicit){
  if(arguments.length!==5||process.env.RANKING_OFFLINE_TEST!=='1'||typeof validate!=='function'||typeof fetcher!=='function')throw Error('explicit signed async scope required');
  const {authorization,...release}=explicit||{},m=authorization?.manifest;
  if(!authorization||!inspect(m,'core',key,{floor:authorization.floor,version:current})||m.to!==release.version||m.sha256!==release.sha256||release.bundle!=='v'+m.to+'.json'||release.channel!=='stable'||release.schema!==1||!legacy.newer(m.to,current))throw Error('signed core authorization rejected');
  assertRegular(publicPath);if(hash(fs.readFileSync(publicPath))!==SHA)throw Error('public helper changed');
  const parent=path.join(root,'.updates');assertDir(parent);
  const dest=legacy.codeDir(root,m.to);try{fs.lstatSync(dest);throw Error('candidate path already exists')}catch(e){if(e.code!=='ENOENT')throw e}
  // Exactly one fixed-origin package fetch; the signed manifest is already known.
  const raw=await legacy.download(release.bundle,2097152,fetcher),files=legacy.unpack(raw,release);
  const tmp=fs.mkdtempSync(path.join(parent,'async-candidate-'));assertDir(tmp);
  try{
   for(const n of legacy.FILES)fs.writeFileSync(path.join(tmp,n),files[n],{flag:'wx'});
   await validate(tmp);
   for(const n of legacy.FILES){const f=path.join(tmp,n);assertRegular(f);if(!fs.readFileSync(f).equals(Buffer.from(files[n])))throw Error('candidate changed during validation')}
   if(fs.readdirSync(tmp).sort().join('\n')!==legacy.FILES.slice().sort().join('\n'))throw Error('unexpected validation artifact');
   try{fs.lstatSync(dest);throw Error('candidate path appeared during validation')}catch(e){if(e.code!=='ENOENT')throw e}
   fs.renameSync(tmp,dest);return m.to;
  }finally{if(fs.existsSync(tmp))fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:100})}
 }
 return {...legacy,testFilesAsync,prepare};
}
module.exports=createPublicAsyncAdapter;
