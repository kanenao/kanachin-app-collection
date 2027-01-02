// Public program metadata only. Cache a canonical page, never persist on the edge.
const H=3600000,D=24*H,day=t=>new Date(t+9*H).toISOString().slice(0,10);
const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const time=v=>Number.isSafeInteger(v)&&v>1000000000?(v<1e12?v*1000:v):null;
const id=v=>/^lv\d{5,15}$/.test(v||'')?v:null;
const icon=v=>typeof v==='string'&&v.length<1024&&/^https:\/\/(?:img\.nicoprofile\.nimg\.jp|secure-dcdn\.cdn\.nimg\.jp|img\.cdn\.nimg\.jp)\/[^<>\s]+$/.test(v)?v:null;
const imageHost=h=>/^(?:img\.nicoprofile\.nimg\.jp|img\.cdn\.nimg\.jp|nicolive-img\.cdn\.nimg\.jp|nicolive\.cdn\.nimg\.jp|secure-dcdn\.cdn\.nimg\.jp|asset\d{0,2}\.dlive\.nicovideo\.jp)$/.test(h);
// Listing images are official public listing metadata (may be a broadcaster image, not an actual video frame).
function thumbnail408(v,program){if(typeof v!=='string'||v.length>2000)return null;try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return null;if(imageHost(u.hostname))return u.href;if(u.hostname==='listing-thumbnail.live.nicovideo.jp'&&u.pathname==='/'&&u.searchParams.getAll('image').length===1&&!u.searchParams.has('url')){const match=/^prod-(lv\d{5,15})\/thumbnail_[1-9]\d{9,15}\.(?:jpe?g|png|webp)$/i.exec(u.searchParams.get('image'));if(match?.[1]===program&&[...u.searchParams.keys()].every(k=>['image','w','h','v'].includes(k))&&['w','h','v'].every(k=>!u.searchParams.has(k)||u.searchParams.getAll(k).length===1&&/^\d{1,16}$/.test(u.searchParams.get(k))))return u.href;}if(u.hostname==='listing-thumbnail.live.nicovideo.jp'&&u.pathname==='/'&&u.searchParams.getAll('url').length===1&&!u.searchParams.has('image')){const p=new URL(u.searchParams.get('url'));if(p.protocol==='https:'&&!p.username&&!p.password&&!p.port&&!p.hash&&imageHost(p.hostname))return u.href;}}catch{}return null;}

function row408(p,source,now){
 const recent=source==='recent',reserved=source==='reserved',search=source==='live-search',program=id(recent?p?.id:p?.nicoliveProgramId),title=str(p?.title,300),provider=recent?p?.programProvider:reserved||search?p?.supplier||p?.socialGroup:p?.socialGroup,start=time(recent?p?.beginAt:p?.beginTime),rawEnd=time(recent?p?.endAt:p?.endTime),state=recent?p?.liveCycle:p?.status;
 const status=state==='ON_AIR'&&!reserved?'live':!recent&&!reserved&&!search&&state==='ENDED'?'ended':!recent&&!search&&state==='RELEASED'?'scheduled':null;
 if(!program||!title||!start||!status||status==='live'&&start>now+30000||status==='ended'&&(!rawEnd||rawEnd<=start||rawEnd>now+30000)||status==='scheduled'&&start<now-5*60000)return null;
 const kind=str(p.providerType,25),pid=String(provider?.id??provider?.programProviderId??''),user=(kind==='community'||kind==='user')&&/^[1-9]\d{0,14}$/.test(pid),ch=/^ch[1-9]\d{0,14}$/.test(pid)?pid:['channel','official'].includes(kind)&&/^[1-9]\d{0,14}$/.test(pid)?'ch'+pid:null;
 if(reserved&&!['community','user','channel','official'].includes(kind))return null;
 const name=str(provider?.name,160)||(reserved&&kind==='official'?'ニコニコ公式番組':reserved&&kind==='channel'?'チャンネル（提供者名未取得）':'');if(!name||!user&&!ch&&!provider?.name&&!reserved)return null;
 if(reserved&&(kind==='community'||kind==='user')&&!user)return null;
 // The official listing supplies beginAt/endAt for ON_AIR rows. endAt is the currently listed end, not proof of actual completion or an account's maximum allowance.
 const listed=status==='ended'?rawEnd:(time(p.scheduledEndTime??p.scheduledEndAt)||rawEnd),end=listed&&listed>start&&Number.isFinite(new Date(listed).getTime())?listed:null;
 return {id:program,channel:user?pid:ch||program,name,title,start,end,endKind:end?(status==='ended'?'actual':'scheduled'):null,endCheckedAt:end?now:null,status,kind:user?'user':kind==='official'?'official':kind==='channel'?'channel':'unknown',avatar:icon(recent?provider?.icon:reserved||search?provider?.icons?.uri150x150||provider?.thumbnailUrl:provider?.thumbnailUrl),thumbnail:thumbnail408(p.listingThumbnail,program)};
}
export function parseRecent408(raw,now,page){
 const d=JSON.parse(raw);if(d.meta?.statusCode!==200||!Array.isArray(d.data)||d.data.length>70||!Number.isSafeInteger(d.meta.totalCount)||d.meta.totalCount<0)throw Error('recent');
 const rows=d.data.map(r=>row408(r,'recent',now)).filter(Boolean);
 return {status:'ok',source:'ニコニコ公式 新着放送',checkedAt:now,page,total:d.meta.totalCount,rows,more:d.data.length===70&&(page+1)*70<d.meta.totalCount,partial:rows.length!==d.data.length};
}
// Alternative official search listing; its native page size is 40, not 70.
export function parseLiveSearch408(raw,now,page){
 const d=JSON.parse(raw),programs=d.data?.programs,total=d.data?.totalCount;
 if(d.meta?.statusCode!==200||!Array.isArray(programs)||programs.length>40||!Number.isSafeInteger(total)||total<0)throw Error('live-search');
 const rows=programs.map(r=>row408(r,'live-search',now)).filter(Boolean);
 return {status:'ok',source:'ニコニコ公式 放送中検索',checkedAt:now,page,total,rows,more:programs.length>0&&(page+1)*40<total,partial:rows.length!==programs.length||programs.length<40&&(page+1)*40<total};
}
export function parseReserved408(raw,now,page,query){
 const d=JSON.parse(raw),programs=d.data?.programs,total=d.data?.totalCount;
 if(d.meta?.statusCode!==200||!Array.isArray(programs)||programs.length>40||!Number.isSafeInteger(total)||total<0)throw Error('reserved');
 const rows=programs.map(r=>row408(r,'reserved',now)).filter(Boolean);
 return {status:'ok',source:'ニコニコ公式 放送予定検索（指定語）',query,checkedAt:now,page,total,rows,more:programs.length===40&&(page+1)*40<total,partial:rows.length!==programs.length};
}
export function parseTimetable408(raw,now,date){
 const attrs=raw.matchAll(/\bdata-props\s*=\s*"([^"]+)"/g);
 for(const m of attrs){try{const d=JSON.parse(m[1].replace(/&quot;|&#34;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'));if(d.view?.pageName!=='TimetablePage'||!Array.isArray(d.view.programs)||d.view.programs.length>1000||day(d.view.date)!==date)continue;
 const start=Date.parse(date+'T00:00:00+09:00'),rows=d.view.programs.map(r=>row408(r,'timetable',now)).filter(r=>r&&r.start<start+D&&(r.status==='live'?Math.max(now,r.end||r.start+1):r.end||r.start+1)>start);
 return {status:'ok',source:'ニコニコ公式 番組表',date,checkedAt:now,rows};
 }catch{}}
 throw Error('timetable');
}

// Official ranking page publishes only these two top-50 groups. Never use account/session fields.
export function parseReservationRanking(raw,now){
 const m=/<script\b[^>]*\bid=["']embedded-data["'][^>]*\bdata-props="([^"]+)"/i.exec(raw);if(!m)throw Error('ranking');
 const doc=JSON.parse(m[1].replace(/&quot;|&#34;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')),r=doc.ranking;
 if(r?.statusCategory!=='comingsoon'||!Array.isArray(r.officialAndChannelPrograms)||!Array.isArray(r.userPrograms)||r.officialAndChannelPrograms.length>50||r.userPrograms.length>50)throw Error('ranking schema');
 const rows=[],seen=new Set();let omitted=0;
 for(const [group,items] of [['official-channel',r.officialAndChannelPrograms],['user',r.userPrograms]])for(const e of items){
  const p=e?.type==='seed'?e.value:null,program=id(p?.nicoliveProgramId),kind=p?.providerType,count=p?.statistics?.timeshiftReservationCount,start=time(p?.beginTime),title=str(p?.title,300),person=group==='user'?p?.supplier:p?.socialGroup;
  if(!program||seen.has(program)||!title||!start||!['RELEASED','ON_AIR','ENDED'].includes(p?.status)||group==='user'&&!['user','community'].includes(kind)||group!=='user'&&!['official','channel'].includes(kind)||p.isSensitive===true||p.isFollowerOnly===true||!Number.isSafeInteger(count)||count<0){omitted++;continue;}
  seen.add(program);const status=p.status==='RELEASED'?'scheduled':p.status==='ON_AIR'?'live':'ended';
  rows.push({id:program,title,kind:group==='user'?'user':kind,count,start,status,name:str(person?.name,160)||'提供者名未取得',avatar:icon(person?.thumbnailUrl||person?.icons?.uri150x150),thumbnail:thumbnail408(p.listingThumbnail,program)});
 }
 rows.sort((a,b)=>b.count-a.count||a.start-b.start||a.id.localeCompare(b.id));
 return {status:'ok',source:'ニコニコ公式 番組予約数ランキング',checkedAt:now,rows,omitted,sourceTotal:r.officialAndChannelPrograms.length+r.userPrograms.length};
}

const pending=new Map();
export async function nicoEpg408(request,{read,cache,json},now=Date.now()){
 const u=new URL(request.url),type=u.searchParams.get('kind'),date=u.searchParams.get('date'),page=Number(u.searchParams.get('page')||0),query=(u.searchParams.get('query')||'').normalize('NFKC').trim(),start=Date.parse(date+'T00:00:00+09:00'),today=Date.parse(day(now)+'T00:00:00+09:00');
 if(request.method!=='GET'||!['live','live-search','schedule','reserved','reservation-rank'].includes(type)||['live','live-search'].includes(type)&&(!Number.isSafeInteger(page)||page<0||page>79)||type==='reserved'&&(!Number.isSafeInteger(page)||page<0||page>9||!query||query.length>40||/[\u0000-\u001f\u007f]/.test(query))||type==='schedule'&&(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!Number.isFinite(start)||day(start)!==date||Math.abs(start-today)>31*D))return json({status:'error'},400);
 const key=new Request(new URL('/__cache/nico-epg-564/'+(type==='reservation-rank'?'reservation-rank':['live','live-search'].includes(type)?type+'/'+page:type==='reserved'?'reserved/'+encodeURIComponent(query)+'/'+page:'schedule/'+date),u.origin));
 try{const hit=await cache.match(key);if(hit){if(['live','live-search'].includes(type)&&hit.headers.get('x-nico-list-failure')==='1')return json(await hit.json(),503,'no-store');return hit;}}catch{}
 if(!pending.has(key.url)){const work=(async()=>{try{
 const target=type==='reservation-rank'?'https://live.nicovideo.jp/ranking?type=comingsoon':type==='live'?'https://live.nicovideo.jp/front/api/pages/recent/v1/programs?tab=live&offset='+page+'&sortOrder=recentDesc&limit=70':type==='live-search'?'https://live.nicovideo.jp/front/api/pages/search/v1/programs?column=main&status=onair&page='+(page+1)+'&disableGrouping=true&sortOrder=recentDesc&keyword=':type==='reserved'?'https://live.nicovideo.jp/front/api/pages/search/v1/programs?column=main&status=reserved&page='+(page+1)+'&disableGrouping=true&sortOrder=recentDesc&keyword='+encodeURIComponent(query):'https://live.nicovideo.jp/timetable?date='+date.replaceAll('-','');
 const raw=await read(target,{headers:{accept:['schedule','reservation-rank'].includes(type)?'text/html':'application/json',...(['reserved','live-search'].includes(type)?{'Content-Type':'application/json'}:{}),'X-Frontend-Id':'9'}},2*1024*1024),doc=type==='reservation-rank'?parseReservationRanking(raw,now):type==='live'?parseRecent408(raw,now,page):type==='live-search'?parseLiveSearch408(raw,now,page):type==='reserved'?parseReserved408(raw,now,page,query):parseTimetable408(raw,now,date);
 const res=json(doc,200,['live','live-search'].includes(type)?'public,max-age=90':'public,max-age=300');try{await cache.put(key,res.clone());}catch{}return doc;
 }catch(e){const restricted=/^HTTP (?:401|403|429)\b/.test(String(e?.message));const failure={status:'unavailable',rows:[],restricted};try{if(['live','live-search'].includes(type)){const miss=json(failure,200,'public,max-age='+(restricted?300:30));const headers=new Headers(miss.headers);headers.set('x-nico-list-failure','1');await cache.put(key,new Response(miss.body,{status:200,headers}));};}catch{}return failure;}finally{pending.delete(key.url);}})();pending.set(key.url,work);}
 const doc=await pending.get(key.url);return json(doc,doc.status==='ok'?200:503,doc.status==='ok'?(['live','live-search'].includes(type)?'public,max-age=90':'public,max-age=300'):'no-store');
}
