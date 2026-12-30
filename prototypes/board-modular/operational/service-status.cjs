'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const MAX=4096,VALID=['waiting','current','not-new','pending','rejected','unavailable','disabled','running','ready','starting','updating','draining','drained','offline','quarantined','idle','staged','stopping','stopped','trial','unknown'];
const label=v=>VALID.includes(v)?v:'unknown';
const number=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const version=v=>typeof v==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v)?v:null;
function compact(raw,now=Date.now()){
 const stamp=number(raw?.checkedAt),fresh=stamp!==null&&stamp<=now+30000&&now-stamp<=120000;
 if(raw?.schema!==1||!fresh)return {schema:1,state:'unknown',checkedAt:stamp,core:{state:'unknown',activeVersion:null,pendingSequence:null},board:{state:'unknown',activeSequence:null,pendingSequence:null}};
 return {schema:1,state:'ready',checkedAt:stamp,
  core:{state:label(raw.core?.state),activeVersion:version(raw.core?.activeVersion),activationFloor:number(raw.core?.activationFloor),seenSequence:number(raw.core?.seenSequence),pendingSequence:number(raw.core?.pendingSequence),feedState:label(raw.core?.feedState),lastFeedCheck:number(raw.core?.lastFeedCheck),nextFeedCheck:number(raw.core?.nextFeedCheck),retainedPackages:number(raw.core?.retainedPackages)},
  board:{state:label(raw.board?.state),activeSequence:number(raw.board?.activeSequence),activationFloor:number(raw.board?.activationFloor),seenSequence:number(raw.board?.seenSequence),pendingSequence:number(raw.board?.pendingSequence),rejectedSequence:number(raw.board?.rejectedSequence),feedState:label(raw.board?.feedState),lastFeedCheck:number(raw.board?.lastFeedCheck),nextFeedCheck:number(raw.board?.nextFeedCheck),retainedPackages:number(raw.board?.retainedPackages),externalOpen:typeof raw.board?.externalOpen==='boolean'?raw.board.externalOpen:null}
 };
}
function write(data,raw){
 if(!path.isAbsolute(data)||!fs.lstatSync(data).isDirectory())throw Error('unsafe status root');
 const file=path.join(data,'update-service-status.json'),tmp=path.join(data,'.service-status-'+crypto.randomBytes(8).toString('hex'));
 try{if(!fs.lstatSync(file).isFile())throw Error('unsafe status file')}catch(e){if(e.code!=='ENOENT')throw e}
 const bytes=Buffer.from(JSON.stringify(compact(raw)));if(bytes.length>MAX)throw Error('status bound');
 let fd;try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=null;fs.renameSync(tmp,file)}finally{if(fd!==null&&fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp)}catch{}}
}
function read(data){
 try{if(!path.isAbsolute(data)||!fs.lstatSync(data).isDirectory())throw Error('unsafe status root');const file=path.join(data,'update-service-status.json'),st=fs.lstatSync(file);if(!st.isFile()||st.size>MAX)throw Error('status unavailable');return compact(JSON.parse(fs.readFileSync(file,'utf8')))}
 catch{return compact(null)}
}
function respond(req,res,data){
 const u=new URL(req.url,'http://localhost');if(u.pathname!=='/api/update-service-status')return false;
 const ok=req.method==='GET'&&!u.search;res.writeHead(ok?200:405,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(ok?read(data):{error:'method not allowed'}));return true;
}
module.exports={compact,write,read,respond};
