'use strict';
// Adapter contract for independently verified official listing observations.
// These fields are our normalized input format, NOT a documented Kick API schema.
const SOURCE='https://kick.com/events/browse/upcoming',ALL='https://kick.com/events',TTL=60*60*1000;
const safeText=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v)?v.trim():null;
const slug=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/.test(v)?v:null;
const time=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:null;
function validateListing(snapshot,now=Date.now()){
 if(!Number.isFinite(now)||!snapshot||snapshot.schema!==1||![SOURCE,ALL].includes(snapshot.source)||!Number.isSafeInteger(snapshot.checkedAt)||snapshot.checkedAt>now||now-snapshot.checkedAt>TTL||snapshot.verified!==true||!Array.isArray(snapshot.events)||snapshot.events.length>200)return null;
 const ids=new Set(),events=[];
 for(const e of snapshot.events){
  const id=safeText(e?.id,150),title=safeText(e?.title,250),host=slug(e?.organizerSlug),phase=e?.phase;
  if(!id||ids.has(id)||!title||!host||!['upcoming','live','ended','unknown'].includes(phase))return null;
  const startsAt=e.startsAt==null?null:time(e.startsAt),endsAt=e.endsAt==null?null:time(e.endsAt);
  if((e.startsAt!=null&&startsAt===null)||(e.endsAt!=null&&endsAt===null)||(startsAt!==null&&endsAt!==null&&startsAt>=endsAt))return null;
  const language=e.language==null?null:typeof e.language==='string'&&/^[a-z]{2,3}(?:-[A-Za-z]{2,8})?$/.test(e.language)?e.language:null;
  if(e.language!=null&&!language)return null;
  const participants=e.participants==null?null:e.participants;
  if(participants!==null&&(!Array.isArray(participants)||participants.length>200||participants.some(p=>!slug(p))||new Set(participants).size!==participants.length))return null;
  // Organizer is not evidence that a channel is currently live.
  ids.add(id);events.push({id,title,organizerSlug:host,phase,startsAt,endsAt,language,participants:participants===null?null:[...participants]});
 }
 return {schema:1,source:snapshot.source,checkedAt:snapshot.checkedAt,events};
}
function reconcileListing(previous,snapshot,now=Date.now()){
 const valid=validateListing(snapshot,now);
 if(valid&&(!previous||!Number.isFinite(previous.checkedAt)||valid.checkedAt>=previous.checkedAt))return {...valid,status:'observed'};
 if(previous&&Number.isFinite(previous.checkedAt)&&previous.checkedAt<=now&&now-previous.checkedAt<=TTL&&Array.isArray(previous.events))return {...previous,status:'stale'};
 return {schema:1,source:SOURCE,checkedAt:null,events:[],status:'unavailable'};
}
function channelEvents(listing,channel,now=Date.now()){
 if(!slug(channel)||listing?.status!=='observed'||!Number.isFinite(listing.checkedAt)||listing.checkedAt>now||now-listing.checkedAt>TTL)return [];
 return listing.events.filter(e=>e.phase==='upcoming'||e.phase==='live').filter(e=>e.organizerSlug===channel||e.participants?.includes(channel)).map(e=>({id:e.id,title:e.title,phase:e.phase,role:e.organizerSlug===channel?'organizer':'participant',startsAt:e.startsAt,endsAt:e.endsAt,source:listing.source}));
}
// Live association uses explicit channel evidence from the official event detail,
// never just the organizer or participant roster. The adapter input is normalized
// by a trusted operator/collector, not an undocumented Kick API response.
const LIVE_SOURCE='https://kick.com/events/browse/live',LIVE_TTL=120000;
function liveEventLinks(snapshot,frame,now=Date.now()){
 if(!Number.isFinite(now)||snapshot?.schema!==1||snapshot.source!==LIVE_SOURCE||snapshot.verified!==true||!Number.isSafeInteger(snapshot.checkedAt)||snapshot.checkedAt>now||now-snapshot.checkedAt>LIVE_TTL||!Array.isArray(snapshot.events)||snapshot.events.length>200)return [];
 const at=typeof frame?.fetchedAt==='number'?frame.fetchedAt:Date.parse(frame?.fetchedAt||'');
 if(frame?.source!=='Kick公式API'||frame.stale===true||frame.fallback||frame.status==='error'||frame.status==='unavailable'||!Number.isFinite(at)||at>now||now-at>LIVE_TTL||!Array.isArray(frame.entries)||frame.entries.length>100)return [];
 const events=[],ids=new Set();
 for(const e of snapshot.events){
  const id=safeText(e?.id,150),title=safeText(e?.title,250),host=slug(e?.organizerSlug);
  if(!id||ids.has(id)||!title||!host||e.phase!=='live'||typeof e.url!=='string'||!/^https:\/\/kick\.com\/events\/[a-z0-9_-]{1,180}$/i.test(e.url)||!Array.isArray(e.liveChannels)||e.liveChannels.length>200||e.liveChannels.some(s=>!slug(s))||new Set(e.liveChannels).size!==e.liveChannels.length)return [];
  ids.add(id);events.push({id,title,host,url:e.url,liveChannels:new Set(e.liveChannels)});
 }
 const duplicate=new Set(),seen=new Set();
 for(const row of frame.entries){if(!slug(row?.id))continue;if(seen.has(row.id))duplicate.add(row.id);seen.add(row.id);}
 const out=[];
 for(const row of frame.entries){
  const start=typeof row?.startedAt==='number'?row.startedAt:Date.parse(row?.startedAt||'');
  if(!slug(row?.id)||duplicate.has(row.id)||row.stale===true||!Number.isSafeInteger(row.viewers)||row.viewers<0||!Number.isFinite(start)||start>Math.min(at,snapshot.checkedAt))continue;
  const links=events.filter(e=>e.liveChannels.has(row.id)).map(e=>({id:e.id,title:e.title,url:e.url,role:e.host===row.id?'organizer':'participant',checkedAt:snapshot.checkedAt,expiresAt:Math.min(at,snapshot.checkedAt)+LIVE_TTL}));
  if(links.length)out.push({channel:row.id,events:links});
 }
 return out;
}
function attachLiveEventLinks(frame,raw,now=Date.now()){
 if(!Array.isArray(frame?.entries))return frame;
 let snapshot=null;
 if(typeof raw==='string'&&raw.length<=262144)try{snapshot=JSON.parse(raw);}catch{}
 const index=new Map(liveEventLinks(snapshot,frame,now).map(x=>[x.channel,x.events]));
 return {...frame,entries:frame.entries.map(row=>{if(!row||typeof row!=='object')return row;const {kickLiveEvents,...rest}=row;const links=index.get(row.id);return links?{...rest,kickLiveEvents:links}:rest;})};
}
module.exports={SOURCE,ALL,LIVE_SOURCE,validateListing,reconcileListing,channelEvents,liveEventLinks,attachLiveEventLinks};
