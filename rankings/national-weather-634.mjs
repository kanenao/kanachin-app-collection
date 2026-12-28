// Official JMA representative-area forecasts. No viewer location or arbitrary upstream inputs.
const H=3600000,M=60000;
export const AREAS634=Object.freeze([
 ['016000','016010','14163','北海道','石狩地方','札幌'],
 ['040000','040010','34392','東北','東部','仙台'],
 ['130000','130010','44132','関東','東京地方','東京'],
 ['150000','150010','54232','北陸','下越','新潟'],
 ['230000','230010','51106','東海','西部','名古屋'],
 ['270000','270000','62078','近畿','大阪府','大阪'],
 ['340000','340010','67437','中国','南部','広島'],
 ['370000','370000','72086','四国','香川県','高松'],
 ['400000','400010','82182','九州北部','福岡地方','福岡'],
 ['460100','460010','88317','九州南部','薩摩地方','鹿児島'],
 ['471000','471010','91197','沖縄','本島中南部','那覇']
].map(x=>Object.freeze(x)));
export const jstDay634=t=>new Date(t+9*H).toISOString().slice(0,10);
const stamp=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(v)?Date.parse(v):NaN;
const temp=v=>typeof v==='number'&&Number.isInteger(v)&&v>=-60&&v<=60?v:typeof v==='string'&&/^-?\d{1,2}$/.test(v)&&Number(v)>=-60&&Number(v)<=60?Number(v):null;
const clean=v=>typeof v==='string'&&v.trim().length>0&&v.length<=140?v.trim().replace(/\s+/g,' '):null;
function points(doc,code,field,date){
 const s=(Array.isArray(doc?.timeSeries)?doc.timeSeries:[]).find(s=>Array.isArray(s?.timeDefines)&&Array.isArray(s?.areas)&&s.areas.some(a=>a?.area?.code===code&&Array.isArray(a[field])));
 if(!s)return [];const a=s.areas.find(a=>a.area.code===code&&Array.isArray(a[field]));
 return s.timeDefines.map((v,i)=>({t:stamp(v),value:a[field][i]})).filter(o=>Number.isFinite(o.t)&&jstDay634(o.t)===date);
}
export function parseNational634(doc,area,now=Date.now()){
 const [id,weatherId,stationId,region,forecastArea,station]=area, date=jstDay634(now);
 const base={id,region,forecastArea,station,date,weather:null,code:null,max:null,min:null,issuedAt:null,stale:false};
 for(const d of Array.isArray(doc)?doc:[]){
  const issued=stamp(d?.reportDatetime);
  if(!Number.isFinite(issued)||issued>now+5*M||now-issued>18*H)continue;
  const w=points(d,weatherId,'weathers',date).find(x=>clean(x.value));
  if(!w)continue;
  const c=points(d,weatherId,'weatherCodes',date).find(x=>x.t===w.t);
  const code=/^[1-4]\d{2}$/.test(String(c?.value))?String(c.value):null;
  const ts=points(d,stationId,'temps',date);
  const byHour=h=>ts.filter(x=>new Date(x.t+9*H).getUTCHours()===h).map(x=>temp(x.value)).filter(x=>x!==null);
  const hi=byHour(9),lo=byHour(0);
  let max=hi.length===1?hi[0]:null,min=null;
  // JMA 05:00's short-term array repeats today's high at 00:00; today's min
  // is not a distinct forecast then. Only retain a min for a future day
  // in a prior-day issuance, and only with a uniquely matched pair.
  if(jstDay634(issued)<date&&lo.length===1&&max!==null&&lo[0]<=max)min=lo[0];
  return {...base,weather:clean(w.value),code,max,min,issuedAt:new Date(issued).toISOString(),stale:now-issued>12*H};
 }
 return base;
}
const response=(d,ttl)=>new Response(JSON.stringify(d),{headers:{'content-type':'application/json; charset=utf-8','cache-control':'public, max-age='+ttl}});
async function fetchOfficial(area){
 const url='https://www.jma.go.jp/bosai/forecast/data/forecast/'+area[0]+'.json';
 const res=await fetch(url,{headers:{accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(7000)});
 if(!res.ok||!res.body||Number(res.headers.get('content-length')||0)>200000)throw Error('weather response');
 const reader=res.body.getReader(),decoder=new TextDecoder();let size=0,out='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>200000){await reader.cancel();throw Error('weather size');}out+=decoder.decode(value,{stream:true});}}finally{reader.releaseLock();}
 return JSON.parse(out+decoder.decode());
}
let active=null;
export async function nationalWeather634(request,now=Date.now()){
 if(request.method!=='GET')return new Response(null,{status:405});
 const date=jstDay634(now), key=new Request(new URL('/__cache/national-weather-634/'+date,request.url)),priorKey=new Request(new URL('/__cache/national-weather-last-634/'+date,request.url));
 try{const hit=await caches.default.match(key);if(hit)return hit;}catch{}
 if(active?.date!==date){
  const task=async()=>{
   let prior=null;try{const hit=await caches.default.match(priorKey);if(hit)prior=await hit.json();}catch{}
   const results=[];
   for(let i=0;i<AREAS634.length;i+=6){
    const group=await Promise.all(AREAS634.slice(i,i+6).map(async a=>{
     const result=await fetchOfficial(a).then(d=>parseNational634(d,a,now)).catch(()=>parseNational634([],a,now));
     if(result.weather)return result;
     const prev=prior?.rows?.find(x=>x.id===result.id&&x.date===date&&x.weather&&now-Date.parse(x.issuedAt)<=18*H);
     return prev?{...prev,stale:true}:result;
    }));results.push(...group);
   }
   const available=results.filter(x=>x.weather).length,fresh=results.filter(x=>x.weather&&!x.stale).length;
   const payload={status:fresh===AREAS634.length?'ok':available?'partial':'unavailable',date,checkedAt:now,available,fresh,total:AREAS634.length,rows:results,source:'気象庁',refreshSeconds:1800};
   try{if(available)await caches.default.put(priorKey,response(payload,64800));await caches.default.put(key,response(payload,payload.status==='ok'?1800:300));}catch{}
   return payload;
  };
  const token={date,promise:null};token.promise=task().finally(()=>{if(active===token)active=null;});active=token;
 }
 return response(await active.promise,300);
}
