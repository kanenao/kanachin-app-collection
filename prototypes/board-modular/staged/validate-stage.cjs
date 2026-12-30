'use strict';
// Invoke the original updater's exact testFiles; retain inner failure evidence.
// The installed updater, bundle, commands, environment, timeout, and exit
// semantics are unchanged. Only suppressed stdout/stderr are captured here.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const root=path.resolve(process.argv[2]),raw=fs.readFileSync(process.argv[3]),dir=path.join(root,'.updates','v1.4.3');
const original=cp.spawnSync;
function tail(file,env){
 const fd=fs.openSync(file,'r');try{
  const size=fs.fstatSync(fd).size,buf=Buffer.alloc(Math.min(size,16384));fs.readSync(fd,buf,0,buf.length,size-buf.length);
  let s=buf.toString('utf8');for(const [k,v] of Object.entries(env||{}))if(/SECRET|TOKEN|PASSWORD|PRIVATE_KEY/i.test(k)&&typeof v==='string'&&v.length>=8)s=s.split(v).join('[REDACTED]');return s;
 }finally{fs.closeSync(fd)}
}
cp.spawnSync=function(exe,args,options){
 const target=Array.isArray(args)?args.find(x=>typeof x==='string'&&path.isAbsolute(x)&&path.dirname(x)===dir):null;
 if(exe!==process.execPath||!target||options?.stdio!=='ignore')return original(exe,args,options);
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'ranking-validation-diagnostic-')),out=path.join(scratch,'stdout'),err=path.join(scratch,'stderr');
 let a,b,result;
 try{
  a=fs.openSync(out,'wx',0o600);b=fs.openSync(err,'wx',0o600);
  result=original(exe,args,{...options,stdio:['ignore',a,b]});
  fs.closeSync(a);a=null;fs.closeSync(b);b=null;
  if(result.status!==0){
   console.error('ORIGINAL UPDATER CHILD FAILURE',path.basename(target),'status',result.status,'signal',result.signal||'none','error',result.error?.code||'none');
   const stdout=tail(out,options.env||process.env),stderr=tail(err,options.env||process.env);
   if(stdout)console.error('fixture stdout tail:\n'+stdout);if(stderr)console.error('fixture stderr tail:\n'+stderr);
  }
  return result;
 }finally{try{if(a!=null)fs.closeSync(a)}catch{}try{if(b!=null)fs.closeSync(b)}catch{}try{fs.rmSync(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:100})}catch(e){console.error('diagnostic scratch cleanup',e.code)}}
};
let u;try{u=require(path.join(root,'updater.cjs'))}finally{cp.spawnSync=original}
const m={schema:1,channel:'stable',version:'1.4.3',bundle:'v1.4.3.json',sha256:u.sha(raw)};
const files=u.unpack(raw,m);fs.mkdirSync(dir,{recursive:true});for(const [f,s] of Object.entries(files))fs.writeFileSync(path.join(dir,f),s,{flag:'wx'});u.testFiles(dir);console.log('Original updater exact derived offline suite PASS');
