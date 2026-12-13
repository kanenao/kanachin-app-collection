// KANACHIN TV independent web schedule. Same 15-minute clock as OBS, no media ingest.
const slots=[['news','ニュース',360],['weather','全国天気予報',240],['ranking','AI配信情報・ランキング',180],['bulletins','防災情報',120]];
const clean=(v,max)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f<>]/u.test(v)?v.trim():'';
export function webStationSchedule(now){
 const base=Math.floor(now/900000)*900000, rows=[];
 for(let cycle=0;cycle<4;cycle++){let from=base+cycle*900000;for(const [kind,title,seconds] of slots){const to=from+seconds*1000;rows.push({kind,title,from,to});from=to;}}
 const schedule=rows.filter(p=>p.to>now);return {current:schedule[0],next:schedule[1],schedule};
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
async function boundedJson(fetcher,url,ttl,max=2097152){
 const r=await fetcher(url,{signal:AbortSignal.timeout(6000),redirect:'error',cf:{cacheEverything:true,cacheTtl:ttl}});
 if(!r.ok||!r.body)throw Error('feed');
 const reader=r.body.getReader(),decoder=new TextDecoder();let size=0,body='';
 try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw Error('size');body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}finally{await reader.cancel().catch(()=>{});}
}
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
export async function webStationState({clock=Date.now,fetcher=globalThis.fetch}={}){
 const start=clock(),planned=webStationSchedule(start);let quake=null,quakeHealthy=false;
 const weatherTask=planned.current.kind==='weather'?Promise.all(regions.map(async([name,office,code])=>{try{return {name,...parseWebWeather(await boundedJson(fetcher,'https://www.jma.go.jp/bosai/forecast/data/forecast/'+office+'.json',1800,524288),code,clock())};}catch{return {name};}})):Promise.resolve([]);
 const quakeTask=webQuakeState({clock,fetcher}).then(state=>{quake=state.quake;quakeHealthy=state.quakeHealthy;});
 const [weather]=await Promise.all([weatherTask,quakeTask]);const now=clock();if(quake&&quake.expiresAt<=now)quake=null;
 return {schema:1,status:'ok',mode:'web',observedAt:now,expiresAt:now+45000,...webStationSchedule(now),quake,quakeHealthy,weather};
}
