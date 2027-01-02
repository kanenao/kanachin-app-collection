'use strict';
const fs=require('node:fs'),path=require('node:path');
// Parent IPC alone is not enough: also require active pointer exact version,
// own bound listener announcement, specific leased PID, and connected parent.
function makeCommittedGate920({proc=process,version,readActive,checkPath=()=>false,onDrain=()=>{}}){
 const token=proc.env.RANKING_CAPABILITY_LEASE920,eligible=proc.env.RANKING_OFFLINE_TEST!=='1'&&proc.env.RANKING_CAPABILITY_VERSION920===version&&/^[a-f0-9]{64}$/.test(token||'')&&typeof proc.send==='function';
 let announced=false,granted=false,revoked=false;
 const proof=()=>{try{return eligible&&proc.connected===true&&checkPath()===true&&readActive()===version}catch{return false}};
 function revoke(){if(revoked)return;revoked=true;granted=false;try{onDrain()}catch{}}
 function match(m){return m&&m.pid===proc.pid&&m.version===version&&m.token===token;}
 proc.on('message',m=>{if(m==='ranking-shutdown'){revoke();return;}if(!match(m))return;if(m.kind==='ranking-capability-revoke-920'){revoke();return;}if(m.kind==='ranking-capability-commit-920'&&announced&&!revoked&&proof())granted=true;});
 proc.on('disconnect',revoke);proc.once('SIGTERM',revoke);proc.once('SIGINT',revoke);
 return {announceBoundListener(){if(!eligible||announced||revoked||!proc.connected)return false;announced=true;try{proc.send({kind:'ranking-capability-ready-920',version,token,pid:proc.pid},err=>{if(err)revoke()});return true;}catch{revoke();return false;}},committedWriter(){if(!granted||revoked)return false;if(!proof()){revoke();return false;}return true;},revoke};
}
function makeLiveCapabilityGate920({version,codeDir,onDrain}){
 const root=path.resolve(codeDir,'../..'),expected=path.join(root,'.updates','v'+version),state=path.join(root,'.updates','active.json');
 return makeCommittedGate920({version,onDrain,readActive:()=>{const d=JSON.parse(fs.readFileSync(state,'utf8'));return Object.keys(d).length===1&&typeof d.version==='string'?d.version:null},checkPath:()=>path.resolve(codeDir)===expected&&fs.realpathSync(codeDir)===fs.realpathSync(expected)&&fs.lstatSync(expected).isDirectory()&&!fs.lstatSync(expected).isSymbolicLink()&&fs.lstatSync(state).isFile()&&!fs.lstatSync(state).isSymbolicLink()});
}
module.exports={makeCommittedGate920,makeLiveCapabilityGate920};
