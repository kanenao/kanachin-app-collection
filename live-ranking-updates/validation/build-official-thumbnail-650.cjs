'use strict';
/* Build a candidate from an existing immutable home bundle; no network or stable manifest edits. */
const fs=require('node:fs');
const input=process.argv[2],output=process.argv[3],version=process.argv[4]||'1.3.1';
const b=JSON.parse(fs.readFileSync(input,'utf8')),prior=b.version;
if(!/^1\.\d+\.\d+$/.test(prior)||!/^1\.\d+\.\d+$/.test(version)||prior===version)throw Error('version');
const once=(s,a,z)=>{if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,160));return s.replace(a,()=>z);};
const warmOld="const frameCollector167=require('./details.cjs').createBackgroundFrames167();\\nasync function warmImages(){if(process.env.RANKING_OFFLINE_TEST==='1')return 2000;return frameCollector167.run(snapshot,relay,require('./image-relay.cjs').nicoPreviewUrl148);}\\n";
const warmNew="const warmImages=require('./image-relay.cjs').createWarmOfficial650(()=>snapshot,relay,()=>module.exports.busy228||process.env.RANKING_OFFLINE_TEST==='1');\\n";
let details=b.files['details.cjs'];details=once(details,warmOld,warmNew);
let img=b.files['image-relay.cjs'];
const before='return {type,body,source:url};';
img=once(img,before,'return {type,body,source:url,observedAt:Date.now()};');
const sourceHelpers=`
// No stream fallback: official still image candidates only. The Kick JPEG is
// recognized only by exact matching the existing verified current-slot helper.
function kickVerifiedStill650(row,source){
 if(typeof source!=='string'||!row||row.held===true||row.stale===true||row.live===false||row.isLive===false)return false;
 try{const u=new URL(source),verified=require('./thumbnails.cjs').kickVerifiedJpeg152(row);
  return u.protocol==='https:'&&u.hostname==='web.kick.com'&&!u.username&&!u.password&&!u.port&&!u.hash&&Array.isArray(verified)&&verified.length===1&&verified[0]===u.href;
 }catch{return false;}
}
function officialHistoryCandidate650(kind,row){
 if(!row||row.held===true||row.stale===true||row.live===false||row.isLive===false)return '';
 const urls=[row.thumbnail,...(Array.isArray(row.thumbnailCandidates)?row.thumbnailCandidates:[]),...(Array.isArray(row.programThumbnails)?row.programThumbnails:[])].filter(x=>typeof x==='string');
 if(kind==='niconico')return urls.find(x=>historyNicoSource438(row,x)==='live-screenshot')||urls.find(x=>historyNicoSource438(row,x)==='official-channel-thumbnail')||'';
 if(kind!=='kick')return '';
 return urls.find(x=>kickVerifiedStill650(row,x))||kickPreviewUrl153(row)||'';
}
module.exports.officialHistoryCandidate650=officialHistoryCandidate650;
module.exports.kickVerifiedStill650=kickVerifiedStill650;
function createWarmOfficial650(snapshotRead,relay,busy,clock=Date.now,random=Math.random){
 const attempts=new Map();let running=false;
 return async()=>{if(busy())return 10000;if(running)return 2000;running=true;try{const snapshot=snapshotRead(),now=clock(),all=[],seen=new Set();
  for(const kind of ['niconico','kick']){if(snapshot[kind+'Stale']!==false)continue;
   for(const row of (snapshot[kind]||[]).slice(0,100)){if(!row||row.held===true||row.stale===true||row.live===false||row.isLive===false)continue;const value=row.startedAt,started=typeof value==='number'?(value<1e12?value*1000:value):Date.parse(value);
    if(!Number.isFinite(started)||started<=0||started>now||!relay.officialHistoryCandidate650(kind,row))continue;const key=kind+'|'+row.id+'|'+started;if(seen.has(key))continue;seen.add(key);const last=attempts.get(key)||0;if(now<last||now-last>=60000)all.push({kind,row,key,last});
   }
  }
  for(const [key,last] of attempts)if(!seen.has(key)&&now-last>180000)attempts.delete(key);
  while(attempts.size>250)attempts.delete(attempts.keys().next().value);
  all.sort((a,b)=>a.last-b.last||a.key.localeCompare(b.key));const batch=all.slice(0,3);
  for(const x of batch){attempts.delete(x.key);attempts.set(x.key,now);}
  await Promise.allSettled(batch.map(x=>relay.getOfficialHistory650(x.kind,x.row)));return batch.length?1500+Math.floor(random()*250):2000;
 }finally{running=false;}};
}
module.exports.createWarmOfficial650=createWarmOfficial650;

`;
const patch=`
source0+=${JSON.stringify(sourceHelpers)};
const officialGet650="async function get(kind,row,preview=false){if(preview&&!['niconico','kick'].includes(kind))return null;const url=preview?(kind==='kick'?kickPreviewUrl153(row):nicoPreviewUrl148(row)):'';if(preview&&!url)return null;const urls=preview?[url]:kind==='niconico'?nicoChannelDisplay128(row,rowCandidates(kind,row)):rowCandidates(kind,row);";
if(source0.split(officialGet650).length!==2)throw Error('still get anchor');
source0=source0.replace(officialGet650,()=>"async function get(kind,row,preview=false,officialOnly=false){if(preview&&!['niconico','kick'].includes(kind))return null;const url=officialOnly?officialHistoryCandidate650(kind,row):preview?(kind==='kick'?kickPreviewUrl153(row):nicoPreviewUrl148(row)):'';if((preview||officialOnly)&&!url)return null;const urls=preview||officialOnly?[url]:kind==='niconico'?nicoChannelDisplay128(row,rowCandidates(kind,row)):rowCandidates(kind,row);");
const fallback650="const fallback=!preview&&kind==='niconico'&&row.thumbnailFallback===true";
if(source0.split(fallback650).length!==2)throw Error('still fallback anchor');
source0=source0.replace(fallback650,()=>"const fallback=!preview&&!officialOnly&&kind==='niconico'&&row.thumbnailFallback===true");
const publicGet650="},respond};}";
if(source0.split(publicGet650).length!==2)throw Error('still export anchor');
source0=source0.replace(publicGet650,()=>"},getOfficialHistory650:async(kind,row)=>{const result=await get(kind,row,false,true);if(result&&officialHistoryCandidate650(kind,row)===result.source)saveThumbHistory438(kind,row,result);return result;},officialHistoryCandidate650,respond};}");
const kind650="const staticImage=typeof result?.source==='string'&&kickPreviewUrl153({...row,thumbnail:result.source,thumbnailCandidates:[]});return thumbHistory175.add(kind,row,staticImage?{...result,sourceKind:'official-live-thumbnail'}:result);";
if(source0.split(kind650).length!==2)throw Error('still source anchor');
source0=source0.replace(kind650,()=>"const staticImage=typeof result?.source==='string'&&(kickVerifiedStill650(row,result.source)||kickPreviewUrl153({...row,thumbnail:result.source,thumbnailCandidates:[]}));return thumbHistory175.add(kind,row,staticImage?{...result,sourceKind:'official-live-thumbnail'}:result,Number.isSafeInteger(result?.observedAt)?result.observedAt:undefined);");
const nico650="sourceKind==='live-screenshot'?'official-live-thumbnail':sourceKind}):false;";
if(source0.split(nico650).length!==2)throw Error('still timestamp anchor');
source0=source0.replace(nico650,()=>"sourceKind==='live-screenshot'?'official-live-thumbnail':sourceKind},Number.isSafeInteger(result?.observedAt)?result.observedAt:undefined):false;");
const ttl650="return preview?(success?2800:6000):(success?120000:60000);";
if(source0.split(ttl650).length!==2)throw Error('still TTL anchor');
source0=source0.replace(ttl650,()=>"return preview?(success?2800:6000):success&&(kind==='niconico'&&historyNicoSource438(row,result?.source)==='official-channel-thumbnail'||kind==='kick'&&kickVerifiedStill650(row,result?.source))?60000:(success?120000:60000);");
`;
img=once(img,'module._compile(source0,__filename);',patch+'\nmodule._compile(source0,__filename);');
b.files['details.cjs']=details;b.files['image-relay.cjs']=img;
b.version=version;for(const k of Object.keys(b.files))b.files[k]=b.files[k].replaceAll(prior,version);
for(const [k,v] of Object.entries(b.files))if(typeof v!=='string'||Buffer.byteLength(v)>512*1024)throw Error('updater file cap '+k);
fs.writeFileSync(output,JSON.stringify(b)+'\n');
