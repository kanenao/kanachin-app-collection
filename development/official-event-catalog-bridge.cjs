'use strict';
function mergeCatalog288(base,discovery,now){
 const map=new Map(base.map(e=>[e.key,{...e}]));
 if(!map.has('202611-nicoadevent-christmasbanner'))map.set('202611-nicoadevent-christmasbanner',{key:'202611-nicoadevent-christmasbanner',title:'クリスマスバナー掲載オーディション',metric:'advertising',scoreScope:'event',url:'https://koken.nicovideo.jp/campaign/event/202611-nicoadevent-christmasbanner'});
 if(!discovery||!Array.isArray(discovery.events))return [...map.values()];
 const fresh=Number.isFinite(discovery.checkedAt)&&now>=discovery.checkedAt&&now-discovery.checkedAt<=900000;
 for(const [key,e] of map)map.set(key,{...e,listStatus:'unlisted',listed:false,listFresh:fresh});
 for(const e of discovery.events){
  if(!e.key||!['gift','advertising'].includes(e.metric)||!/^\d{6}-(?:nicoadevent-[a-z0-9_-]+|giftevent-[a-z0-9_-]+|kohaku-(?:aka|shiro))$/.test(e.key))continue;
  const old=map.get(e.key);
  map.set(e.key,{...old,key:e.key,title:old?.title||e.title,metric:old?.metric||e.metric,scoreScope:old?.scoreScope||'event',url:'https://koken.nicovideo.jp/campaign/event/'+e.key,listStatus:e.status,listed:e.listed===true,listFresh:fresh});
 }
 return [...map.values()];
}

function eligibleKeys288(catalog,legacyKeys,discovery,now){
 const legacy=new Set(legacyKeys);
 const fresh=Number.isFinite(discovery?.checkedAt)&&now>=discovery.checkedAt&&now-discovery.checkedAt<=900000;
 return catalog.filter(e=>{
  // Annual audition final confirmation uses the pre-existing path.
  if(e.scoreScope==='annual')return legacy.has(e.key);
  if(e.listStatus==='ended')return false;
  if(fresh)return e.listed===true&&e.listFresh===true&&e.listStatus==='open';
  // Do not restart collection for a disappeared/new event on an expired list.
  return !e.listStatus&&legacy.has(e.key);
 }).map(e=>e.key);
}

function mayLink288(meta){
 return !meta.listStatus||(meta.listStatus==='open'&&meta.listed===true&&meta.listFresh===true);
}
module.exports={mergeCatalog288,eligibleKeys288,mayLink288};
