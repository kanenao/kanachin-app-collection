'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const src=process.argv[2],out=process.argv[3];if(!src||!out)throw Error('input bundle and output directory required');
const bundle=JSON.parse(fs.readFileSync(src,'utf8'));assert.equal(bundle.version,'0.5.216');bundle.version='0.5.220';
for(const k of Object.keys(bundle.files))bundle.files[k]=bundle.files[k].replaceAll('0.5.216','0.5.220');
let s=bundle.files['live-stats.cjs'];
const from="const page=officialGiftParse176(JSON.parse(Buffer.concat(chunks).toString('utf8')),now);";
const to="const raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));const page=officialGiftParse176(raw,now);try{if(process.env.RANKING_OFFLINE_TEST!=='1')module.exports.listenerGifts375().nico(id,raw,now*1000);}catch{}";
assert.equal(s.split(from).length,2);s=s.replace(from,to);
const listenerModule=fs.readFileSync(path.join(__dirname,'listener-gifts-379.cjs'),'utf8');
s+='\n'+`
const listenerGiftModule375={exports:{}};
new Function('require','module','exports',${JSON.stringify(listenerModule)})(require,listenerGiftModule375,listenerGiftModule375.exports);
let listenerGiftInstance375=null;
module.exports.listenerGifts375=function(){return listenerGiftInstance375??=listenerGiftModule375.exports.createListenerGiftStore375(process.env.RANKING_DATA_DIR||require('node:path').join(__rankingBase,'data'));};
const baseListenerGiftSource375=module.exports.activeGiftSource193;
module.exports.activeGiftSource193=function(source){
 source=baseListenerGiftSource375(source);
 const patch=(a,b)=>{if(source.split(a).length!==2)throw Error('listener gift anchor '+a.slice(0,50));source=source.replace(a,()=>b);};
 patch("if(inserted){received++;lastReceived=now;","if(inserted){if(type!==chat&&process.env.RANKING_OFFLINE_TEST!=='1')try{require('./live-stats.cjs').listenerGifts375().kick(type,p,message,at,amount,now);}catch{}received++;lastReceived=now;");
 patch("function homeArchiveTick308(){try{const a=getHomeArchive308()", "function homeArchiveTick308(){try{if(snapshot?.niconicoStale===false)require('./live-stats.cjs').listenerGifts375().notePrograms(snapshot.niconico);}catch{}try{const a=getHomeArchive308()");
 patch("if(p.startsWith('/api/home-archive/'))","if(p==='/api/home-archive/listener-gifts'){if(req.method!=='GET')return send(req,res,{status:'error',rows:[]},405);try{const q=require('./live-stats.cjs').listenerGifts375().read(u.searchParams.get('platform'),Number(u.searchParams.get('days')||'30'),u.searchParams.get('sort'),undefined,Number(u.searchParams.get('page')||'1'));return send(req,res,q,q.status==='error'?400:200);}catch{return send(req,res,{status:'unavailable',rows:[]},503);}}if(p==='/api/home-archive/listener-gifts-detail'){if(req.method!=='GET')return send(req,res,{status:'error',rows:[]},405);try{return send(req,res,require('./live-stats.cjs').listenerGifts375().detail(u.searchParams.get('token'),Number(u.searchParams.get('page')||'1')));}catch{return send(req,res,{status:'unavailable',rows:[]},503);}}if(p.startsWith('/api/home-archive/'))");
 return source;
};
`;
bundle.files['live-stats.cjs']=s;
let bytes=0;for(const [k,v] of Object.entries(bundle.files)){const size=Buffer.byteLength(v);assert.ok(size<=512*1024,k+' '+size);bytes+=size;}assert.ok(bytes<=2*1024*1024);
fs.mkdirSync(out,{recursive:true});const file='v'+bundle.version+'.json',raw=Buffer.from(JSON.stringify(bundle));fs.writeFileSync(path.join(out,file),raw);
const manifest={schema:1,channel:'stable',version:bundle.version,bundle:file,sha256:crypto.createHash('sha256').update(raw).digest('hex')};fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log(manifest,bytes);
