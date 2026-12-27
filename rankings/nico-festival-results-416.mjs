// Officially confirmed results only (text or supplied official result screenshot). No music, streams, viewer-chat estimates or invented winners.
import { AWARD_NOMINATIONS389, AWARD_CATEGORIES412 } from './award-nominations.mjs';
export const FESTIVAL_ID416='lv351700250';
export const FESTIVAL_WATCH416='https://live.nicovideo.jp/watch/'+FESTIVAL_ID416;
export const FESTIVAL_START416=Date.parse('2026-12-27T12:00:00+09:00');
export const FESTIVAL_END416=Date.parse('2026-12-27T19:00:00+09:00');
export const FESTIVAL_COVER416='https://listing-thumbnail.live.nicovideo.jp?image=prod-lv351700250/thumbnail_1793333540770.png&w=640&h=360&v=1793333540770';
// Fill these only when an official text source or provided official results screen explicitly confirms the result.
// round 1–25, winner red/white/draw, points (winner points if stated), optional redPoints/whitePoints,
// source official URL, confirmedAt ISO date or millisecond timestamp. Null means not published.
export const KOUHAKU_RESULTS416=[
 {round:1,winner:'white',points:1,redPercent:25,whitePercent:75,sourceKind:'provided-broadcast-screen',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T12:22:39+09:00'},
 {round:2,winner:'white',points:1,redPercent:43.1,whitePercent:56.9,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T12:32:45.473+09:00'},
 {round:3,winner:'red',points:1,redPercent:57.6,whitePercent:42.4,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T12:46:36.701+09:00'},
 {round:4,winner:'white',points:1,redPercent:35.2,whitePercent:64.8,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T12:57:38.685+09:00'},
 {round:5,winner:'red',points:1,redPercent:69.6,whitePercent:30.4,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T13:09:25.953+09:00'},
 {round:6,winner:'red',points:1,redPercent:52.2,whitePercent:47.8,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T13:23:28.071+09:00',verifiedThrough:'2026-12-27T13:33:43+09:00'},
 {round:7,winner:'white',points:1,redPercent:44.7,whitePercent:55.3,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T13:37:59.950+09:00'},
 {round:8,winner:'red',points:1,redPercent:55.1,whitePercent:44.9,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T13:49:54.650+09:00'},
 {round:9,winner:'red',points:1,redPercent:68.4,whitePercent:31.6,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T14:00:39.209+09:00'},
 {round:10,winner:'red',points:1,redPercent:59.2,whitePercent:40.8,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T14:13:57.714+09:00'},
 {round:11,winner:'red',points:1,redPercent:73.1,whitePercent:26.9,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T14:26:08.944+09:00'},
 {round:12,winner:'red',points:1,redPercent:63.2,whitePercent:36.8,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T14:38:04.872+09:00'},
 {round:13,winner:'red',points:1,redPercent:79.4,whitePercent:20.6,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T14:49:32.878+09:00'},
 {round:14,winner:'red',points:1,redPercent:53.9,whitePercent:46.1,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T15:04:35.559+09:00'},
 {round:15,winner:'red',points:1,redPercent:59,whitePercent:41,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:'2026-12-27T15:18:21.835+09:00'}
];
export const KOUHAKU_FINAL416=null;
// Optional confirmed current segment, official text only: kind singing/award/intermission,
// round, team, performer, song, category, recipient, source, confirmedAt, optional endsAt.
export const FESTIVAL_CURRENT416=null;
const validSource=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(['blog.nicovideo.jp','live.nicovideo.jp','site.live.nicovideo.jp','www.nicovideo.jp'].includes(u.hostname)||['x.com','twitter.com'].includes(u.hostname)&&/^\/nicolive_PR\/status\/\d+$/i.test(u.pathname))?u.href:null;}catch{return null;}};
const stamp=v=>Number.isFinite(v)?v:typeof v==='string'?Date.parse(v):NaN;
const text=(v,max=140)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v)?v.trim():null;
const pct=v=>Number.isFinite(v)&&v>=0&&v<=100&&Math.abs(v*10-Math.round(v*10))<1e-8?v:null;
const n=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000?v:null,team=v=>['red','white','draw'].includes(v)?v:null;
function sourceAt(r,now){const at=stamp(r?.confirmedAt);return validSource(r?.source)&&Number.isFinite(at)&&at>=FESTIVAL_START416-3600000&&at<=now+30000?at:null;}
const decode=s=>String(s).replace(/&(?:amp|lt|gt|quot|#39|apos);/g,v=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&apos;':"'"}[v]));
export function festivalSetlist416(html){const rows=[];for(const m of String(html).matchAll(/<tr(?:\s[^>]*)?><th scope="row"><b>(\d+)<\/b><small>[^<]*<\/small><span class="point">(\d+) pt<\/span><\/th><td class="red">([\s\S]*?)<\/td><td class="white">([\s\S]*?)<\/td><\/tr>/g)){const item=t=>{const name=t.match(/class="performer-link411"[^>]*href="https:\/\/www\.nicovideo\.jp\/user\/(\d+)"[^>]*>([^<]*)<\/a>/),song=t.match(/<div class="song">([^<]*)<\/div>/);const img=t.match(/class="performer-avatar412"[\s\S]*?<img src="([^"]+)"/);const icon=img&&/^https:\/\/img\.nicoprofile\.nimg\.jp\/usericon\/(?:\d+\/\d+\.jpg|defaults\/blank\.jpg)$/.test(img[1])?img[1]:null;return name&&song?{id:name[1],name:decode(name[2]),song:decode(song[1]),icon}:null;};const red=item(m[3]),white=item(m[4]),round=Number(m[1]);if(red&&white&&round>=1&&round<=25)rows.push({round,scheduledPoints:Number(m[2]),red,white});}return rows.length===25?rows:[];}
export function festivalFeed416(setlist,now=Date.now(),input={}){
 const rounds=input.rounds??KOUHAKU_RESULTS416,final=input.final===undefined?KOUHAKU_FINAL416:input.final,current=input.current===undefined?FESTIVAL_CURRENT416:input.current,years=input.years??AWARD_NOMINATIONS389,record=years.find(r=>r.year===2026),categories=AWARD_CATEGORIES412.map(r=>r[0]);
 const seen=new Set(),results=[];
 for(const r of Array.isArray(rounds)?rounds:[]){const confirmedAt=sourceAt(r,now),winner=team(r?.winner),round=r?.round;if(!confirmedAt||!winner||!Number.isInteger(round)||round<1||round>25||seen.has(round))continue;seen.add(round);let redPoints=n(r.redPoints),whitePoints=n(r.whitePoints),points=n(r.points);if(redPoints===null&&whitePoints===null&&points!==null&&winner!=='draw'){redPoints=winner==='red'?points:0;whitePoints=winner==='white'?points:0;}if(redPoints===null||whitePoints===null||winner==='red'&&redPoints<whitePoints||winner==='white'&&whitePoints<redPoints||winner==='draw'&&redPoints!==whitePoints){redPoints=null;whitePoints=null;}const rp=pct(r.redPercent),wp=pct(r.whitePercent),validVotes=rp!==null&&wp!==null&&Math.round(rp*10)+Math.round(wp*10)===1000&&(winner==='red'?rp>wp:winner==='white'?wp>rp:rp===wp);results.push({round,winner,redPoints,whitePoints,...(validVotes?{redPercent:rp,whitePercent:wp}:{}),...(['provided-broadcast-screen','official-poll-state'].includes(r.sourceKind)?{sourceKind:r.sourceKind}:{}),source:validSource(r.source),confirmedAt});}
 results.sort((a,b)=>a.round-b.round);const scored=results.filter(r=>r.redPoints!==null&&r.whitePoints!==null),sum={redPoints:scored.reduce((a,r)=>a+r.redPoints,0),whitePoints:scored.reduce((a,r)=>a+r.whitePoints,0),scoredRounds:scored.length};
 let officialFinal=null;const finalAt=sourceAt(final,now);if(finalAt&&team(final.winner)&&n(final.redPoints)!==null&&n(final.whitePoints)!==null&&(final.winner==='red'?final.redPoints>final.whitePoints:final.winner==='white'?final.whitePoints>final.redPoints:final.redPoints===final.whitePoints))officialFinal={winner:final.winner,redPoints:final.redPoints,whitePoints:final.whitePoints,source:validSource(final.source),confirmedAt:finalAt};
 const awards=[];for(const w of Array.isArray(record?.results)?record.results:[]){const category=categories.includes(w.category)?w.category:null,name=text(w.name),source=validSource(w.source);if(!category||!name||!source||awards.some(x=>x.category===category&&x.name===name))continue;const id=/^(?:u)?([1-9]\d{0,14})$/.exec(String(w.id??''))?.[1]??null;const confirmedAt=sourceAt(w,now),frame=w.sourceKind==='official-storyboard-screen'&&source===FESTIVAL_WATCH416&&/^[a-f0-9]{32}$/.test(w.frameId||'')&&confirmedAt>=1798353000000&&confirmedAt<1798356660000?w.frameId:null;awards.push({category,name,source,id,reason:text(w.reason,400),confirmedAt,...(frame?{sourceKind:'official-storyboard-screen',frameId:frame}:{})});}
 let currentSegment=null;const ca=sourceAt(current,now);if(ca&&['singing','award','intermission'].includes(current.kind)){const round=Number.isInteger(current.round)&&current.round>=1&&current.round<=25?current.round:null,performer=text(current.performer),song=text(current.song),category=categories.includes(current.category)?current.category:null,recipient=text(current.recipient);if(current.kind==='intermission'||current.kind==='singing'&&(round||performer)||current.kind==='award'&&(category||recipient))currentSegment={kind:current.kind,round,team:team(current.team),performer,song,category,recipient,source:validSource(current.source),confirmedAt:ca,endsAt:stamp(current.endsAt)>ca?stamp(current.endsAt):null};}
 const lastAt=Math.max(0,...results.map(r=>r.confirmedAt),officialFinal?.confirmedAt||0,...awards.map(a=>a.confirmedAt||0),currentSegment?.confirmedAt||0);
 let nextRound=1;while(seen.has(nextRound))nextRound++;return {status:'ok',id:FESTIVAL_ID416,watch:FESTIVAL_WATCH416,cover:FESTIVAL_COVER416,start:FESTIVAL_START416,end:FESTIVAL_END416,setlist:festivalSetlist416(setlist),results,sum,officialFinal,awards,current:currentSegment,nextRound:nextRound<=25?nextRound:null,lastAt:lastAt||null};
}
// Read only public program metadata from the official watch HTML, never playback or audio/video.
export function festivalBroadcast416(html,now=Date.now()){
 const tag=/<script\b[^>]*\bid=["']embedded-data["'][^>]*>/i.exec(String(html))?.[0],raw=tag&&/\bdata-props=["']([^"']*)["']/i.exec(tag)?.[1];if(!raw)return null;
 try{const p=JSON.parse(decode(raw)).program;if(p?.nicoliveProgramId!==FESTIVAL_ID416)return null;const status=String(p.status||'').toUpperCase(),state=['ON_AIR','ONAIR','LIVE'].includes(status)?'live':['ENDED','CLOSED','FINISHED'].includes(status)?'ended':['RELEASED','RESERVED','BEFORE_OPEN','BEFORE_START','OPENED'].includes(status)?'scheduled':null;if(!state)return null;const count=v=>Number.isSafeInteger(v)&&v>=0?v:null,stats=p.statistics||{};return {state,checkedAt:now,visitors:count(stats.watchCount??stats.visitorCount??stats.viewers),comments:count(stats.commentCount??stats.comments),source:FESTIVAL_WATCH416};}catch{return null;}
}
