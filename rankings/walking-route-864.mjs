import {walkingFeed418,WALK_TEAM439,WALK_START418,WALK_END418} from './kick-walking-418.mjs';

// The two public progress counters on the organizer's page. No map coordinates,
// markers, viewer data or device location are requested or stored.
const selectors=['div.absolute.bottom-4.right-4','div.absolute.bottom-1.right-1'];
const day=86400000, budget=500000, reserve=24000;
const active=(feed,now)=>now>=WALK_START418&&now<WALK_END418&&!['finished','canceled','stopped'].includes(feed.latest?.stage);
const valid=r=>r?.kind==='official-event-distance-display'&&r.source===WALK_TEAM439&&
 Number.isSafeInteger(r.checkedAt)&&r.checkedAt>=WALK_START418&&r.checkedAt<WALK_END418&&
 r.totalTenths===759&&Number.isInteger(r.coveredTenths)&&r.coveredTenths>=0&&r.coveredTenths<=759&&
 Number.isInteger(r.percentTenths)&&r.percentTenths>=0&&r.percentTenths<=1000&&
 Math.abs(r.coveredTenths/759*1000-r.percentTenths)<2;
export function readDistance864(doc,now){
 const groups=Array.isArray(doc)?doc:doc?.success!==false&&doc?.result;
 if(!Array.isArray(groups)||groups.length>2)return null;
 let found=null;
 for(const group of groups){
  if(!selectors.includes(group?.selector)||!Array.isArray(group.results)||group.results.length>6)return null;
  for(const item of group.results){
   if(typeof item?.text!=='string'||item.text.length>160)continue;
   const s=item.text.replace(/\s+/g,'');
   const m=/^(?:進んだ距離)?(\d{1,2}(?:\.\d)?)(?:km)?\/75\.9km\(?(\d{1,3}(?:\.\d)?)%\)?$/i.exec(s);
   if(!m)continue;
   const r={kind:'official-event-distance-display',source:WALK_TEAM439,coveredTenths:Math.round(Number(m[1])*10),
     totalTenths:759,percentTenths:Math.round(Number(m[2])*10),checkedAt:now};
   if(!valid(r)||found&&(r.coveredTenths!==found.coveredTenths||r.percentTenths!==found.percentTenths))return null;
   found=r;
  }
 }
 return found;
}
// A downward correction is accepted only after two independent, matching official readings.
export function reconcileDistance889(last,reading,pending=null){
 if(!valid(reading)||reading.checkedAt<=Number(last?.checkedAt||0))return {reading:null,pending:null,error:'older'};
 if(valid(last)&&reading.coveredTenths<last.coveredTenths){
  if(reading.coveredTenths===0)return {reading:null,pending:null,error:'older'};
  if(valid(pending)&&pending.coveredTenths===reading.coveredTenths&&pending.checkedAt>last.checkedAt&&reading.checkedAt-pending.checkedAt>=60000&&reading.checkedAt-pending.checkedAt<=1800000)return {reading:{...reading,correctedFromTenths:last.coveredTenths},pending:null,error:null};
  return {reading:null,pending:reading,error:'correction-pending'};
 }
 if(valid(last)&&reading.coveredTenths===last.coveredTenths&&Number.isSafeInteger(last.correctedFromTenths))reading={...reading,correctedFromTenths:last.correctedFromTenths};
 return {reading,pending:null,error:null};
}
export function distanceHistory889(old,reading){
 const rows=(Array.isArray(old)?old:[]).filter(valid).slice(0,59);
 if(!valid(reading)||rows[0]?.coveredTenths===reading.coveredTenths&&rows[0]?.correctedFromTenths===reading.correctedFromTenths)return rows;
 return [reading,...rows].slice(0,60);
}
async function collect(ctx,env,old,started){
 let used=reserve,reading=null,error='unavailable';
 try{
  const response=await env.WALK_BROWSER.quickAction('scrape',{
   url:WALK_TEAM439,elements:selectors.map(selector=>({selector})),
   rejectResourceTypes:['font','image','media'],gotoOptions:{waitUntil:'domcontentloaded',timeout:9500},
   waitForSelector:{selector:selectors[0]+' .text-kicker-green',timeout:8000},waitForTimeout:650
  });
  const ms=Number(response.headers.get('x-browser-ms-used'));
  used=Number.isFinite(ms)&&ms>0?Math.max(250,Math.ceil(ms)):Math.max(1500,Date.now()-started);
  if(response.ok){
   reading=readDistance864(await response.json(),Date.now());
   error=reading?null:'counter';
  }else error=response.status===429?'limited':'upstream';
 }catch{}
 const now=Date.now(),last=old.last;
 // Do not replace verified data with loading zero or an unconfirmed downward revision.
 let pending=old.pending||null;if(reading){const result=reconcileDistance889(last,reading,pending);reading=result.reading;pending=result.pending;error=result.error;}
 const history=distanceHistory889(distanceHistory889(old.history,last),reading);
 const failed=reading?0:Math.min((old.failed||0)+1,5);
 const spent=(old.spent||0)+used,remaining=Math.max(1,budget-spent-reserve);
 const windowLeft=Math.max(0,Math.min((old.day+1)*day,WALK_END418)-now);
 const spacing=Math.ceil(windowLeft*Math.max(800,used)/remaining);
 const next=now+Math.max(60000,Math.min(day,spacing),failed?60000*2**failed:0);
 await ctx.storage.put('route864',{last:reading||last||null,pending,history,day:old.day,spent,failed,next,attempt:started,error});
}

// Single shared collector for both pages and the cron. The viewer never waits for rendering.
export async function routeCounter864(ctx,env,now=Date.now()){
 const feed=walkingFeed418(now),today=Math.floor(now/day);
 let state=await ctx.storage.get('route864')||{};
 if(state.day!==today)state={day:today,last:state.last||null,history:state.history||[],spent:0,next:Math.max((state.attempt||0)+60000,0)};
 const open=active(feed,now)&&env.WALK_ROUTE_PAUSE!=='1';
 if(open&&env.WALK_BROWSER?.quickAction&&now>=state.next&&state.spent+reserve<=budget){
  await ctx.storage.put('route864',{...state,attempt:now,next:now+90000,spent:state.spent+reserve});
  ctx.waitUntil(collect(ctx,env,state,now));
 }
 return {last:state.last||null,history:(Array.isArray(state.history)?state.history:[]).filter(valid).slice(0,60),status:!open?'paused':!env.WALK_BROWSER?.quickAction?'unavailable':
  state.spent+reserve>budget?'limited':state.error||(!state.last?'pending':'ok'),next:state.next||0};
}
const sample864={
 kind:'official-event-distance-display',source:WALK_TEAM439,coveredTenths:159,totalTenths:759,percentTenths:209,
 checkedAt:Date.parse('2026-12-31T16:51:00+09:00'),snapshot:true
};
export function applyRoute864(feed,record,now=Date.now()){
 const last=record?.last,d=feed.distanceProgress;
 const fresh=valid(last)&&last.checkedAt<=now&&last.checkedAt>=sample864.checkedAt;
 const best=fresh?last:now>=sample864.checkedAt?sample864:null;
 const use=best&&(!d||best.checkedAt>=d.checkedAt&&best.coveredTenths>=d.coveredTenths);
 return {...feed,distanceProgress:use?best:d,officialDistanceProgress:fresh?last:null,distanceHistory:(Array.isArray(record?.history)?record.history:[]).filter(x=>valid(x)&&x.checkedAt<=now).slice(0,60),routeSync864:{
  status:!active(feed,now)?'paused':!use||!fresh?'reference':record.status==='ok'&&now-best.checkedAt<600000?'ok':'previous',
  next:Number.isSafeInteger(record?.next)?record.next:0
 }};
}
let memo=null;
export async function routeFeed864(ctx,now=Date.now()){
 const feed=walkingFeed418(now);
 if(now<WALK_START418)return feed;
 try{
  if(!memo||now<memo.at||now-memo.at>=4500){
   const ns=ctx.exports.RankingLiveHub,hub=ns.get(ns.idFromName('walk-route-2026-v1'));
   const read=hub.fetch('https://internal/route-counter-864').then(r=>r.ok?r.json():null).catch(()=>null);
   memo={at:now,read};
  }
  const record=await Promise.race([memo.read,new Promise(resolve=>setTimeout(()=>resolve(null),1400))]);
  return applyRoute864(feed,record,now);
 }catch{return applyRoute864(feed,null,now);}
}
