// Retain each platform independently. Public browser only; no held rows
// may be consumed as live observations or renew the original observation time.
const platforms=['nico','kick'];
const ms=f=>Date.parse(f?.fetchedAt||'');
export function validContinuityFrame691(f,p,now){const at=ms(f),limit=p==='nico'?100:50;return f?.home===true&&f.status==='ok'&&Array.isArray(f.entries)&&f.entries.length>0&&f.entries.length<=limit&&Number.isFinite(at)&&at<=now+30000&&now-at<=900000;}
const fresh=(f,p,now)=>validContinuityFrame691(f,p,now)&&f.stale===false&&now-ms(f)<=180000;
const held=f=>({...f,stale:true,entries:f.entries.map(r=>({...r,held:true,stale:true,live:false}))});
export function mergeContinuity691(current,previous,now=Date.now()){
 const frames={},freshServices=[];for(const p of platforms){
  const next=current?.frames?.[p],old=previous?.frames?.[p],nextValid=validContinuityFrame691(next,p,now),oldValid=validContinuityFrame691(old,p,now);
  if(fresh(next,p,now)&&(!oldValid||ms(next)>=ms(old))){frames[p]=next;freshServices.push(p);continue;}
  const best=nextValid&&(!oldValid||ms(next)>ms(old))?next:oldValid?old:null;if(best)frames[p]=held(best);
 }
 const connected=current?.status==='ok'||current?.status==='partial';
 const status=freshServices.length===2?'ok':freshServices.length===1?'partial':Object.keys(frames).length?'stale':'unavailable';
 const info=connected?current.serverInfo||{}:{};
 const serverInfo=connected?{...info,...Object.fromEntries(platforms.map(p=>{const f=frames[p];return [p,f?{count:f.entries.length,stale:f.stale===true,fetchedAt:f.fetchedAt}:{count:null,stale:true,fetchedAt:null}]}))}:undefined;
 return {status,frames,checkedAt:now,homeConnected:connected,...(connected&&current.serverVersion?{serverVersion:current.serverVersion}:{}),...(connected&&current.snapshotAt?{snapshotAt:current.snapshotAt}:{}),...(serverInfo?{serverInfo}:{})};
}
// Cached partial or stale data is aged at read time without asserting renewed
// connectivity. Fresh frames stay fresh only within their proof window.
export function cachedContinuity691(saved,now=Date.now()){
 if(!saved||!['ok','partial','stale','unavailable'].includes(saved.status))return null;
 const current={...saved,status:saved.homeConnected===true?'partial':saved.homeConnected===false?'unavailable':saved.status,frames:Object.fromEntries(platforms.map(p=>[p,saved.frames?.[p]]))};
 const result=mergeContinuity691(current,saved,now);return {...result,checkedAt:saved.checkedAt};
}
export function browserOnlyContinuity691(data,conditional){
 if(conditional||data.status==='ok')return data;
 return {status:'unavailable',frames:{},checkedAt:data.checkedAt};
}
