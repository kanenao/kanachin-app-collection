// KANACHIN TV: operator-selected people, public video metadata only.
const clean=(s,max)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f<>]/g,' ').trim().slice(0,max):'';
const normalized=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
export function featurePeople(raw){
 let a;try{a=JSON.parse(raw||'[]');}catch{a=typeof raw==='string'?raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean):[];}
 if(typeof a==='string')a=[a];
 if(!Array.isArray(a)||a.length>8)return [];
 const seen=new Set(),out=[];
 for(let x of a){
  if(typeof x==='string'){const name=x.trim();if(name.length<2||name.length>80||/[\u0000-\u001f\u007f<>]/u.test(name))continue;const id='name-'+Array.from(name.normalize('NFKC')).reduce((h,c)=>Math.imul(h^c.codePointAt(0),16777619)>>>0,2166136261).toString(16);x={id,name};}
  const id=clean(x?.id,40),name=clean(x?.name,80),query=clean(x?.query||x?.name,100);
  if(!/^[a-z0-9_-]{1,40}$/.test(id)||!name||!query||seen.has(id))continue;
  const aliases=[name,query,...(Array.isArray(x.aliases)?x.aliases.slice(0,5):[])].map(v=>clean(v,80)).filter(v=>v.length>=2);
  const youtubeChannelId=/^UC[A-Za-z0-9_-]{22}$/.test(x.youtubeChannelId||'')?x.youtubeChannelId:null;
  const nicoUserId=/^[1-9]\d{0,14}$/.test(String(x.nicoUserId||''))?String(x.nicoUserId):null;
  const selection=['balanced','recent','popular','official'].includes(x.selection)?x.selection:'balanced';
  const exclusions=(Array.isArray(x.exclusions)?x.exclusions.slice(0,8):[]).map(v=>clean(v,80)).filter(v=>v.length>=2);
  seen.add(id);out.push({id,name,query,aliases:[...new Set(aliases)],youtubeChannelId,nicoUserId,selection,exclusions});
 }
 return out;
}
export function featurePerson(people,now){return people.length?people[Math.floor(now/900000)%people.length]:null;}
const matches=(person,...texts)=>person.aliases.some(a=>texts.some(t=>{const term=normalized(a);if(!term)return false;if(/^[a-z0-9_-]+$/.test(term)){const words=String(t||'').normalize('NFKC').toLowerCase().match(/[a-z0-9_-]+/g)||[];return words.includes(term);}return normalized(t).includes(term);}));
const excluded=(person,...texts)=>(person.exclusions||[]).some(a=>texts.some(t=>normalized(t).includes(normalized(a))));
export function selectFeatureVideos(person,nico,youtube,now=Date.now()){
 const rows=[],seen=new Set();
 function add(platform,id,title,at,official,match,extra={}){
  title=clean(title,180);const publishedAt=Date.parse(at),key=platform+'|'+id;
  if(!title||!Number.isFinite(publishedAt)||publishedAt>now||(!official&&!match)||(person.selection==='official'&&!official)||excluded(person,title)||seen.has(key))return;
  if(platform==='nico'?!/^(?:sm|so|nm)\d{1,15}$/.test(id):!/^[A-Za-z0-9_-]{11}$/.test(id))return;
  seen.add(key);rows.push({platform,id,title,publishedAt,relation:official?'registered-account':'name-match',selectionReason:official?'登録済み投稿者ID一致':'タイトル・タグ等の名称一致（関連候補）',watchUrl:platform==='nico'?'https://www.nicovideo.jp/watch/'+id:'https://www.youtube.com/watch?v='+id,...extra});
 }
 for(const v of Array.isArray(nico)?nico.slice(0,50):[])add('nico',v?.contentId,v?.title,v?.startTime,!!person.nicoUserId&&String(v?.userId)===person.nicoUserId,matches(person,v?.title,v?.tags),{views:Number.isSafeInteger(v?.viewCounter)&&v.viewCounter>=0?v.viewCounter:null,durationSeconds:Number.isSafeInteger(v?.lengthSeconds)&&v.lengthSeconds>=10&&v.lengthSeconds<=14400?v.lengthSeconds:null});
 for(const v of Array.isArray(youtube)?youtube.slice(0,50):[]){const s=v?.snippet;if(s?.liveBroadcastContent!=='none')continue;add('youtube',v?.id?.videoId,s?.title,s?.publishedAt,!!person.youtubeChannelId&&s?.channelId===person.youtubeChannelId,matches(person,s?.title,s?.channelTitle));}
 const trust=(a,b)=>Number(b.relation==='registered-account')-Number(a.relation==='registered-account');
 const recent=(a,b)=>trust(a,b)||b.publishedAt-a.publishedAt||a.id.localeCompare(b.id);
 const popular=(a,b)=>trust(a,b)||(b.views??-1)-(a.views??-1)||b.publishedAt-a.publishedAt||a.id.localeCompare(b.id);
 const queues=['nico','youtube'].map(p=>{
  const list=rows.filter(v=>v.platform===p),newest=[...list].sort(recent),top=[...list].sort(popular);
  if(person.selection==='recent'||person.selection==='official')return newest;
  if(person.selection==='popular')return p==='nico'?top:[...list].sort(trust);
  const result=[],used=new Set();
  for(let i=0;i<list.length;i++){const source=p==='nico'&&i%2===0?top:newest;const v=source.find(x=>!used.has(x.id));if(v){used.add(v.id);result.push(v);}}
  return result;
 }),items=[];
 while(items.length<12&&queues.some(q=>q.length))for(const q of queues)if(q.length&&items.length<12)items.push(q.shift());
 return items;
}
async function readJson(fetcher,url,headers={}){
 const r=await fetcher(url,{headers,redirect:'error',signal:AbortSignal.timeout(6000),cf:{cacheEverything:true,cacheTtl:1800}});
 if(!r.ok||!r.body)throw Error('source');
 const reader=r.body.getReader(),decoder=new TextDecoder();let bytes=0,text='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>524288)throw Error('size');text+=decoder.decode(value,{stream:true});}return JSON.parse(text+decoder.decode());}finally{await reader.cancel().catch(()=>{});}
}
const cache=new Map(),inflight=new Map();
export async function webVideoFeature({env={},clock=Date.now,fetcher=globalThis.fetch}={}){
 const now=clock(),people=featurePeople(env.WEB_TV_FEATURE_PEOPLE),person=featurePerson(people,now);
 if(env.WEB_TV_FEATURE_ENABLED!=='1'||!person)return {status:'disabled',items:[]};
 const apiKey=typeof env.YOUTUBE_DATA_API_KEY==='string'&&/^[A-Za-z0-9_-]{20,100}$/.test(env.YOUTUBE_DATA_API_KEY)?env.YOUTUBE_DATA_API_KEY:null;
 const detailed=env.WEB_TV_FEATURE_AUTO_DETAILS==='1';
 const key=JSON.stringify([person,!!apiKey,detailed]);const hit=cache.get(key);
 if(hit&&now-hit.checkedAt<(hit.status==='unavailable'?300000:1800000)&&now>=hit.checkedAt)return hit;
 if(inflight.has(key))return inflight.get(key);
 const run=(async()=>{
  const n=new URL('https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search');
  n.search=new URLSearchParams({q:person.query,targets:'title,tags',fields:'contentId,title,tags,userId,startTime,viewCounter,lengthSeconds',_sort:person.selection==='popular'?'-viewCounter':'-startTime',_limit:'48',_context:'KANACHIN-TV'}).toString();
  const y=new URL('https://www.googleapis.com/youtube/v3/search');
  y.search=new URLSearchParams({part:'snippet',type:'video',...(person.youtubeChannelId?{channelId:person.youtubeChannelId}:{q:person.query}),maxResults:'48',order:person.selection==='popular'?'viewCount':person.selection==='recent'||person.youtubeChannelId?'date':'relevance',safeSearch:'strict',regionCode:'JP',relevanceLanguage:'ja',videoEmbeddable:'true',key:apiKey||''}).toString();
  const [nr,yr]=await Promise.allSettled([readJson(fetcher,n.toString(),{'User-Agent':'KANACHIN-TV'}),apiKey?readJson(fetcher,y.toString()):Promise.reject(Error('not-configured'))]);
  const nOk=nr.status==='fulfilled'&&nr.value?.meta?.status===200&&Array.isArray(nr.value.data),yOk=yr.status==='fulfilled'&&Array.isArray(yr.value?.items);
  let items=selectFeatureVideos(person,nOk?nr.value.data:[],yOk?yr.value.items:[],clock());
  if(detailed){const ids=items.filter(x=>x.platform==='youtube').map(x=>x.id);let details=[];if(ids.length&&apiKey){try{const u=new URL('https://www.googleapis.com/youtube/v3/videos');u.search=new URLSearchParams({part:'contentDetails,status,snippet',id:ids.join(','),key:apiKey}).toString();const d=await readJson(fetcher,u.href);details=Array.isArray(d.items)?d.items:[];}catch{}}
   const byId=new Map(details.map(v=>[v.id,v]));items=items.flatMap(v=>{if(v.platform==='nico')return v.durationSeconds?[{...v,eligibility:'public-search-embed-unverified'}]:[];const d=byId.get(v.id);if(d?.status?.privacyStatus!=='public'||d.status.embeddable!==true||d.status.uploadStatus!=='processed'||d.snippet?.liveBroadcastContent!=='none'||d.contentDetails?.contentRating?.ytRating==='ytAgeRestricted')return [];const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d.contentDetails?.duration||'');const seconds=m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):0;return Number.isSafeInteger(seconds)&&seconds>=10&&seconds<=14400?[{...v,durationSeconds:seconds,eligibility:'public-embeddable'}]:[];});}
  const result={status:nOk||yOk?'ok':'unavailable',person:{id:person.id,name:person.name},selection:person.selection,checkedAt:clock(),sources:{nico:nOk?'ok':'unavailable',youtube:yOk?'ok':apiKey?'unavailable':'not-configured'},items};
  if(cache.size>=16)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
 })();inflight.set(key,run);try{return await run;}finally{inflight.delete(key);}
}
