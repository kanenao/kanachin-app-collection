import {webVideoFeature,featurePeople} from './web-tv-video-feature.mjs';
// KANACHIN TV independent web schedule. Same 15-minute clock as OBS, no media ingest.
const slots=[['news','ニュース',360],['weather','全国天気予報',240],['ranking','AI配信情報・ランキング',180],['bulletins','防災情報',120]];
const clean=(v,max)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f<>]/u.test(v)?v.trim():'';
export function webStationSchedule(now,feature=false,minutes=null){
 let plan=feature?[['news','ニュース',240],['weather','全国天気予報',240],['ranking','AI配信情報・ランキング',180],['video-feature','人物別動画特集',120],['bulletins','防災情報',120]]:slots;
 if(minutes)plan=plan.map(([kind,title,seconds])=>[kind,title,Number.isSafeInteger(minutes[kind])&&minutes[kind]>=1&&minutes[kind]<=60?minutes[kind]*60:seconds]);
 const period=plan.reduce((n,p)=>n+p[2]*1000,0),base=Math.floor((now+32400000)/period)*period-32400000, rows=[];
 for(let cycle=0;cycle<5;cycle++){let from=base+cycle*period;for(const [kind,title,seconds] of plan){const to=from+seconds*1000;rows.push({kind,title,from,to});from=to;}}
 const schedule=rows.filter(p=>p.to>now).slice(0,16);return {current:schedule[0],next:schedule[1],schedule};
}
export function parseWebQuake(rows,now){
 if(!Array.isArray(rows)||rows.length>3000)throw Error('quake schema');
 const latest=new Map(), levels=['1','2','3','4','5-','5+','6-','6+','7'];
 for(const r of rows){const at=Date.parse(r?.rdt);if(!/^\d{14}$/.test(r?.eid||'')||!Number.isFinite(at)||at>now||now-at>=900000)continue;
 if(!['震度速報','震源・震度情報','各地の震度に関する情報','震源・震度に関する情報'].includes(r.ttl)&&r.ift!=='取消')continue;
 const old=latest.get(r.eid);if(!old||at>old.at||(at===old.at&&r.ift==='取消'))latest.set(r.eid,{r,at});}
 const result=[];
 for(const {r,at} of latest.values()){const level=levels.indexOf(r.maxi)+1,origin=Date.parse(r.at),ttl=level>=5?900000:300000;
 if(r.ift==='取消'||!level||!Number.isFinite(origin)||origin>at||now-origin>=1800000||now-at>=ttl)continue;
 result.push({id:r.eid,region:clean(r.anm,80)||'震源未発表',intensity:r.maxi.replace('-','弱').replace('+','強'),level,occurredAt:origin,reportedAt:at,expiresAt:Math.min(at+ttl,origin+1800000),magnitude:/^\d{1,2}(?:\.\d)?$/.test(r.mag||'')?r.mag:null});}
 return result.sort((a,b)=>Number(b.level>=5)-Number(a.level>=5)||b.reportedAt-a.reportedAt||a.id.localeCompare(b.id))[0]||null;
}
// Same fixed initial RSS source as the OBS plugin. Display headlines only.
const newsFeed='https://www.nhk.or.jp/rss/news/cat0.xml';
export function parseWebNews(xml,now){
 if(typeof xml!=='string'||xml.length>524288||/<!DOCTYPE|<!ENTITY/i.test(xml)||!/<rss(?:\s|>)/i.test(xml)||!/<\/rss\s*>/i.test(xml)||!/<channel(?:\s|>)/i.test(xml))throw Error('rss schema');
 const seen=new Set(),items=[];
 const field=(item,tag)=>item.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+tag+'\\s*>','i'))?.[1]?.trim()||'';
 for(const m of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item\s*>/gi)){
  if(items.length>=30)break;
  const raw=field(m[1],'title'),publishedAt=Date.parse(field(m[1],'pubDate'));
  if(!Number.isSafeInteger(publishedAt)||publishedAt>now||now-publishedAt>=86400000)continue;
  const decoded=raw.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/,'$1').replace(/&(amp|lt|gt|quot|apos|#\d{1,7}|#x[0-9a-f]{1,6});/gi,(all,k)=>{
   const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};k=k.toLowerCase();if(Object.hasOwn(named,k))return named[k];
   const n=k.startsWith('#x')?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'\u0000';
  });
  const title=clean(decoded,200);if(!title||seen.has(title))continue;
  seen.add(title);items.push({title,publishedAt});
 }
 return items.sort((a,b)=>b.publishedAt-a.publishedAt);
}
async function boundedText(fetcher,url,ttl,max=2097152){
 const r=await fetcher(url,{signal:AbortSignal.timeout(6000),redirect:'error',cf:{cacheEverything:true,cacheTtl:ttl}});
 if(!r.ok||!r.body)throw Error('feed');
 const reader=r.body.getReader(),decoder=new TextDecoder();let size=0,body='';
 try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw Error('size');body+=decoder.decode(value,{stream:true});}return body+decoder.decode();}finally{await reader.cancel().catch(()=>{});}
}
async function boundedJson(fetcher,url,ttl,max){return JSON.parse(await boundedText(fetcher,url,ttl,max));}
export async function webQuakeState({clock=Date.now,fetcher=globalThis.fetch}={}){
 try{return {quakeHealthy:true,quake:parseWebQuake(await boundedJson(fetcher,'https://www.jma.go.jp/bosai/quake/data/list.json',60),clock())};}
 catch{return {quakeHealthy:false,quake:null};}
}
const regions=[['札幌','016000','016010'],['仙台','040000','040010'],['東京','130000','130010'],['新潟','150000','150010'],['名古屋','230000','230010'],['大阪','270000','270000'],['広島','340000','340010'],['高松','370000','370000'],['福岡','400000','400010'],['沖縄本島','471000','471010']];
export function parseWebWeather(data,code,now){
 const report=data?.[0],issuedAt=Date.parse(report?.reportDatetime);
 if(!Number.isFinite(issuedAt)||issuedAt>now||now-issuedAt>=86400000)return null;
 for(const s of Array.isArray(report.timeSeries)?report.timeSeries:[]){const area=Array.isArray(s?.areas)?s.areas.find(a=>a?.area?.code===code):null,weather=clean(area?.weathers?.[0],120),targetAt=Date.parse(s.timeDefines?.[0]);if(weather&&Number.isFinite(targetAt)&&Math.abs(targetAt-now)<86400000)return {weather,issuedAt,targetAt};}
 return null;
}
export async function webStationState({clock=Date.now,fetcher=globalThis.fetch,env={}}={}){
 const feature=env.WEB_TV_FEATURE_ENABLED==='1'&&featurePeople(env.WEB_TV_FEATURE_PEOPLE).length>0;
 const start=clock(),planned=webStationSchedule(start,feature,env.TV_ADMIN_PROGRAM_MINUTES);let quake=null,quakeHealthy=false;
 const weatherTask=planned.current.kind==='weather'?Promise.all(regions.map(async([name,office,code])=>{try{return {name,...parseWebWeather(await boundedJson(fetcher,'https://www.jma.go.jp/bosai/forecast/data/forecast/'+office+'.json',1800,524288),code,clock())};}catch{return {name};}})):Promise.resolve([]);
 const quakeTask=webQuakeState({clock,fetcher}).then(state=>{quake=state.quake;quakeHealthy=state.quakeHealthy;});
 const newsTask=planned.current.kind==='news'?boundedText(fetcher,newsFeed,300,524288).then(xml=>({newsHealthy:true,news:parseWebNews(xml,clock())})).catch(()=>({newsHealthy:false,news:[]})):Promise.resolve({newsHealthy:null,news:[]});
 const featureTask=planned.current.kind==='video-feature'?webVideoFeature({env,clock,fetcher}).catch(()=>({status:'unavailable',items:[]})):Promise.resolve(null);
 const [weather,,newsState,videoFeature]=await Promise.all([weatherTask,quakeTask,newsTask,featureTask]);const now=clock();if(quake&&quake.expiresAt<=now)quake=null;
 return {schema:1,status:'ok',mode:'web',observedAt:now,expiresAt:now+45000,...webStationSchedule(now,feature,env.TV_ADMIN_PROGRAM_MINUTES),quake,quakeHealthy,weather,...newsState,videoFeature:quakeHealthy&&!quake?videoFeature:null};
}
