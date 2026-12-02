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
 if(!Number.isFinite(now)||snapshot?.schema!==1||![LIVE_SOURCE,SOURCE,ALL].includes(snapshot.source)||snapshot.verified!==true||!Number.isSafeInteger(snapshot.checkedAt)||snapshot.checkedAt>now||now-snapshot.checkedAt>LIVE_TTL||!Array.isArray(snapshot.events)||snapshot.events.length>200)return [];
 const at=typeof frame?.fetchedAt==='number'?frame.fetchedAt:Date.parse(frame?.fetchedAt||'');
 if(frame?.source!=='Kick公式API'||frame.stale===true||frame.fallback||frame.status==='error'||frame.status==='unavailable'||!Number.isFinite(at)||at>now||now-at>LIVE_TTL||!Array.isArray(frame.entries)||frame.entries.length>100)return [];
 const events=[],ids=new Set();
 for(const e of snapshot.events){
  const id=safeText(e?.id,150),title=safeText(e?.title,250),host=slug(e?.organizerSlug);
  if(!id||ids.has(id)||!title||(e.organizerSlug!=null&&!host)||e.phase!=='live'||typeof e.url!=='string'||!/^https:\/\/kick\.com\/events\/[a-z0-9_-]{1,180}$/i.test(e.url)||!Array.isArray(e.liveChannels)||e.liveChannels.length>200||e.liveChannels.some(s=>!slug(s))||new Set(e.liveChannels).size!==e.liveChannels.length)return [];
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

// Read only public event cards from a rendered HTML document. Never execute scripts,
// collect sidebar channels or infer a channel from an aggregate event viewer count.
function extractLiveEventCards(html){
 if(typeof html!=='string'||html.length>6000000||!/<\/html\s*>\s*$/i.test(html))return null;
 const clean=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 const decode=v=>String(v||'').replace(/&(?:amp|quot|apos|lt|gt|nbsp|#39);/g,x=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&lt;':'<','&gt;':'>','&nbsp;':' '})[x]);
 const attr=(tag,key)=>{const m=tag.match(new RegExp('(?:^|\\s)'+key+'\\s*=\\s*(["\\\'])(.*?)\\1','i'));return m?decode(m[2]):'';};
 const plain=v=>decode(v.replace(/<[^>]*>/g,'')).replace(/\s+/g,' ').trim();
 const canonical=[...clean.matchAll(/<link\b[^>]*>/gi)].filter(m=>attr(m[0],'rel')==='canonical').map(m=>attr(m[0],'href'));
 if(canonical.length!==1||![SOURCE,ALL,LIVE_SOURCE].includes(canonical[0]))return null;
 const cards=[],ids=new Set();
 for(const m of clean.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article\s*>/gi)){
  if(!attr(m[1],'class').split(/\s+/).includes('group/live-event'))continue;
  if(m[2].length>200000||/<article\b/i.test(m[2]))return null;
  if(![...m[2].matchAll(/<[^>]+>/g)].some(t=>attr(t[0],'data-testid')==='live-status-dot'))continue;
  const links=[...m[2].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)].map(a=>({href:attr(a[1],'href'),label:attr(a[1],'aria-label'),text:plain(a[2])}));
  const roots=links.filter(a=>/^\/events\/[a-z0-9_-]{1,150}$/.test(a.href)&&safeText(a.text,250));
  if(!roots.length)continue;
  const id=roots[0].href.slice(8),title=roots[0].text;
  if(roots.some(a=>a.href!==roots[0].href)||ids.has(id))return null;
  ids.add(id);
  // Only explicit, named channel links are accepted. Aggregate participant links
  // are not individual live evidence. Multi-channel cards need detail-page evidence.
  const explicit=links.map(a=>{const k=/^\/events\/([a-z0-9_-]{1,150})\?no-embedded-player=1&c=([a-z0-9_-]{1,40})$/.exec(a.href);return k&&k[1]===id&&a.label.toLowerCase()===k[2]&&a.text.toLowerCase()===k[2]?k[2]:null;}).filter(Boolean);
  const channels=[...new Set(explicit)];
  if(channels.length!==1||links.some(a=>/参加チャンネル|participating channels/i.test(a.label+' '+a.text)))continue;
  cards.push({id,title,organizerSlug:null,phase:'live',url:'https://kick.com'+roots[0].href,liveChannels:channels});
 }
 return {source:canonical[0],events:cards};
}
function makeLiveSnapshotFromHtml(html,{observedAt,source,verifiedSource=false}={}){
 // Caller must establish capture time and official origin independently.
 // A saved export is not fresh simply because it is parsed now.
 if(verifiedSource!==true||!Number.isSafeInteger(observedAt)||observedAt<0)return null;
 const parsed=extractLiveEventCards(html);
 if(!parsed||parsed.source!==source)return null;
 return {schema:1,source,verified:true,checkedAt:observedAt,events:parsed.events};
}
module.exports={SOURCE,ALL,LIVE_SOURCE,validateListing,reconcileListing,channelEvents,liveEventLinks,attachLiveEventLinks,extractLiveEventCards,makeLiveSnapshotFromHtml};

// Automatic read-only observation of the official live listing. A JS-only shell,
// challenge or empty/unrecognized markup is unavailable, not proof of no events.
function createLiveListingCollector(readHtml,clock=Date.now){
 let saved=null,next=0,pending=null,stage='unavailable';
 return {
  status(){return {stage,checkedAt:saved?.checkedAt??null,events:saved&&clock()-saved.checkedAt<LIVE_TTL?saved.events.length:0};},
  async read(){
   const now=clock();
   if(pending)return pending;
   if(now<next)return saved&&now-saved.checkedAt<LIVE_TTL?JSON.stringify(saved):null;
   pending=(async()=>{
    try{
     const html=await readHtml(LIVE_SOURCE);
     const at=clock(),snapshot=makeLiveSnapshotFromHtml(html,{source:LIVE_SOURCE,verifiedSource:true,observedAt:at});
     if(!snapshot||!snapshot.events.length)throw Error('unrecognized or empty official event listing');
     saved=snapshot;next=at+60000;stage='observed';return JSON.stringify(saved);
    }catch{
     saved=null;next=clock()+180000;stage='unavailable';return null;
    }finally{pending=null;}
   })();
   return pending;
  }
 };
}
module.exports.createLiveListingCollector=createLiveListingCollector;
