// All fixture I/O is a local service binding. Never reaches public services.
import {makeViewerComments812} from '../rankings/viewer-comments-353.mjs';
import {makeWatchCreatorLive812} from '../rankings/watch-creator-741.mjs';
import {makeWalkingWeather812} from '../rankings/walking-weather-595.mjs';
const comments=makeViewerComments812(),creator=makeWatchCreatorLive812(),weather=makeWalkingWeather812();
const json=(x,status=200,cc='no-store')=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json','cache-control':cc}});
// Service binding handles are supplied per request, never cached.
export default {async fetch(request,env){
 const url=new URL(request.url),now=Date.now(),send=(kind,id)=>env.FIXTURE.fetch('https://fixture.internal/'+kind+'?id='+encodeURIComponent(id));
 if(url.pathname==='/api/viewer-comments')return comments(request,{
  cache:caches.default,lookup:async(id,p)=>{const r=await send('lookup',p+'|'+id);if(r.status===429)throw Error('rate-limited');return r.json();},
  sessions:async()=>{throw Error('fallback must not run');},comments:async session=>{const r=await send('comment',session.id);if(r.status===429)throw Error('rate-limited');return r.json();}
 },now);
 if(url.pathname==='/api/watch-creator-live')return creator(request,{cache:caches.default,json,read:async raw=>{const r=await send('creator',new URL(raw).pathname.split('/').at(-1));if(r.status===429)throw Error('HTTP 429');return r.text();}},now);
 if(url.pathname==='/api/kick-walking-weather')return weather(request,Date.parse('2026-12-31T12:10:00+09:00'),{read:async(raw,limit,mode)=>{const r=await send('weather',raw);return mode==='text'?r.text():r.json();}});
 return new Response(null,{status:404});
}};
