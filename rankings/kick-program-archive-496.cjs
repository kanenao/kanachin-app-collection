'use strict';
// Read-only listing of ranking-observed Kick program records from the existing home SQLite archive.
function createKickArchive496(dir,clock=Date.now){
 const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),cache=new Map(),prefix='creator-record-292:kick:',file=path.join(dir,'ranking-public-archive-v1.sqlite');
 const slug=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/.test(v),creator=v=>typeof v==='string'&&/^(?:u[1-9][0-9]{0,14}|s[a-z0-9_-]{1,40})$/.test(v);
 const str=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
 function list(p){
  const page=Number(p.get('page')||0),q=(p.get('q')||'').trim();if(!Number.isSafeInteger(page)||page<0||page>2000||q.length>80||/[\u0000-\u001f\u007f]/.test(q))return null;
  const now=clock(),key=JSON.stringify([page,q]),old=cache.get(key);if(old&&now>=old.checkedAt&&now-old.checkedAt<30000)return old;
  if(!fs.existsSync(file))throw Error('archive not available');
  const db=new DatabaseSync(file,{readOnly:true});try{db.exec('PRAGMA busy_timeout=500');const where="k>=? AND k<? AND json_extract(v,'$.platform')='kick' AND json_type(v,'$.startedAt')='integer'"+(q?" AND instr(lower(coalesce(json_extract(v,'$.name'),'')||' '||coalesce(json_extract(v,'$.slug'),'')||' '||coalesce(json_extract(v,'$.title'),'')),lower(?))>0":'');const args=[prefix,prefix+'\uffff',...(q?[q]:[])],total=db.prepare('SELECT COUNT(*) AS n FROM archive_records WHERE '+where).get(...args).n,raw=db.prepare("SELECT v FROM archive_records WHERE "+where+" ORDER BY json_extract(v,'$.startedAt') DESC,k ASC LIMIT ? OFFSET ?").all(...args,60,page*60);
   const records=[];for(const {v} of raw){let r;try{r=JSON.parse(v);}catch{continue;}if(r.platform!=='kick'||!slug(r.slug)||r.program!==r.slug||!creator(r.creator)||!Number.isSafeInteger(r.startedAt)||r.startedAt<=0||r.startedAt>now+30000||!Number.isSafeInteger(r.lastSeen)||r.lastSeen<r.startedAt||r.lastSeen>now+30000)continue;records.push({id:r.slug,creator:r.creator,provider:str(r.name,100)||r.slug,title:str(r.title,300)||'番組名未取得',start:r.startedAt,lastSeen:r.lastSeen});}
   const result={status:'ok',storage:'home',scope:'observed-kick-programs',total,records,more:(page+1)*60<total,checkedAt:now};cache.set(key,result);while(cache.size>16)cache.delete(cache.keys().next().value);return result;
  }finally{db.close();}
 }
 return {list};
}
module.exports={createKickArchive496};
