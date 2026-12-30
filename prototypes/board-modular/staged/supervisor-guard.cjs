'use strict';
// Companion API proof for a future supervisor replacement. Not installed or imported.
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
function tryLease(data){
 const dir=path.join(data,'board-modular'),file=path.join(dir,'writer.sqlite');let db;
 try{
  fs.mkdirSync(dir,{recursive:true,mode:0o700});if(!fs.lstatSync(dir).isDirectory())throw Error('unsafe directory');
  try{if(!fs.lstatSync(file).isFile())throw Error('unsafe file')}catch(e){if(e.code!=='ENOENT')throw e}
  db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');return db;
 }catch{try{db?.close()}catch{}return null}
}
// Only the *upgraded supervisor* calls this after the preceding core has exited.
// Keep the lease for the ENTIRE old monolith lifetime: its board does not know
// about writer.sqlite, so releasing early would let a late orphan contend.
function launchLegacyGuarded({data,env,spawn}){
 if(typeof spawn!=='function')throw Error('spawn required');
 const enabled=env.RANKING_BOARD_ENABLED==='1',lease=enabled?tryLease(data):null;
 const childEnv={...env,RANKING_BOARD_ENABLED:enabled&&lease?'1':'0'};
 let child;try{child=spawn(childEnv)}catch(e){lease?.close();throw e}
 if(!child||typeof child.once!=='function'){lease?.close();throw Error('invalid child')}
 let released=false;const release=()=>{if(!released){released=true;lease?.close()}};
 child.once('exit',release);
 // A true spawn failure may lack an exit event; release only if no process PID.
 child.once('error',()=>{if(!child.pid)release()});
 if(child.exitCode!==null||child.signalCode!==null)release();
 return {child,boardEnabled:childEnv.RANKING_BOARD_ENABLED==='1',reason:enabled&&!lease?'board-writer-not-proven-free':null};
}
module.exports={launchLegacyGuarded};
