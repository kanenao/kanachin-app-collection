// Public program metadata only. Cache a canonical page, never persist on the edge.
const H=3600000,D=24*H,day=t=>new Date(t+9*H).toISOString().slice(0,10);
const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const time=v=>Number.isSafeInteger(v)&&v>1000000000?(v<1e12?v*1000:v):null;
const id=v=>/^lv\d{5,15}$/.test(v||'')?v:null;
const icon=v=>typeof v==='string'&&v.length<1024&&/^https:\/\/(?:img\.nicoprofile\.nimg\.jp|secure-dcdn\.cdn\.nimg\.jp)\/[^<>\s]+$/.test(v)?v:null;
function row408(p,source,now){
 const live=source==='recent',program=id(live?p?.id:p?.nicoliveProgramId),title=str(p?.title,300),provider=live?p?.programProvider:p?.socialGroup,start=time(live?p?.beginAt:p?.beginTime),rawEnd=time(live?p?.endAt:p?.endTime),state=live?p?.liveCycle:p?.status;
 const status=state==='ON_AIR'?'live':!live&&state==='ENDED'?'ended':!live&&state==='RELEASED'?'scheduled':null;
 if(!program||!title||!start||!status||status==='live'&&start>now+30000||status==='ended'&&(!rawEnd||rawEnd<=start||rawEnd>now+30000)||status==='scheduled'&&start<now-5*60000)return null;
 const kind=str(p.providerType,25),pid=String(provider?.id||''),user=(kind==='community'||kind==='user')&&/^[1-9]\d{0,14}$/.test(pid),ch=/^ch[1-9]\d{0,14}$/.test(pid)?pid:['channel','official'].includes(kind)&&/^[1-9]\d{0,14}$/.test(pid)?'ch'+pid:null;
 if(!user&&!ch&&!provider?.name)return null;
 const name=str(provider?.name,160);if(!name)return null;
 const end=status==='ended'?rawEnd:status==='scheduled'?(time(p.scheduledEndTime)||rawEnd):null;
 return {id:program,channel:user?pid:ch||program,name,title,start,end:end&&end>start?end:null,status,kind:user?'user':kind==='official'?'official':kind==='channel'?'channel':'unknown',avatar:icon(live?provider?.icon:provider?.thumbnailUrl)};
}
export function parseRecent408(raw,now,page){
 const d=JSON.parse(raw);if(d.meta?.statusCode!==200||!Array.isArray(d.data)||d.data.length>70||!Number.isSafeInteger(d.meta.totalCount)||d.meta.totalCount<0)throw Error('recent');
 const rows=d.data.map(r=>row408(r,'recent',now)).filter(Boolean);
 return {status:'ok',source:'ニコニコ公式 新着放送',checkedAt:now,page,total:d.meta.totalCount,rows,more:d.data.length===70&&(page+1)*70<d.meta.totalCount,partial:rows.length!==d.data.length};
}
export function parseTimetable408(raw,now,date){
 const attrs=raw.matchAll(/\bdata-props\s*=\s*"([^"]+)"/g);
 for(const m of attrs){try{const d=JSON.parse(m[1].replace(/&quot;|&#34;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'));if(d.view?.pageName!=='TimetablePage'||!Array.isArray(d.view.programs)||d.view.programs.length>1000||day(d.view.date)!==date)continue;
 const start=Date.parse(date+'T00:00:00+09:00'),rows=d.view.programs.map(r=>row408(r,'timetable',now)).filter(r=>r&&r.start<start+D&&(r.status==='live'?now:r.end||r.start+1)>start);
 return {status:'ok',source:'ニコニコ公式 番組表',date,checkedAt:now,rows};
 }catch{}}
 throw Error('timetable');
}
const pending=new Map();
export async function nicoEpg408(request,{read,cache,json},now=Date.now()){
 const u=new URL(request.url),type=u.searchParams.get('kind'),date=u.searchParams.get('date'),page=Number(u.searchParams.get('page')||0),start=Date.parse(date+'T00:00:00+09:00'),today=Date.parse(day(now)+'T00:00:00+09:00');
 if(request.method!=='GET'||!['live','schedule'].includes(type)||type==='live'&&(!Number.isSafeInteger(page)||page<0||page>79)||type==='schedule'&&(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!Number.isFinite(start)||day(start)!==date||Math.abs(start-today)>31*D))return json({status:'error'},400);
 const key=new Request(new URL('/__cache/nico-epg-408/'+(type==='live'?'live/'+page:'schedule/'+date),u.origin));
 try{const hit=await cache.match(key);if(hit)return hit;}catch{}
 if(!pending.has(key.url)){const work=(async()=>{try{
 const target=type==='live'?'https://live.nicovideo.jp/front/api/pages/recent/v1/programs?tab=live&offset='+page+'&sortOrder=recentDesc&limit=70':'https://live.nicovideo.jp/timetable?date='+date.replaceAll('-','');
 const raw=await read(target,{headers:{accept:type==='live'?'application/json':'text/html','X-Frontend-Id':'9'}},2*1024*1024),doc=type==='live'?parseRecent408(raw,now,page):parseTimetable408(raw,now,date);
 const res=json(doc,200,type==='live'?'public,max-age=90':'public,max-age=300');try{await cache.put(key,res.clone());}catch{}return doc;
 }catch{return {status:'unavailable',rows:[]};}finally{pending.delete(key.url);}})();pending.set(key.url,work);}
 const doc=await pending.get(key.url);return json(doc,doc.status==='ok'?200:503,doc.status==='ok'?(type==='live'?'public,max-age=90':'public,max-age=300'):'no-store');
}
