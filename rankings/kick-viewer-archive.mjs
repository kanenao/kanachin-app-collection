// Each accepted observation cohort is persisted independently of the 30-minute rolling estimator.
import {estimateKick287} from './kick-estimates-shared.mjs';
import {recentRaidEvidence290} from './kick-observations.mjs';
const PREFIX='kick-viewer-ranks-297:',MIGRATED='kick-viewer-ranks-297-migrated';
const slug=x=>typeof x==='string'&&/^[a-z0-9_-]{1,40}$/.test(x);
const ts=x=>Number.isSafeInteger(x)&&x>=1000000000000&&x<10000000000000;
const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000;
const numeric=x=>Number.isSafeInteger(x)&&x>0&&x<1e15;
const pad=x=>String(x).padStart(13,'0');
const validId=x=>typeof x==='string'&&/^(?:u[1-9]\d{0,14}|s[a-z0-9_-]{1,40})$/.test(x);
export const validViewerArchiveCursor297=x=>typeof x==='string'&&/^kick-viewer-ranks-297:\d{13}:(?:raw|rank)$/.test(x);
function identity(t){return {id:t.id,creator:numeric(t.broadcaster)?'u'+t.broadcaster:'s'+t.id,start:t.start,name:String(t.name||t.id).slice(0,100)};}
function rowsAt(state,now,evidence){
 const rows=[];
 for(const t of (state?.tracks||[]).slice(0,50)){
  const p=t.points?.at(-1);
  if(!slug(t.id)||!ts(t.start)||!Array.isArray(p)||!ts(p[0])||p[0]<t.start||p[0]>now||now-p[0]>90000||!count(p[1]))continue;
  const h=t.points.filter(q=>Array.isArray(q)&&ts(q[0])&&q[0]>=t.start&&q[0]<=now&&count(q[1])).map(([at,value])=>({at,value}));
  const est=estimateKick287(p[1],h,evidence.filter(e=>e.id===t.id&&e.start===t.start),now,t.engagement||[]);
  rows.push({...identity(t),at:p[0],raw:p[1],real:est.real,power:est.power,quality:est.quality,anomaly:est.anomaly,surge:est.surge,model:est.model});
 }
 for(const k of ['raw','real','power']){
  const sorted=rows.filter(r=>count(r[k])).sort((a,b)=>b[k]-a[k]||a.id.localeCompare(b.id));
  let rank=0,prior=null;for(let i=0;i<sorted.length;i++){const r=sorted[i];if(i===0||r[k]!==prior)rank=i+1;r[k+'Rank']=rank;prior=r[k];}
 }
 return rows.sort((a,b)=>a.rawRank-b.rawRank||a.id.localeCompare(b.id));
}
export async function migrateViewerArchive297(storage,state,now=Date.now()){
 if(await storage.get(MIGRATED))return;
 // The old rolling buffer contains real historical measurements, NOT historical ranking cohorts.
 // Preserve those raw samples without inventing ranks or retroactive estimates.
 const buckets=new Map();
 for(const t of (state?.tracks||[]).slice(0,50)){if(!slug(t.id)||!ts(t.start))continue;
  for(const p of t.points||[]){if(!Array.isArray(p)||!ts(p[0])||p[0]<t.start||p[0]>now||!count(p[1]))continue;
   if(!buckets.has(p[0]))buckets.set(p[0],new Map());buckets.get(p[0]).set(t.id,{...identity(t),at:p[0],raw:p[1],real:null,power:null,rawRank:null,realRank:null,powerRank:null,quality:'過去の公式観測・順位未保存'});
  }
 }
 const entries=[...buckets].map(([at,rows])=>[PREFIX+pad(at)+':raw',{recordedAt:at,kind:'raw',rows:[...rows.values()]}]);
 for(let i=0;i<entries.length;i+=64){const batch=entries.slice(i,i+64),old=await storage.get(batch.map(([k])=>k)),write={};for(const [k,v] of batch)if(!old.has(k))write[k]=v;if(Object.keys(write).length)await storage.put(write);}
 await storage.put({[MIGRATED]:true});
}
export async function saveViewerArchive297(storage,state,now=Date.now()){
 if(!ts(now))return 0;
 const rows=rowsAt(state,now,await recentRaidEvidence290(storage,state,now));if(!rows.length)return 0;
 const key=PREFIX+pad(now)+':rank';if(await storage.get(key))return 0;
 await storage.put({[key]:{recordedAt:now,kind:'rank',model:'persistence-531',rows}});return rows.length;
}
export function validViewerQuery297({creator=null,start=null,through=null,before=null}={}){
 if(before!==null&&!validViewerArchiveCursor297(before))return false;
 if(creator===null)return start===null&&through===null;
 return validId(creator)&&ts(start)&&ts(through)&&start<=through;
}
export async function readViewerArchive297(storage,query={},now=Date.now()){
 const {creator=null,start=null,through=null,before=null}=query;
 if(!validViewerQuery297({creator,start,through,before}))return {status:'error',rows:[],nextCursor:null};
 const limit=creator?60:10,opts={prefix:PREFIX,reverse:true,limit:limit+1};
 if(creator){opts.start=PREFIX+pad(start);const bound=PREFIX+pad(Math.min(through,now))+':z';opts.end=before&&before<bound?before:bound;
  if(opts.end<=opts.start)return {status:'ok',rows:[],nextCursor:null,retention:'no-expiry',checkedAt:now};
 }else if(before)opts.end=before;
 const data=[...await storage.list(opts)],page=data.slice(0,limit),cursor=data.length>limit?page.at(-1)[0]:null;
 if(creator){const rows=[];for(const [key,doc] of page){for(const r of doc.rows||[]){if(r.start===start&&(r.creator===creator||creator[0]==='s'&&r.id===creator.slice(1)))rows.push({...r,recordedAt:doc.recordedAt,kind:doc.kind,key});}}
  return {status:'ok',rows,nextCursor:cursor,scanned:page.length,retention:'no-expiry',checkedAt:now};
 }
 return {status:'ok',rows:page.map(([key,doc])=>({...doc,key})),nextCursor:cursor,retention:'no-expiry',checkedAt:now};
}
