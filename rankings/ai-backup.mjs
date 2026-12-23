// The legacy feed and its detail lookups stay at ten. Retain the rest of the
// same public list for the new ranking, without per-channel requests.
const limits = {nico:100,kick:50};
const valid = (p,id) => typeof id==='string' && (p==='nico'?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(id);
const key = p => 'ai-roster-v1:'+p;
const fields = 'id title name startedAt userId channelId providerKind profileUrl kickOfficialId kickVerified viewers visitors comments advertising gift'.split(' ');

export function extraPrograms(data,p){
 if(!Array.isArray(data.entries))return [];
 const entries=[];
 for(const row of data.entries.slice(10,limits[p])){
  if(!valid(p,row?.id)||row.live===false||row.stale||row.held)continue;
  const item={};
  for(const k of fields){
   const v=row[k];
   if(typeof v==='string')item[k]=v.slice(0,250);
   else if(Number.isSafeInteger(v)&&v>=0||typeof v==='boolean')item[k]=v;
  }
  if(typeof row.thumbnail==='string'&&row.thumbnail.startsWith('https://')&&row.thumbnail.length<=600)item.thumbnail=row.thumbnail;
  entries.push(item);
 }
 return entries;
}

export async function savePrograms(storage,p,frame){
 const rows=frame.extraPrograms;
 delete frame.extraPrograms;
 if(!rows?.length||frame.stale||frame.entries.length!==10)return;
 const entry={at:frame.fetchedAt,ids:frame.entries.map(x=>x.id),rows};
 await storage.put(key(p),entry);
}

export async function restorePrograms(storage,p,frame){
 if(!frame||frame.stale||frame.entries.length!==10)return;
 const entry=await storage.get(key(p));
 // Never join two different observations or two different top tens.
 if(!entry||frame.fetchedAt!==entry.at||!frame.entries.every((r,i)=>r.id===entry.ids[i]))return;
 const seen=new Set(frame.entries.map(x=>x.id));
 for(const r of entry.rows){
  if(frame.entries.length>=limits[p])break;
  if(!valid(p,r.id)||seen.has(r.id))continue;
  frame.entries.push(r);
  seen.add(r.id);
 }
}
