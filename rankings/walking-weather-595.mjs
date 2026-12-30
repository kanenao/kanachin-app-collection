// Fixed official planned-route regions only. No person location input or route tracking.
// Public JMA forecast/AMeDAS site; source labels are intentionally different for
// the Chuuetsu forecast, Niigata prefecture week forecast, and named stations.
import {makeSnapshotGate780} from './snapshot-gate-780.mjs';
export const WALK_WEATHER_SOURCES595=Object.freeze({forecast:'https://www.jma.go.jp/bosai/forecast/data/forecast/150000.json',forecastPage:'https://www.data.jma.go.jp/multi/yoho/yoho_detail.html?code=150020&lang=jp',amedas:'https://www.jma.go.jp/bosai/amedas/',latest:'https://www.jma.go.jp/bosai/amedas/data/latest_time.txt',stationTable:'https://www.jma.go.jp/bosai/amedas/const/amedastable.json'});
const H=3600000,M=60000,DAY=24*H,END=Date.parse('2027-01-02T00:00:00+09:00');
export const WALK_STATIONS595=Object.freeze([{area:'越後湯沢',station:'湯沢',code:'54841'},{area:'南魚沼周辺・参考',station:'十日町',code:'54676',note:'南魚沼の塩沢観測所は雨量のみ。十日町は近隣参考で南魚沼市内の気温ではありません。'},{area:'魚沼',station:'小出',code:'54616'},{area:'長岡',station:'長岡',code:'54501'}]);
// JMA official forecast page TELOPS labels (https://www.jma.go.jp/bosai/forecast/).
const TEL595={100:'晴',101:'晴時々曇',102:'晴一時雨',103:'晴時々雨',104:'晴一時雪',105:'晴時々雪',106:'晴一時雨か雪',107:'晴時々雨か雪',108:'晴一時雨か雷雨',110:'晴後時々曇',111:'晴後曇',112:'晴後一時雨',113:'晴後時々雨',114:'晴後雨',115:'晴後一時雪',116:'晴後時々雪',117:'晴後雪',118:'晴後雨か雪',119:'晴後雨か雷雨',120:'晴朝夕一時雨',121:'晴朝の内一時雨',122:'晴夕方一時雨',123:'晴山沿い雷雨',124:'晴山沿い雪',125:'晴午後は雷雨',126:'晴昼頃から雨',127:'晴夕方から雨',128:'晴夜は雨',130:'朝の内霧後晴',131:'晴明け方霧',132:'晴朝夕曇',140:'晴時々雨で雷を伴う',160:'晴一時雪か雨',170:'晴時々雪か雨',181:'晴後雪か雨',200:'曇',201:'曇時々晴',202:'曇一時雨',203:'曇時々雨',204:'曇一時雪',205:'曇時々雪',206:'曇一時雨か雪',207:'曇時々雨か雪',208:'曇一時雨か雷雨',209:'霧',210:'曇後時々晴',211:'曇後晴',212:'曇後一時雨',213:'曇後時々雨',214:'曇後雨',215:'曇後一時雪',216:'曇後時々雪',217:'曇後雪',218:'曇後雨か雪',219:'曇後雨か雷雨',220:'曇朝夕一時雨',221:'曇朝の内一時雨',222:'曇夕方一時雨',223:'曇日中時々晴',224:'曇昼頃から雨',225:'曇夕方から雨',226:'曇夜は雨',228:'曇昼頃から雪',229:'曇夕方から雪',230:'曇夜は雪',231:'曇海上海岸は霧か霧雨',240:'曇時々雨で雷を伴う',250:'曇時々雪で雷を伴う',260:'曇一時雪か雨',270:'曇時々雪か雨',281:'曇後雪か雨',300:'雨',301:'雨時々晴',302:'雨時々止む',303:'雨時々雪',304:'雨か雪',306:'大雨',308:'雨で暴風を伴う',309:'雨一時雪',311:'雨後晴',313:'雨後曇',314:'雨後時々雪',315:'雨後雪',316:'雨か雪後晴',317:'雨か雪後曇',320:'朝の内雨後晴',321:'朝の内雨後曇',322:'雨朝晩一時雪',323:'雨昼頃から晴',324:'雨夕方から晴',325:'雨夜は晴',326:'雨夕方から雪',327:'雨夜は雪',328:'雨一時強く降る',329:'雨一時みぞれ',340:'雪か雨',350:'雨で雷を伴う',361:'雪か雨後晴',371:'雪か雨後曇',400:'雪',401:'雪時々晴',402:'雪時々止む',403:'雪時々雨',405:'大雪',406:'風雪強い',407:'暴風雪',409:'雪一時雨',411:'雪後晴',413:'雪後曇',414:'雪後雨',420:'朝の内雪後晴',421:'朝の内雪後曇',422:'雪昼頃から雨',423:'雪夕方から雨',425:'雪一時強く降る',426:'雪後みぞれ',427:'雪一時みぞれ',450:'雪で雷を伴う'};
const parseTime=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(v)?Date.parse(v):NaN;
const dayKey=t=>new Date(t+9*H).toISOString().slice(0,10),stamp=t=>Number.isFinite(t)?new Date(t).toISOString():null;
const amount=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:typeof v==='string'&&/^-?\d+(?:\.\d+)?$/.test(v)&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const txt=v=>typeof v==='string'&&v.trim().length<=160?v.replace(/\s+/g,' ').trim():null;
function seriesArea(data,code,field){for(const doc of Array.isArray(data)?data:[]){for(const s of Array.isArray(doc?.timeSeries)?doc.timeSeries:[]){const a=(Array.isArray(s?.areas)?s.areas:[]).find(x=>String(x?.area?.code)===code&&Array.isArray(x?.[field]));if(a&&Array.isArray(s.timeDefines))return {a,t:s.timeDefines,at:parseTime(doc.reportDatetime)};}}return null;}
const validIssued=(at,now)=>Number.isFinite(at)&&at<=now+5*M&&now-at<=36*H;
function valuesOn(x,field,date,now){if(!x||!validIssued(x.at,now))return [];return x.t.map((v,i)=>({t:parseTime(v),value:x.a[field]?.[i]})).filter(r=>Number.isFinite(r.t)&&dayKey(r.t)===date);}
function dayForecast(data,date,now){
 const local=seriesArea(data,'150020','weathers'),weekly=seriesArea(data,'150000','weatherCodes'),weekTemp=seriesArea(data,'54232','tempsMin');
 const l=valuesOn(local,'weathers',date,now).find(x=>txt(x.value)),w=valuesOn(weekly,'weatherCodes',date,now).find(x=>/^\d{3}$/.test(String(x.value)));
 let weather=l?txt(l.value):w?TEL595[w.value]||'公式天気コード '+w.value:null,area=l?'中越':w?'新潟県（週間）':null,issuedAt=l?stamp(local.at):w?stamp(weekly.at):null;
 const wp=valuesOn(weekly,'pops',date,now)[0],rel=valuesOn(weekly,'reliabilities',date,now)[0];
 const weekMin=valuesOn(weekTemp,'tempsMin',date,now)[0],weekMax=valuesOn(weekTemp,'tempsMax',date,now)[0];
 const temps=[];
 for(const [code,name] of [['54841','湯沢'],['54501','長岡']]){const series=seriesArea(data,code,'temps'),v=valuesOn(series,'temps',date,now);let low=null,high=null;for(const x of v){const hour=new Date(x.t+9*H).getUTCHours();if(hour===0)low=amount(x.value,-60,60);if(hour===9)high=amount(x.value,-60,60);}if(low!==null&&high!==null&&low<=high||low===null&&high!==null||high===null&&low!==null)temps.push({station:name,min:low,max:high,issuedAt:stamp(series.at),type:'地点予報'});}
 const low=amount(weekMin?.value,-60,60),high=amount(weekMax?.value,-60,60);if(low!==null&&high!==null&&low<=high)temps.push({station:'新潟（県の代表地点）',min:low,max:high,issuedAt:stamp(weekTemp.at),type:'週間・代表地点'});
 return {date,weather,area,issuedAt,pop:amount(wp?.value,0,100),popArea:wp?'新潟県（週間）':null,reliability:['A','B','C'].includes(rel?.value)?rel.value:null,temps};
}
export function parseWalkForecast595(data,now=Date.now()){
 const times=(Array.isArray(data)?data:[]).map(d=>parseTime(d?.reportDatetime)).filter(x=>validIssued(x,now));if(!times.length)return null;
 const today=dayForecast(data,dayKey(now),now),days=['2026-12-31','2027-01-01'].filter(d=>d>=dayKey(now)).map(d=>dayForecast(data,d,now));if(!today.weather&&!days.some(d=>d.weather||d.temps.length))return null;
 return {issuedAt:stamp(Math.max(...times)),today,days};
}
export function parseWalkObservation595(latest,doc,now=Date.now()){
 const at=parseTime(String(latest||'').trim());if(!Number.isFinite(at)||at>now+5*M||now-at>6*H||!doc||typeof doc!=='object')return null;
 const rows=WALK_STATIONS595.map(s=>{const v=doc[s.code]?.temp;return {...s,temp:Array.isArray(v)&&v[1]===0?amount(v[0],-60,60):null};});if(!rows.some(r=>r.temp!==null))return null;return {observedAt:stamp(at),rows};
}
async function read595(url,limit=2097152,mode='json'){
 const p=await fetch(url,{headers:{accept:mode==='text'?'text/plain':'application/json'},redirect:'manual',signal:AbortSignal.timeout(7000)});if(!p.ok||!p.body||Number(p.headers.get('content-length')||0)>limit)throw Error('weather fetch');
 const reader=p.body.getReader(),d=new TextDecoder();let n=0,out='';try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>limit){await reader.cancel();throw Error('weather size');}out+=d.decode(value,{stream:true});}}finally{reader.releaseLock();}out+=d.decode();return mode==='text'?out:JSON.parse(out);
}
async function collectObservation595(now,read=read595){
 const latest=await read(WALK_WEATHER_SOURCES595.latest,200,'text'),at=parseTime(latest.trim());if(!Number.isFinite(at)||at>now+5*M||now-at>6*H)return null;
 const path=new Date(at+9*H).toISOString().slice(0,19).replace(/[-:T]/g,'');
 return parseWalkObservation595(latest,await read('https://www.jma.go.jp/bosai/amedas/data/map/'+path+'.json'),now);
}
const response595=(d,ttl)=>new Response(JSON.stringify(d),{headers:{'content-type':'application/json; charset=utf-8','cache-control':'public, max-age='+ttl}});
export function makeWalkingWeather812(){
 const weatherGate812=makeSnapshotGate780({leaseMs:22000,waitSteps:[100,200,400,800,1200,1800,2500,2500]});
 return async function walkingWeather595(request,now=Date.now(),{read=read595,cache=()=>caches.default}={}){
 if(request.method!=='GET')return new Response(null,{status:405});
 if(now>=END)return response595({status:'ended',checkedAt:now,sources:WALK_WEATHER_SOURCES595},300);
 const key=new Request(new URL('/__cache/walk-weather-595',request.url)),prevKey=new Request(new URL('/__cache/walk-weather-last595',request.url));
 const usable=d=>d&&['ok','partial','unavailable'].includes(d.status)&&Number.isSafeInteger(d.checkedAt)&&now-d.checkedAt>=0&&now-d.checkedAt<(d.status==='ok'?300000:60000);
 const unavailable=()=>({status:'unavailable',checkedAt:now,forecast:null,observation:null,refreshSeconds:60,sources:WALK_WEATHER_SOURCES595});
 const d=await weatherGate812({usable,fallback:()=>unavailable(),refresh:async memo=>{
  try{const r=await cache().match(key);if(r){const d=await r.json();if(usable(d))return d;}}catch{}
  let prior=memo;
  try{const p=await cache().match(prevKey);if(p){const d=await p.json();if(!prior||d.checkedAt>prior.checkedAt)prior=d;}}catch{}
  const [f,o]=await Promise.all([read(WALK_WEATHER_SOURCES595.forecast,200000).then(d=>parseWalkForecast595(d,now)).catch(()=>null),collectObservation595(now,read).catch(()=>null)]);
  const forecast=f||((now-Date.parse(prior?.forecast?.issuedAt)<=36*H)?prior.forecast:null),observation=o||((now-Date.parse(prior?.observation?.observedAt)<=6*H)?prior.observation:null);
  const forecastStale=!!forecast&&(!f||now-Date.parse(forecast.issuedAt)>18*H),observationStale=!!observation&&(!o||now-Date.parse(observation.observedAt)>30*M);
  const d={status:forecast&&observation&&!forecastStale&&!observationStale?'ok':forecast||observation?'partial':'unavailable',checkedAt:now,forecast:forecast?{...forecast,today:forecast.today?.date===dayKey(now)?forecast.today:null,days:(forecast.days||[]).filter(x=>x.date>=dayKey(now)),stale:forecastStale}:null,observation:observation?{...observation,stale:observationStale}:null,refreshSeconds:300,sources:WALK_WEATHER_SOURCES595};
  try{if(f||o)await cache().put(prevKey,response595(d,21600));await cache().put(key,response595(d,d.status==='ok'?300:60));}catch{}return d;
 }});
 return response595(d,60);
}
}
export const walkingWeather595=makeWalkingWeather812();
