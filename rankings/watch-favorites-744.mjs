// Shared ranking favorites keys only. All data stays in the same-origin browser.
// The selected service's already-observed live listing is the sole LIVE evidence.
export function watchFavoriteKeys744(raw){
 if(!Array.isArray(raw))return [];
 return [...new Set(raw.slice(0,500).filter(k=>typeof k==='string'&&(/^(?:nico-user|nico-channel)\|[1-9]\d{0,14}$/.test(k)||/^nico\|lv\d{5,15}$/.test(k)||/^kick\|[a-z0-9_-]{1,40}$/.test(k))))].slice(0,300);
}
export function watchFavoriteNumeric744(v){return /^[1-9]\d{0,14}$/.test(String(v??''))?String(v):'';}
export function watchFavoriteIdentity744(r){
 if(!r||!['nico','kick'].includes(r.p))return null;
 if(r.p==='kick'){
  if(typeof r.id!=='string'||!/^([a-z0-9_-]{1,40})$/.test(r.id)||['events','browse','categories','login','signup','settings','search','dashboard','privacy','terms','about','following','videos','clips','api'].includes(r.id)||(r.verified===false||r.kickIdConflict))return null;
  return {key:'kick|'+r.id,kickId:watchFavoriteNumeric744(r.kickOfficialId)};
 }
 if(!/^lv\d{5,15}$/.test(r.id||''))return null;
 const rawUser=String(r.userId??''),rawChannel=String(r.channelId??''),directory=String(r.channel??''),profile=String(r.profileId??'');
 if(r.kind==='user'){
  const u=watchFavoriteNumeric744(rawUser||directory);if(!u||rawChannel||directory&&directory!==u||profile&&profile!==u)return null;
  return {key:'nico-user|'+u,kickId:''};
 }
 if(['official','channel'].includes(r.kind)){
  const c=watchFavoriteNumeric744(rawChannel.replace(/^ch/,'')||/^ch([1-9]\d{0,14})$/.exec(directory)?.[1]);if(!c||rawUser||directory&&directory!=='ch'+c||profile&&profile!==c&&profile!=='ch'+c)return null;
  return {key:'nico-channel|'+c,kickId:''};
 }
 return null;
}
export function watchFavoriteMeta744(raw,keys){
 const out={};if(!raw||Array.isArray(raw)||typeof raw!=='object')return out;
 for(const k of keys){if(!Object.hasOwn(raw,k))continue;const x=raw[k];if(!x||typeof x!=='object')continue;
  const name=typeof x.name==='string'?x.name.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,100):'',kickId=k.startsWith('kick|')&&/^[1-9]\d{0,14}$/.test(String(x.kickId??''))?String(x.kickId):'';
  if(name||kickId)out[k]={name,kickId};
 }return out;
}
export function watchFavoriteStatus744(key,rows,meta,now){
 const live=[],seen=new Set();let mismatch=false;
 for(const r of rows){
  const ident=watchFavoriteIdentity744(r),legacy=r.p==='nico'?'nico|'+r.id:null;
  if(ident?.key!==key&&legacy!==key)continue;
  if(key.startsWith('kick|')&&meta?.kickId&&ident?.kickId!==meta.kickId){mismatch=true;continue;}
  const at=r.observedAt;if(!Number.isFinite(at)||at>now+30000||now-at>(r.ranked&&!r.home?120000:180000)||!Number.isFinite(r.start)||r.start<=0||r.start>now||r.start>at+30000||seen.has(r.id))continue;
  seen.add(r.id);live.push(r);
 }
 live.sort((a,b)=>b.start-a.start||a.id.localeCompare(b.id));return {live,mismatch};
}
export function watchFavoriteHref744(key){
 if(watchFavoriteKeys744([key]).length!==1)return null;
 const [p,id]=key.split('|');
 if(p==='kick')return ['events','browse','categories','login','signup','settings','search','dashboard','privacy','terms','about','following','videos','clips','api'].includes(id)?null:'/KANACHINTV/creator/kick/'+id;
 if(p==='nico-user')return '/KANACHINTV/watch/user/'+id;
 if(p==='nico-channel')return '/KANACHINTV/creator/nico/c'+id;
 return '/KANACHINTV?platform=nico&id='+id;
}

// Account favorites lead to the stable viewer. The legacy programme-only key
// can resolve a creator only from the same currently verified programme row.
export function watchFavoriteDestination762(key,row=null,mismatch=false,now=Date.now()){
 if(mismatch)return null;const href=watchFavoriteHref744(key);if(!href)return null;
 if(!key.startsWith('nico|'))return {href,fixed:true};
 if(row?.p==='nico'&&row.id===key.split('|')[1]&&watchFavoriteStatus744(key,[row],null,now).live.length===1){const identity=watchFavoriteIdentity744(row),fixed=identity&&watchFavoriteHref744(identity.key);if(fixed&&identity.key.startsWith('nico-'))return {href:fixed,fixed:true};}
 return {href,fixed:false};
}
