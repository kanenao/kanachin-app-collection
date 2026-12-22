// Bounded first-party viewer observations. No raid sender or bot inference.
const H=3600000,TTL=30*60000,MAX=50;
const validId=s=>typeof s==='string'&&/^[a-z0-9_-]{1,40}$/.test(s);
const count=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000000;
const time=v=>Number.isSafeInteger(v)&&v>0;
export function kickObservationInput(frame,now=Date.now()){
 if(frame?.home!==true||frame.status!=='ok'||frame.stale!==false||!Array.isArray(frame.entries))return [];
 const out=[],seen=new Set();
 for(const r of frame.entries.slice(0,MAX)){
  const at=r.viewerObservedAt287,start=Date.parse(r.startedAt);
  if(!validId(r.id)||seen.has(r.id)||r.held||r.stale||r.live===false||!time(at)||at>now||now-at>90000||!time(start)||start>at||!count(r.viewers))continue;
  seen.add(r.id);out.push({id:r.id,start,at,value:r.viewers,name:String(r.name||r.id).slice(0,100)});
 }return out;
}
function validSample(r,now){return validId(r?.id)&&time(r.start)&&time(r.at)&&r.start<=r.at&&r.at<=now&&now-r.at<=90000&&count(r.value);}
export function isSurge287(a,b){const d=b.value-a.value,dt=b.at-a.at;return dt>=5000&&dt<=240000&&((d>=20&&d>=Math.max(1,a.value)*.5)||(d>=100&&d>=Math.max(1,a.value)*.2));}
export function nextKickObservations(old,input,now=Date.now()){
 const prev=old?.schema===1?old:{schema:1,tracks:[],events:[],lastWrite:0};
 if(now-(prev.lastWrite||0)<15000||!Array.isArray(input)||!input.length)return {state:prev,changed:false};
 const tracks=new Map((prev.tracks||[]).filter(r=>validId(r.id)).map(r=>[r.id,r])),events=new Map((prev.events||[]).filter(e=>now-e.at<=3*H&&e.at<=now).map(e=>[e.id+'|'+e.start+'|'+e.at,e]));
 // Preserve recently inactive programs for the current event log, but only current rows in tracks.
 const rows=[],seen=new Set();let changed=false;
 for(const r of input.slice(0,MAX)){if(!validSample(r,now)||seen.has(r.id))continue;seen.add(r.id);
  const p=tracks.get(r.id),points=p?.start===r.start?p.points.filter(x=>x[0]>=now-TTL&&x[0]<=now):[];
  const last=points.at(-1);if(!last||r.at>last[0]){
   if(last&&isSurge287({at:last[0],value:last[1]},r)){const e={id:r.id,start:r.start,name:String(r.name||r.id).slice(0,100),at:r.at,before:last[1],after:r.value,delta:r.value-last[1]};events.set(e.id+'|'+e.start+'|'+e.at,e);}
   points.push([r.at,r.value]);changed=true;
  }
  rows.push({id:r.id,start:r.start,points:points.slice(-61)});
 }
 if(!changed)return {state:prev,changed:false};
 const state={schema:1,lastWrite:now,tracks:rows,events:[...events.values()].sort((a,b)=>b.at-a.at).slice(0,100)};
 // A single bounded persisted record; avoid per-channel writes and extra upstream traffic.
 if(JSON.stringify(state).length>115000)for(const r of state.tracks)r.points=r.points.slice(-30);
 return {state,changed:true};
}
export function publicKickObservations(state,now=Date.now()){
 const ok=state?.schema===1&&time(state.lastWrite)&&state.lastWrite<=now&&now-state.lastWrite<=3*H;
 return {status:ok?'ok':'waiting',checkedAt:now,observedAt:ok?state.lastWrite:null,tracks:ok?state.tracks.map(r=>({...r,points:r.points.filter(p=>p[0]>=now-TTL&&p[0]<=now)})).filter(r=>r.points.length):[],events:ok?state.events.filter(e=>e.at>=now-3*H&&e.at<=now):[]};
}
