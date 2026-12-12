'use strict';
// Local import of authorized nicodb.net per-program history. No network crawler.
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const MAX=20000,MAX_BYTES=16*1024*1024,GRACE=3600000;
const metric=v=>v===null?null:Number.isSafeInteger(v)&&v>=0?v:undefined;
const stamp=v=>Number.isSafeInteger(v)&&v>0;
function normalize(row,now=Date.now()){
 if(!row||!/^lv\d{5,15}$/.test(row.id||'')||!/^user:[1-9]\d{0,14}$/.test(row.owner||'')||!stamp(row.startedAt)||!stamp(row.endedAt)||row.startedAt>=row.endedAt||row.endedAt>now-GRACE||!stamp(row.observedAt)||row.observedAt<row.endedAt||row.observedAt>now)return null;
 const name=typeof row.name==='string'?row.name.trim():'';if(!name||name.length>100||/[\u0000-\u001f<>]/.test(name))return null;
 const gift=metric(row.gift),advertising=metric(row.advertising);if(gift===undefined||advertising===undefined||gift===null&&advertising===null)return null;
 const source='https://nicodb.net/streamer/'+row.owner.slice(5);
 if(row.source!==source)return null;
 return {id:row.id,owner:row.owner,name,startedAt:row.startedAt,endedAt:row.endedAt,observedAt:row.observedAt,gift,advertising,source};
}
function openSupplement(dir){
 fs.mkdirSync(dir,{recursive:true});const db=new DatabaseSync(path.join(dir,'nico-history-supplement-v1.sqlite'));
 db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS history(id TEXT PRIMARY KEY,owner TEXT NOT NULL,name TEXT NOT NULL,started_at INTEGER NOT NULL,ended_at INTEGER NOT NULL,observed_at INTEGER NOT NULL,gift INTEGER,advertising INTEGER,source TEXT NOT NULL); CREATE INDEX IF NOT EXISTS history_owner ON history(owner);');return db;
}
function importHistory(db,input,{now=Date.now(),authorized=false}={}){
 if(!authorized)throw Error('authorized source import required');
 if(input?.schema!==1||input.source!=='nicodb.net'||!Array.isArray(input.rows)||input.rows.length>MAX)throw Error('invalid history import');
 const rows=new Map(),conflicts=new Set();let rejected=0;
 for(const v of input.rows){const r=normalize(v,now);if(!r){rejected++;continue;}const old=rows.get(r.id);if(old&&JSON.stringify(old)!==JSON.stringify(r))conflicts.add(r.id);else rows.set(r.id,r);}
 const find=db.prepare('SELECT * FROM history WHERE id=?'),put=db.prepare('INSERT INTO history VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,observed_at=excluded.observed_at,gift=COALESCE(excluded.gift,history.gift),advertising=COALESCE(excluded.advertising,history.advertising) WHERE owner=excluded.owner AND started_at=excluded.started_at AND ended_at=excluded.ended_at AND excluded.observed_at>observed_at');
 let accepted=0,unchanged=0;db.exec('BEGIN IMMEDIATE');try{for(const r of rows.values()){if(conflicts.has(r.id)){rejected++;continue;}const old=find.get(r.id);if(old&&(old.owner!==r.owner||old.started_at!==r.startedAt||old.ended_at!==r.endedAt)){rejected++;continue;}if(old&&old.observed_at>=r.observedAt){unchanged++;continue;}const res=put.run(r.id,r.owner,r.name,r.startedAt,r.endedAt,r.observedAt,r.gift,r.advertising,r.source);accepted+=Number(res.changes);}db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 return {accepted,unchanged,rejected,complete:false};
}
function readOfficial(db,kind){
 if(!db)return [];
 const table=kind==='gift'?'programs':'ad_program300';
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table))return [];
 const sql=kind==='gift'?"SELECT p.id,p.owner,p.points,p.first_at,p.last_at,COALESCE(o.name,p.owner) AS name FROM programs p LEFT JOIN gift_owner254 o ON p.owner=o.owner":"SELECT id,owner,points,first_at,last_at,name FROM ad_program300";
 const fallback="SELECT id,owner,points,first_at,last_at,owner AS name FROM programs";
 const hasNames=kind!=='gift'||db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='gift_owner254'").get();
 return db.prepare(hasNames?sql:fallback).all();
}
function combinedRankings(official,supplement,kind){
 if(!['gift','advertising'].includes(kind))throw Error('metric');
 const primary=readOfficial(official,kind),other=readOfficial(official,kind==='gift'?'advertising':'gift'),otherOwners=new Map(other.map(r=>[r.id,r.owner])),history=supplement.prepare('SELECT * FROM history ORDER BY id').all(),byId=new Map(),owners=new Map();
 // Preserve observed official zero, and never add third-party points to an existing official program.
 // A conflicting owner also blocks external data for that program ID.
 for(const r of primary){byId.set(r.id,r);if(!/^lv\d{5,15}$/.test(r.id)||! /^(user|ch):[1-9]\d{0,14}$/.test(r.owner||'')||metric(r.points)===undefined||r.points===null)continue;add(r.owner,r.name,r.points,'official',r.last_at,r.first_at);}
 for(const r of history){if(byId.has(r.id)||r[kind]===null||otherOwners.has(r.id)&&otherOwners.get(r.id)!==r.owner)continue;add(r.owner,r.name,r[kind],'nicodb',r.observed_at,r.started_at);}
 function add(owner,name,points,source,at,since){let x=owners.get(owner);if(!x){x={owner,name,points:0,officialPoints:0,supplementPoints:0,officialPrograms:0,supplementPrograms:0,since,checkedAt:at};owners.set(owner,x);}if(!Number.isSafeInteger(x.points+points))throw Error('points overflow');x.points+=points;x[source==='official'?'officialPoints':'supplementPoints']+=points;x[source==='official'?'officialPrograms':'supplementPrograms']++;x.since=Math.min(x.since,since);if(at>x.checkedAt){x.checkedAt=at;x.name=name;}}
 let rank=0,prev=null;return [...owners.values()].filter(r=>r.points>0).sort((a,b)=>b.points-a.points||a.owner.localeCompare(b.owner)).map((r,i)=>{if(r.points!==prev)rank=i+1;prev=r.points;return {...r,rank,programs:r.officialPrograms+r.supplementPrograms,complete:false};}).slice(0,100);
}
function main(args=process.argv.slice(2),env=process.env){
 const dir=env.RANKING_DATA_DIR;if(!dir)throw Error('RANKING_DATA_DIR required');const [cmd,file]=args;
 const db=openSupplement(dir);let official=null;try{
  if(cmd==='import'){if(env.NICODB_IMPORT_AUTHORIZED!=='1')throw Error('verify reuse permission first; set NICODB_IMPORT_AUTHORIZED=1');if(!file||fs.statSync(file).size>MAX_BYTES)throw Error('input size');const input=JSON.parse(fs.readFileSync(file,'utf8'));console.log(JSON.stringify(importHistory(db,input,{authorized:true})));return;}
  if(cmd==='report'){const p=path.join(dir,'nico-gift-lifetime-v1.sqlite');if(fs.existsSync(p))official=new DatabaseSync(p,{readOnly:true});console.log(JSON.stringify({schema:1,complete:false,source:'official-first-nicodb-supplement',gift:combinedRankings(official,db,'gift'),advertising:combinedRankings(official,db,'advertising')},null,2));return;}
  throw Error('Use import FILE | report');
 }finally{official?.close();db.close();}
}
if(require.main===module)try{main();}catch(e){console.error('history supplement:',e.message);process.exitCode=1;}
module.exports={normalize,openSupplement,importHistory,combinedRankings};
