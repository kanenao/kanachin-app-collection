'use strict';
const {launchLegacyGuarded}=require('./supervisor-guard.cjs'),{DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'guard-proof-'));fs.mkdirSync(path.join(dir,'board-modular'));const file=path.join(dir,'board-modular','writer.sqlite');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const start=env=>spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{env,stdio:'ignore'});
async function finish(c){const done=new Promise(r=>c.once('exit',r));c.kill();await done}
(async()=>{
 let writer=new DatabaseSync(file);writer.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');
 const disabled=launchLegacyGuarded({data:dir,env:{RANKING_BOARD_ENABLED:'1'},spawn:env=>{assert.equal(env.RANKING_BOARD_ENABLED,'0');return start(env)}});assert.equal(disabled.boardEnabled,false);assert.equal(disabled.reason,'board-writer-not-proven-free');await finish(disabled.child);writer.close();
 const enabled=launchLegacyGuarded({data:dir,env:{RANKING_BOARD_ENABLED:'1'},spawn:env=>{assert.equal(env.RANKING_BOARD_ENABLED,'1');return start(env)}});assert.equal(enabled.boardEnabled,true);
 writer=new DatabaseSync(file);assert.throws(()=>writer.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE'));writer.close();await finish(enabled.child);await sleep(30);
 writer=new DatabaseSync(file);writer.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');writer.close();
 console.log('Legacy rollback guard: board disabled while writer ownership uncertain, lease held for full legacy child lifetime, released after exit.');
})().finally(()=>fs.rmSync(dir,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1});
