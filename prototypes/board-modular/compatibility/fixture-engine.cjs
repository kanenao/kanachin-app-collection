'use strict';
// Public synthetic ABI double. Never load installed reviewed input as code.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
module.exports=function fixtureEngine(legacy,publicPath){
 if(process.env.RANKING_OFFLINE_TEST!=='1')throw Error('offline fixture only');
 async function testFilesAsync(dir){await new Promise((resolve,reject)=>{const p=spawn(process.execPath,['-e','require(process.argv[1]).testFiles(process.argv[2])',publicPath,dir],{stdio:'ignore',windowsHide:true});const timer=setTimeout(()=>p.kill(),180000);p.once('error',e=>{clearTimeout(timer);reject(e)});p.once('exit',code=>{clearTimeout(timer);code===0?resolve():reject(Error('synthetic async validation failed'))})})}
 return {...legacy,testFilesAsync,async prepare(root,current,fetcher,validate,release){
  if(arguments.length!==5||!legacy.newer(release.version,current))throw Error('explicit synthetic async ABI required');
  const raw=await legacy.download(release.bundle,2097152,fetcher),files=legacy.unpack(raw,release),parent=path.join(root,'.updates'),tmp=fs.mkdtempSync(path.join(parent,'synthetic-stage-'));
  try{for(const n of legacy.FILES)fs.writeFileSync(path.join(tmp,n),files[n],{flag:'wx'});await validate(tmp);const dest=legacy.codeDir(root,release.version);if(fs.existsSync(dest))throw Error('unknown stage path');fs.renameSync(tmp,dest);return release.version}finally{fs.rmSync(tmp,{recursive:true,force:true})}
 }};
};
