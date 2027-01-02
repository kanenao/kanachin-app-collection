import {withSiteCopyright916} from './rankings/site-copyright-916.mjs';
import {kickProgramState774,nicoProgramState774} from './rankings/watch-program-state-774.mjs';
import {kickFrameNames720,kickDirectoryNames720,kickNameRow720,exactKickAlias720,verifiedKickName720,kickGiftNames720} from "./rankings/kick-display-names-720.mjs";
import {exactSisikuQuery838,sisikuSearchResult838,sisikuRecordsResult838} from "./rankings/kick-sisiku-profile-838.mjs";
import boardHtml600 from "./rankings/board-600.html";
import {boardDeployment643,boardDiagnostic673} from "./rankings/board-deployment-643.mjs";
import {jmaEarthquakeResponse622} from "./rankings/jma-earthquake-622.mjs";
import {legacyNotice622,legacyRedirect622} from "./rankings/legacy-retirement-622.mjs";
import kickArchive496 from "./rankings/kick-program-archive-496.html";
import {nicoEpg408} from "./rankings/nico-epg-408.mjs";
import {kickWatchLive929} from "./rankings/kick-watch-live-929.mjs";
import {GAME_SCORE_ARTICLE395,parseOfficialGameScores395} from './rankings/nico-game-scoreboards.mjs';
import {fetchNicoAchievements321,validAchievementUser321,validAchievementPage321} from './rankings/nico-achievements-321.mjs';
import {relayReporter320,reporterPublic321,sealAgent321,openAgent321} from "./rankings/reporter-home-320.mjs";
import {ARCHIVE_SCOPES308,validLegacyCursor308,legacyArchivePage308,homeArchiveUrl308} from "./rankings/home-archive-relay.mjs";
import {saveCreatorDirectory307,migrateCreatorDirectory307,searchCreatorDirectory307,validSearchCursor307,eventDirectoryRows307} from "./rankings/creator-search.mjs";
import creatorSearchHtml307 from "./rankings/creator-search.html";
import {listenerGiftQuery375,listenerGiftPublic375,listenerGiftDetailPublic377} from "./rankings/listener-gifts-public.mjs";
import {annualBounds627,annualSupportPublic627} from "./rankings/annual-support-627.mjs";
import {annualRankingQuery130,annualRankingPublic130} from "./rankings/annual-ranking-130.mjs";
import {historicalGiftBatch304,dailyGiftRecords304,giftSummaryRecords304,saveGiftDetails304,readGiftDetails304,validGiftDetailCursor304,validGiftKind304} from "./rankings/creator-gift-archive.mjs";
import {collectCreatorGifts302,saveCreatorGifts302,readCreatorGifts302,validGiftCursor302} from "./rankings/creator-gifts.mjs";
import {extraPrograms,savePrograms,restorePrograms} from "./rankings/ai-backup.mjs";
import {migrateViewerArchive297,saveViewerArchive297,readViewerArchive297,validViewerQuery297} from "./rankings/kick-viewer-archive.mjs";
import {readCreatorInsights294} from "./rankings/creator-insights.mjs";
import {dailyRanks293,saveDailyRanks293,readDailyRanks293,validDailyCursor293,jstDay293} from "./rankings/creator-daily.mjs";
import creatorHtml292 from "./rankings/creator.html";
import kouhakuSetlist404 from "./rankings/kouhaku-2026-setlist.html";
import awardPageHtml412 from "./rankings/nico-award-2026.html";
import nicoGiftEncyclopedia412 from "./rankings/nico-gift-encyclopedia.html";
import {creatorAwardPage389,awardNominationPage412,combinedFestival413,AWARD_NOMINATIONS389} from "./rankings/award-nominations.mjs";
import {festivalFeed416,festivalBroadcast416,FESTIVAL_START416,FESTIVAL_END416,FESTIVAL_WATCH416,KOUHAKU_RESULTS416,KOUHAKU_FINAL416,FESTIVAL_CURRENT416} from "./rankings/nico-festival-results-416.mjs";
import {FESTIVAL_NEWS418,officialFestivalLines418,parseFestivalBulletins418,mergeFestivalBulletins418} from "./rankings/nico-festival-bulletins-418.mjs";
import {festivalPage416 as festivalPage448} from "./rankings/nico-festival-client-416.mjs";
import {initialPoll430,scanFestivalPoll430,officialAwardPollResults462} from './rankings/nico-festival-polls-430.mjs';
let festivalTextPending418=null,festivalPollPending430=null;
async function festivalOfficialPoll430(request,now,ctx){
 try{const ns=ctx?.exports?.RankingLiveHub;if(ns){const hub=ns.get(ns.idFromName('festival-official-poll-20261227'));const resp=await hub.fetch(new Request('https://internal/festival-poll-432'));if(resp.ok){const d=await resp.json();if(Number.isFinite(d?.cursor)&&Array.isArray(d.rounds))return d;}}}catch{}
 const key=new Request(new URL('/__cache/nico-festival-official-poll-430',request.url));let prior=initialPoll430();try{const hit=await caches.default.match(key);if(hit){const d=await hit.json();if(Number.isFinite(d?.cursor)&&Array.isArray(d.rounds))prior=d;}}catch{}
 if(now<FESTIVAL_START416||now>FESTIVAL_END416+60000||now-(prior.lastAttempt||0)<20000)return prior;
 if(!festivalPollPending430)festivalPollPending430=(async()=>{let next;try{next=await scanFestivalPoll430({fetchBounded,publicNicoDetail,nicoFetchNoRedirect,watchStartRequest,activityFields,activityFrames,activityFeedUrl},prior,KOUHAKU_RESULTS416,now);}catch{next={...prior,lastAttempt:now,status:'unavailable'};}try{await caches.default.put(key,json(next,200,'public,max-age=86400'));}catch{}return next;})().finally(()=>{festivalPollPending430=null;});
 if(ctx?.waitUntil){ctx.waitUntil(festivalPollPending430);return prior;}return await festivalPollPending430;
}
async function festivalOfficialText418(request,now,ctx){
 const key=new Request(new URL('/__cache/nico-festival-public-text-418',request.url));let prior=null;try{const hit=await caches.default.match(key);if(hit)prior=await hit.json();}catch{}
 const awardWindow=now>=FESTIVAL_START416+3.4*3600000&&now<=FESTIVAL_START416+4.7*3600000;
 if(prior&&Number.isFinite(prior.lastAttempt)&&now-prior.lastAttempt>=0&&now-prior.lastAttempt<(prior.status==='ok'?(awardWindow?30000:60000):120000))return prior;
 if(!festivalTextPending418)festivalTextPending418=(async()=>{
  const sources=[FESTIVAL_WATCH416,FESTIVAL_NEWS418],settled=await Promise.all(sources.map(async source=>{try{const html=await fetchBounded(source,{headers:{accept:'text/html'}},1600000),lines=officialFestivalLines418(html,source);return {parsed:lines?parseFestivalBulletins418(lines,source,kouhakuSetlist404,Date.now()):null,broadcast:source===FESTIVAL_WATCH416?festivalBroadcast416(html,Date.now()):null};}catch{return {parsed:null,broadcast:null};}}));
  const parsed=settled.map(x=>x.parsed),next=mergeFestivalBulletins418(prior,parsed,Date.now());next.status=parsed.some(Boolean)?'ok':'unavailable';next.broadcast=settled[0].broadcast||prior?.broadcast||null;try{await caches.default.put(key,json(next,200,'public,max-age=86400'));}catch{}return next;
 })().finally(()=>{festivalTextPending418=null;});
 if(ctx?.waitUntil){ctx.waitUntil(festivalTextPending418);return prior||{status:'waiting',rounds:[],awards:[]};}
 return await festivalTextPending418;
}
function augmentedFestivalFeed418(now,t,poll){
 const rounds=new Map(KOUHAKU_RESULTS416.map(r=>[r.round,r]));for(const r of t?.rounds||[])if(!rounds.has(r.round))rounds.set(r.round,r);for(const r of poll?.rounds||[])if(!rounds.has(r.round))rounds.set(r.round,r);
 const years=AWARD_NOMINATIONS389.map(y=>{if(y.year!==2026)return y;const results=[...(y.results||[])],seen=new Set(results.map(x=>x.category+'|'+x.name));for(const a of t?.awards||[]){const k=a.category+'|'+a.name;if(!seen.has(k)){seen.add(k);results.push(a);}}return {...y,results};});
 const prior=FESTIVAL_CURRENT416,latest=t?.current,at=x=>typeof x?.confirmedAt==='number'?x.confirmedAt:Date.parse(x?.confirmedAt||'');return festivalFeed416(kouhakuSetlist404,now,{rounds:[...rounds.values()],years,final:KOUHAKU_FINAL416||t?.final||null,current:!prior||at(latest)>at(prior)?latest||null:prior});
}

import {parseNicoLiveCounts417,NICO_COUNTS_SOURCE417} from "./rankings/nico-live-counts-417.mjs";
import {walkingFeed418,WALK_START418,WALK_END418} from "./rankings/kick-walking-418.mjs";
import {routeCounter864,routeFeed864} from "./rankings/walking-route-864.mjs";
import {walkingWeather595} from "./rankings/walking-weather-595.mjs";
import {nationalWeather634} from "./rankings/national-weather-634.mjs";
import walkingPage439 from "./rankings/kick-walking-2026.html";
import {walkingTvHtml753} from "./rankings/walking-tv-753.mjs";
import {walkingChatRoute,walkingChatInternal,walkingChatAlarm,walkingTempChatHtml} from "./rankings/walking-event-chat-2026.mjs";
let walkingTvCache753=null;
import {makeWalkingLive724} from "./rankings/kick-walking-live-724.mjs";
const getWalkingLive724=makeWalkingLive724();
let nicoCountsPending417=null;
async function nicoCounts417(request){const key=new Request(new URL("/__cache/nico-live-counts-417",request.url));try{const hit=await caches.default.match(key);if(hit)return await hit.json();}catch{}if(!nicoCountsPending417){nicoCountsPending417=(async()=>{let data;try{data=parseNicoLiveCounts417(await fetchBounded(NICO_COUNTS_SOURCE417,{headers:{accept:"text/html"}},1500000));}catch{}if(!data)data={status:"unavailable",entries:[]};try{await caches.default.put(key,json(data,200,data.status==="ok"?"public,max-age=15":"public,max-age=30"));}catch{}return data;})().finally(()=>{nicoCountsPending417=null;});}return await nicoCountsPending417;}
// Optional broadcast counts refresh separately; official vote/award feed never waits for this upstream.
let festivalCountsPending437=null;
async function festivalCounts437(request,now,ctx){
 const key=new Request(new URL('/__cache/nico-festival-counts-437',request.url));let prior=null;try{const hit=await caches.default.match(key);if(hit)prior=await hit.json();}catch{}
 if(prior&&Number.isFinite(prior.lastAttempt)&&now-prior.lastAttempt<20000)return prior.data;
 if(!festivalCountsPending437)festivalCountsPending437=(async()=>{let next=prior?.data||null;try{const data=await nicoCounts417(request);if(data?.status==='ok')next=data;}catch{}try{await caches.default.put(key,json({lastAttempt:Date.now(),data:next},200,'public,max-age=180'));}catch{}return next;})().finally(()=>{festivalCountsPending437=null;});
 if(ctx?.waitUntil){ctx.waitUntil(festivalCountsPending437);return prior?.data||null;}return await festivalCountsPending437;
}
import thumbHistoryPage324 from "./rankings/thumb-history-page-324.html";
import {createKickBansReference515} from "./rankings/kickbans-reference-515.mjs";
const kickBansReference515=createKickBansReference515();
import {validCreator292,validCreatorCursor292,creatorObservation292,saveCreatorObservations292,readCreatorRecords292,matchOfficialRanks299,nicoOfficialHistory292,kickOfficialHistory292} from "./rankings/creator-history.mjs";
import {kickObservationInput,nextKickObservations,publicKickObservations,saveKickArchive288,migrateKickArchive288,readKickArchive288,validArchiveCursor288,departureRequests288,verifyDepartures288,saveGrowthArchive289,migrateGrowthArchive289,readGrowthArchive289,validGrowthCursor289,recentRaidEvidence290,saveRaidFollowups290} from "./rankings/kick-observations.mjs";
import {kickFollowersResponse} from "./rankings/kick-followers.mjs";
import {teamRosterResponse,legacyTeamReference538} from "./rankings/kick-team-roster.mjs";
import {creatorCrossResponse552} from "./rankings/creator-cross-links-552.mjs";
import reportHtml from "./rankings/live-reporter-auto-330.html";
import { agentRoute, reportRoute, reportStore, reportSessions } from "./rankings/live-reporter.mjs";
import {publicEvidence520} from "./rankings/editorial-evidence-520.mjs";
import { reportComments } from "./rankings/report-comments.mjs";
import { giftAuthorRoute358, giftAuthorProfilePage359,giftAuthorProfile358 } from "./rankings/gift-authors-358.mjs";
import { viewerComments353 } from "./rankings/viewer-comments-353.mjs";
import { nicoViewerMeta748,kickViewerMeta748 } from "./rankings/viewer-meta-748.mjs";
import { editorialCommentSample551, editorialCommentMemory551, safeEditorialThumb551, validateEditorialComment551 } from './rankings/editorial-references-551.mjs';
import { viewerEmbed355 } from "./rankings/viewer-embed-355.mjs";
import {nicoNativeRoute934} from "./rankings/nico-native-player-934.mjs";
import { refresh729, wireStorage729, source729 } from "./rankings/auto-news-729.mjs";
import { EDITORIAL_PAUSED803, pausedEditorialRoute803, pauseDeskPayload803 } from "./rankings/editorial-pause-803.mjs";
import { sampleDesk, dispatchDesk, updateDesk } from "./rankings/ai-desk.mjs";
import { reviewedAiRoute } from "./rankings/reviewed-ai.mjs";
import rankingNextHtml from "./rankings/next.html";
import rankingV23Html from "./rankings/v23.html";
import {watchStandaloneHtml721,watchEntryRedirect729,watchStandaloneTarget721} from "./rankings/watch-721.mjs";
import {watchPresenceRoute786,watchPresenceInternal786,createWatchPresence786,watchPresenceHtml786} from "./rankings/watch-presence-786.mjs";
import {watchHomeHtml731} from "./rankings/watch-home-731.mjs";
import {watchMultiHtml785} from "./rankings/watch-multi-785.mjs";
import {watchCreatorTarget741,watchCreatorLive741} from "./rankings/watch-creator-741.mjs";
import {sharedChatHomeRequest770,sharedChatHomeAdminHtml770,sharedChatConfigured916,sharedChatBudgetReady924} from "./rankings/tv-shared-chat-home-edge-770.mjs";

import combinedRanking581 from "./rankings/combined-581.html";
import {validKickChatPattern567,validKickChatCoverage588} from "./rankings/kick-chat-pattern-validation-567.mjs";
import {createRankingUiVersion565,withRankingUiVersion565} from "./rankings/ranking-ui-version-565.mjs";
import {rankingReleaseStatus619} from "./rankings/ranking-release-status-619.mjs";
import stableReleaseManifest619 from "./live-ranking-updates/manifest.json";
const rankingUiVersion565=createRankingUiVersion565(rankingV23Html);
import {rankingPathPlatform541,rankingEntryHtml541} from "./rankings/ranking-platform-route-541.mjs";
import rankingAdminHtml from "./rankings/ranking-admin.html";
import {rankingAdminRoute,rankingHeartbeatRoute,rankingAudienceHtml} from "./rankings/ranking-admin.mjs";
import {unifiedAdminPage322} from "./rankings/unified-admin.mjs";
import rankingPageHtml from "./rankings/index.html";
import {publicIndependentEvents625} from "./rankings/independent-event-observations-625.mjs";
import homePageHtml from "./index.html";
import {mergeContinuity691,cachedContinuity691,browserOnlyContinuity691} from "./rankings/ranking-continuity-691.mjs";
import {makeSnapshotGate780} from "./rankings/snapshot-gate-780.mjs";
import {publicHomeHealth680} from "./rankings/home-status-public-680.mjs";
import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";
// Public ranking adapter; Nico parser ported from the existing Nico recorder.
const LIMIT=200;
const MAX_BYTES=6*1024*1024;
const REFRESH_MS=10000;
const DETAIL_REFRESH_MS=30000;

function clean(v,max=240) {
  return String(v??"").replace(/&(?:amp|lt|gt|quot|apos|nbsp);|&#(?:x[0-9a-f]{1,6}|\d{1,7});/gi,entity=>{
    const named={"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&apos;":"'","&nbsp;":" "};
    if (named[entity.toLowerCase()]) return named[entity.toLowerCase()];
    const n=entity[2].toLowerCase()==="x"?parseInt(entity.slice(3,-1),16):Number(entity.slice(2,-1));
    return n>=0&&n<=0x10ffff?String.fromCodePoint(n):"";
  }).replace(/<[^>]*>/g," ").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
}
function liveId(v) {
  const s=String(v??"").trim();
  if (/^lv\d{5,15}$/i.test(s)) return s.toLowerCase();
  try {
    const u=new URL(s,"https://live.nicovideo.jp");
    if(u.protocol!=="https:"||u.hostname!=="live.nicovideo.jp") return "";
    return /^\/watch\/(lv\d{5,15})\/?$/i.exec(u.pathname)?.[1].toLowerCase()||"";
  } catch {return "";}
}
function count(v) {
  if(typeof v!=="number"&&typeof v!=="string") return null;
  const s=String(v).replace(/,/g,"").trim();
  if(!/^\d{1,12}$/.test(s)) return null;
  return Number(s);
}
function time(v) {
  if(v==null||v==="")return "";
  const n=typeof v==="number"||/^\d{10,13}$/.test(String(v))?Number(v):Date.parse(v);
  const ms=n>0&&n<1e12?n*1000:n;
  return Number.isFinite(ms)&&ms>0&&ms<8.64e15?new Date(ms).toISOString():"";
}
function nicoListingThumbnail(value,id){
 if(typeof value!=="string"||!/^lv\d{5,15}$/.test(id))return "";
 try{const u=new URL(value.replaceAll("&amp;","&"),"https://www.chikuwachan.com/live/NCU/");if(u.origin!=="https://www.chikuwachan.com"||u.username||u.password||u.hash||!u.pathname.startsWith("/live/")||!/\.(?:jpe?g|png|webp)$/i.test(u.pathname)||/(?:usericon|user-icon|avatar|profile|badge|logo|\/icons?\/)/i.test(u.pathname))return "";const match=u.pathname.match(/(?:^|[^a-z0-9])(lv\d{5,15})(?![a-z0-9])/i);return match?.[1].toLowerCase()===id?u.href:"";}catch{return "";}
}
function exactWatchImageGroups(html){
 const result=new Map(),safe=String(html||"").replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<!--[\s\S]*?-->/gi,"");
 const attr=(tag,key)=>tag.match(new RegExp("(?:^|\\s)"+key+"\\s*=\\s*([\"'])([\\s\\S]*?)\\1","i"))?.[2]?.replace(/&amp;/g,"&")||"";
 for(const a of safe.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
  const id=/^(?:https:\/\/live\.nicovideo\.jp)?\/watch\/(lv\d{5,15})\/?(?:[?#][^\s]*)?$/i.exec(attr(a[1],"href"))?.[1]?.toLowerCase();if(!id)continue;
  const found=[];
  for(const [tag] of a[2].matchAll(/<img\b[^>]*>/gi)){
   if(/(?:user[-_ ]?icon|channel[-_ ]?icon|avatar|profile|badge|logo|アイコン|site_NC[UF]|cross\.png)/i.test(tag))continue;
   const images=["data-src","data-original","data-lazy-src","src"].map(k=>attr(tag,k)).filter(Boolean);
   if(images.length)found.push(images);
  }
  // A single image element in a matching watch link, not neighboring card art.
  if(found.length!==1)continue;
  const list=result.get(id)||[];
  for(const raw of found[0])if(raw.length<=2048&&!list.includes(raw)&&list.length<6)list.push(raw);
  if(list.length)result.set(id,list);
 }
 return result;
}
function nicoWatchLinkImages(html,id,groups=null){
 const values=(groups||exactWatchImageGroups(html)).get(id)||[];
 return [...new Set(values.map(raw=>{
  const listing=nicoListingThumbnail(raw,id);if(listing)return listing;
  const value=rankingImageUrl(raw);
  if(!value||nicoBrandImage(value))return "";
  const u=new URL(value);
  // CDN artwork attached to the exact program link can have an opaque URL.
  if(!(/(?:^|\.)(?:nimg|simg)\.jp$/i.test(u.hostname)||u.hostname.endsWith(".nicovideo.jp")))return "";
  if(!/(?:^|\.)(?:nimg|simg)\.jp$/i.test(u.hostname)&&!/(?:screenshot|thumbnail|liveimg|live[-_]thumb|\.(?:jpe?g|png|webp|gif|avif)$)/i.test(u.pathname))return "";
  return validatedThumb(value,"nico");
 }).filter(Boolean))].slice(0,6);
}
function nicoListingImageMap(html){
 const images=new Map();
 const groups=exactWatchImageGroups(html);
 for(const id of groups.keys()){const list=nicoWatchLinkImages(html,id,groups);if(list.length)images.set(id,list);}
 for(const [tag] of String(html).matchAll(/<img\b[^>]*>/gi)){
  if(/(?:user[-_ ]?icon|avatar|profile|badge|logo|アイコン)/i.test(tag))continue;
  for(const key of ["data-src","data-original","data-lazy-src","src"]){
   const raw=tag.match(new RegExp("(?:^|\\s)"+key+"\\s*=\\s*([\"'])(.*?)\\1","i"))?.[2];if(!raw)continue;
   const id=raw.match(/(?:^|[^a-z0-9])(lv\d{5,15})(?![a-z0-9])/i)?.[1]?.toLowerCase();if(!id)continue;
   const url=nicoListingThumbnail(raw,id);if(!url)continue;
   if(!images.has(id))images.set(id,[]);const list=images.get(id);if(list.length<4&&!list.includes(url))list.push(url);
  }
 }
 return images;
}
function nicoImageHost(host,path){
 return (host==="www.chikuwachan.com"&&path.startsWith("/live/")&&/(?:^|[^a-z0-9])lv\d{5,15}(?![a-z0-9])/i.test(path)&&/\.(?:jpe?g|png|webp)$/i.test(path))||host==="nimg.jp"||host.endsWith(".nimg.jp")||host==="simg.jp"||host.endsWith(".simg.jp")||((host==="nicovideo.jp"||host.endsWith(".nicovideo.jp"))&&(/(?:screenshot|thumbnail|liveimg|live[-_]thumb)/i.test(path)||/\.(?:jpe?g|png|webp|gif|avif)$/i.test(path)));
}
function nicoChannelOwner(p={},raw={}){
 const s=p.supplier??p.programProvider??p.provider??raw.supplier??raw.programProvider??raw.provider??{};
 const kind=String(p.providerType??s.programProviderType??s.supplierType??s.type??"").toLowerCase();
 if(kind==="user")return "";
 const ids=new Set();
 for(const v of [s.pageUrl,s.url,s.channelPageUrl]){
  if(typeof v!=="string")continue;
  const m=/^https:\/\/ch\.nicovideo\.jp\/ch([1-9]\d{0,14})(?:[/?#]|$)/i.exec(v);
  if(m)ids.add(m[1]);
 }
 const declared=String(s.programProviderId??s.supplierId??s.id??"");
 if(kind==="channel"||ids.size){const m=/^(?:ch)?([1-9]\d{0,14})$/i.exec(declared);if(m)ids.add(m[1]);}
 return ids.size===1?[...ids][0]:"";
}
function exactProgramImage(value,id){
 if(typeof value!=="string"||!/^lv\d{5,15}$/.test(id))return false;
 const path=/^https:\/\/[^/?#]+(\/[^?#]*)/i.exec(value)?.[1]||"";
 return [...path.matchAll(/(?:^|[^a-z0-9])(lv\d{5,15})(?![a-z0-9])/gi)].some(m=>m[1].toLowerCase()===id);
}
function nicoOwnerForHistory(p){
 const s=p?.supplier??p?.programProvider??p?.provider??{};
 const types=[p?.providerType,s.programProviderType,s.supplierType,s.type].filter(v=>typeof v==="string"&&v.trim()).map(v=>v.toLowerCase().trim());
 if(types.some(t=>t==="channel"||t==="official"))return "";
 const id=String(s.programProviderId??s.supplierId??s.id??p?.userId??"");
 if(types.includes("user")&&/^[1-9]\d{0,14}$/.test(id))return id;
 const url=[s.pageUrl,s.url,s.userPageUrl,s.profileUrl].find(v=>typeof v==="string"&&/^https:\/\/(?:www\.)?nicovideo\.jp\/user\/[1-9]\d{0,14}\/?$/.test(v));
 const linked=url?.match(/\/user\/(\d+)/)?.[1]||"";
 return linked&&(!id||linked===id)?linked:"";
}
function nicoHistoryImageItems(payload,id){
 const rows=payload?.data?.programsList;
 if(!Array.isArray(rows))return [];
 const item=rows.find(row=>String(row?.id?.value??row?.id??row?.program?.nicoliveProgramId??row?.program?.id?.value??row?.program?.id??"")===id);
 if(!item)return [];
 const p=item.program??item;
 return [p.thumbnail?.screenshot,item.thumbnail?.screenshot,p.screenshot,item.screenshot,p.thumbnail,item.thumbnail,p.thumbnailUrl,item.thumbnailUrl].filter(Boolean);
}
function rankingImageUrl(value) {
  if(typeof value!=="string"||value.length>2048)return "";
  try{
    const u=new URL(value.startsWith("//")?"https:"+value:value.replaceAll("&amp;","&"),"https://live.nicovideo.jp");
    if(u.protocol!=="https:"||u.username||u.password||u.port||
       !nicoImageHost(u.hostname,u.pathname))return "";
    return u.href;
  }catch{return "";}
}
function firstRankingImage(...values){
  for(const value of values){const url=rankingImageUrl(value);if(url)return url;}
  return "";
}
function points(v){
  if(typeof v==="string"&&/^\d{1,12}$/.test(v))v=Number(v);
  return Number.isSafeInteger(v)&&v>=0&&v<=999999999999?v:null;
}
function readContributionStatistics(data){
  const value=data?.statistics??data?.stats??data??{};
  const adPoints=points(value.adPoints??value.totalAdPoints??value.totalNicoadPoints??data?.totalNicoadPoints??data?.totalAdPoints??data?.adPoints);
  const giftPoints=points(value.giftPoints??value.totalGiftPoints??data?.totalGiftPoints??data?.giftPoints);
  return {adPoints,giftPoints};
}

function programThumbnailCandidates(p={},raw={}){
  const values=[];
  for(const obj of [p,raw]){
    if(!obj||typeof obj!=="object")continue;
    for(const item of [obj.thumbnail?.screenshot?.urlSet,obj.thumbnail?.screenshot?.urls,obj.thumbnail?.screenshot,obj.screenshot?.urlSet,obj.screenshot?.urls,obj.screenshot,obj.thumbnail,obj.thumbnails,obj.thumbnailUrlSet,obj.thumbnailUrls]){
      if(typeof item==="string"){values.push(item);continue;}
      if(!item||typeof item!=="object")continue;
      for(const k of ["large","huge","middle","small","normal","url","uri","src","uri640x360","uri320x180","uri160x90"]){
        const v=item[k];values.push(typeof v==="object"&&v?v.url??v.uri??v.src:v);
      }
    }
    values.push(obj.thumbnailUrl,obj.screenshotUrl);
  }
  return [...new Set(values.map(rankingImageUrl).filter(url=>url&&!/\/(?:usericon|user-icon|icons?)\//i.test(new URL(url).pathname)))].slice(0,8);
}

function nicoProviderKind(p={},raw={}){
 const s=p.programProvider??p.provider??p.supplier??raw.programProvider??raw.provider??raw.supplier??{};
 const kinds=[p.providerType,s.programProviderType,s.supplierType,s.type].filter(v=>typeof v==="string").map(v=>v.toLowerCase().trim());
 if(kinds.some(v=>v==="channel"||v==="official"))return "channel";
 if([s.pageUrl,s.url,s.channelPageUrl].some(v=>typeof v==="string"&&/^https:\/\/ch\.nicovideo\.jp\//i.test(v)))return "channel";
 if(kinds.includes("user")||[s.pageUrl,s.url,s.userPageUrl].some(v=>typeof v==="string"&&/^https:\/\/(?:www\.)?nicovideo\.jp\/user\/\d+(?:[/?#]|$)/i.test(v)))return "user";
 return "";
}
function nicoDefaultArtwork(value){
 return typeof value==="string"&&/(?:^|[\/_-])(?:default|no[-_]?image|no[-_]?thumbnail|placeholder|dummy|fallback|initial|blank)(?:[\/_.?-]|$)|\/(?:usericon|user-icon|channelicon|channel-icon|profile|avatar|icons?)\/|\/nicochannel\/material\/design\/|\/channel\/(?:icon|logo)\/|\/comch\/channel-icon\//i.test(value);
}
function nicoBrandImage(value){return nicoDefaultArtwork(value);}
function nicoPageMeta(html,key){
 for(const [tag] of String(html).matchAll(/<meta\b[^>]*>/gi)){
  const name=tag.match(/\s(?:property|name)\s*=\s*(["'])(.*?)\1/i)?.[2];
  if(name?.toLowerCase()!==key)continue;
  const value=tag.match(/\scontent\s*=\s*(["'])(.*?)\1/i)?.[2];
  if(value)return value.replaceAll("&amp;","&");
 }
 return "";
}
function nicoMetaImageValues(html,id,matched){
 const page=nicoPageMeta(html,"og:url");
 const exact=/^https:\/\/live\.nicovideo\.jp\/watch\/(lv\d{5,15})\/?(?:[?#][^\s]*)?$/i.exec(page)?.[1]?.toLowerCase();
 if((page&&exact!==id)||(!matched&&exact!==id))return [];
 return ["og:image:secure_url","og:image","twitter:image"].map(key=>nicoPageMeta(html,key)).filter(Boolean);
}
function nicoPosterForProgram(html,id,matched){
 const page=nicoPageMeta(html,"og:url");
 const exact=/^https:\/\/live\.nicovideo\.jp\/watch\/(lv\d{5,15})\/?(?:[?#][^\s]*)?$/i.exec(page)?.[1]?.toLowerCase();
 if((page&&exact!==id)||(!matched&&exact!==id))return "";
 return nicoPageMeta(html,"og:image");
}
function nicoProgramImageFields(p={}){
 return [p.thumbnail?.screenshot,p.screenshot,p.programThumbnail,p.programThumbnailUrl,p.thumbnail,p.thumbnailUrl,p.thumbnailUrlSet,p.thumbnailUrls,p.thumbnails,p.screenshotUrl,p.thumbnail?.url,p.thumbnail?.uri,p.thumbnail?.src,p.thumbnail?.urlSet,p.thumbnail?.urls,p.programIcon,p.programIconUrl,p.icon,p.iconUrl].filter(Boolean);
}
function nicoSupplierImageFields(p={},raw={}){
 const out=[];
 for(const s of [p.supplier,p.programProvider,p.provider,raw.supplier,raw.programProvider,raw.provider]){
  if(s&&typeof s==="object")out.push(s.icon,s.iconUrl,s.icons,s.thumbnail,s.thumbnailUrl,s.profileImage,s.profileImageUrl,s.logo,s.logoUrl);
 }
 return out.filter(Boolean);
}
function nicoProgramThumbnails(p={},raw={}){
 const brand=new Set(imageCandidates(...nicoSupplierImageFields(p,raw)).map(rankingImageUrl).filter(Boolean));
 return [...new Set(imageCandidates(...nicoProgramImageFields(p),...programThumbnailCandidates(p,{})).map(rankingImageUrl).filter(url=>url&&!brand.has(url)&&!nicoBrandImage(url)))].slice(0,8);
}

function contributionFromRecords(...records){
 const result={advertising:null,gift:null};
 for(const r of records){
  if(!r||typeof r!=="object")continue;
  for(const s of [r.statistics,r.stats,r]){
   if(!s||typeof s!=="object")continue;
   for(const [key,aliases] of [["advertising",["adPoints","totalAdPoints","totalNicoadPoints","advertisingPoint","advertisementPoint","nicoadPoint"]],["gift",["giftPoints","totalGiftPoints","giftPoint","totalGiftPoint"]]]){
    if(result[key]!==null)continue;
    for(const field of aliases){
     let v=s[field];if(typeof v==="string"&&/^\d{1,12}$/.test(v))v=Number(v);
     if(Number.isSafeInteger(v)&&v>=0&&v<=999999999999){result[key]=v;break;}
    }
   }
  }
 }
 return result;
}
function officialRankingSupplement(rows,source){
 const lookup=new Map((source?.rows||[]).map(r=>[r.liveId,r]));
 const coverage={status:source?.reason||"取得済み",matched:0,advertising:0,gift:0};
 for(const row of rows){
  const official=lookup.get(row.liveId);if(!official)continue;
  coverage.matched++;
  for(const key of ["advertising","gift"]){
   const v=official[key];if(!Number.isSafeInteger(v)||v<0)continue;
   coverage[key]++;
   if(row[key]==null){row[key]=v;row[key+"Source"]="ニコ生公式ランキング";}
  }
 }
 return coverage;
}
function jsonRow(raw) {
  if(!raw||typeof raw!=="object"||Array.isArray(raw)) return null;
  const p=raw.program&&typeof raw.program==="object"?raw.program:raw;
  const id=liveId(p.liveId??p.programId??p.nicoliveProgramId??p.contentId??p.id?.value??p.id??p.watchPageUrl??p.watchUrl??raw.id?.value??raw.id);
  const title=clean(p.title??p.programTitle);
  if(!id||!title)return null;
  const status=String(p.schedule?.status??p.liveStatus??p.status??"").toUpperCase();
  if(status&&!["ON_AIR","ONAIR","LIVE","ON AIR"].includes(status))return null;
  if(p.isOnAir===false)return null;
  const provider=p.programProvider??p.provider??p.supplier??raw.programProvider??raw.provider??raw.supplier??{};
  const statistics=p.statistics??p.stats??raw.statistics??raw.stats??{};
  const providerType=String(provider.programProviderType??provider.supplierType??provider.type??"").trim().toLowerCase();
  const numeric=String(provider.id??p.userId??"").trim();
  // Official-format providers include programProviderId and a provider type.
  // Keep the legacy untyped numeric-ID format for ranking lists only.
  // A named channel must never be treated as a user.
  const hasIdentityLink=[provider.url,provider.pageUrl,provider.userPageUrl,provider.profileUrl].some(v=>typeof v==="string"&&v);
  const broadcasterId=providerType||hasIdentityLink?officialSupplierUserId(provider):
    /^\d{1,15}$/.test(numeric)?numeric:"";
  return {liveId:id,title,name:clean(provider.name??p.broadcasterName??p.providerName,80),
    broadcasterId,channelOwner:nicoChannelOwner(p,raw),providerKind:nicoProviderKind(p,raw),programKind:['user','official','channel'].includes(providerType)?providerType:(['user','official','channel'].includes(p.providerType)?p.providerType:undefined),programThumbnails:nicoProgramThumbnails(p,raw),historyOwner:nicoOwnerForHistory({...p,supplier:provider}),profileUrl:nicoProfile({...p,supplier:provider}),
    startedAt:time(p.schedule?.beginTime??p.beginTime??p.beginAt??p.startTime??p.startedAt),
    iconUrl:firstRankingImage(provider.icon,provider.iconUrl,provider.icons?.large,provider.icons?.small,provider.icon?.large,provider.icon?.small,provider.thumbnailUrl),
    thumbnailUrl:programThumbnailCandidates(p,raw)[0]||"",thumbnailCandidates:programThumbnailCandidates(p,raw),
    visitors:count(statistics.watchCount??statistics.visitorCount??p.watchCount??p.visitorCount??p.viewCounter),
    comments:count(statistics.commentCount??p.commentCount??p.commentCounter),
    ...contributionFromRecords(p,raw)};
}
function labeledNicoMetrics(block){
 const text=String(block).replace(/<a\b[^>]*>[\s\S]*?<\/a\s*>/gi," ").replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/\s+/g," ").trim();
 const metric=(label)=>{const re=new RegExp("(?:"+label+")\\s*[:：]?\\s*(\\d{1,3}(?:,\\d{3})+|\\d{1,12})(?![\\d,])","gu");const vals=[...text.matchAll(re)].map(m=>Number(m[1].replace(/,/g,"")));return vals.length===1&&Number.isSafeInteger(vals[0])?vals[0]:null;};
 const durations=[...text.matchAll(/(?:^|\s)((?:\d+日\s*)?(?:\d+時間\s*)?\d+分)(?=\s|$)/g)];
 return {visitors:metric("👨‍👨‍👦(?:‍👦)?|来場者(?:数)?"),comments:metric("💬|コメント(?:数)?"),gift:metric("🎁|ギフト(?:ポイント|pt)?"),advertising:metric("ニコニ広告(?:ポイント|pt)?|広告(?:ポイント|pt)"),duration:durations.length===1?durations[0][1].replace(/\s+/g,""):""};
}
function publicActive10m(raw){
 const s=String(raw||"").replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;|&#xA0;/gi," ").replace(/[\s\u3000]+/g," ").trim();
 const m=[...s.matchAll(/(?:^|\s)アクティブ(?:人数)?\s*(?:[（(](?:直近)?10分[）)])?\s*[:：]?\s*(\d{1,3}(?:,\d{3})+|\d{1,12})\s*人\s*(?:[/／]\s*10\s*分)(?=\s|$)/g)];
 return m.length===1?Number(m[0][1].replace(/,/g,"")):null;
}
function parseNicoPublicMetrics(text){
 const s=String(text).replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;|&#xA0;/gi," ").replace(/[\s\u3000]+/g," ").trim();
 const value=(label,unit)=>{const re=new RegExp("(?:^|\\s)"+label+"\\s*[:：]?\\s*([0-9][0-9,]{0,15})\\s*"+unit+"(?=\\s|$)","gi");const a=[...s.matchAll(re)].map(m=>Number(m[1].replace(/,/g,"")));return a.length===1&&Number.isSafeInteger(a[0])&&a[0]>=0&&a[0]<=999999999999?a[0]:null;};
 return {advertising:value("(?:ニコニ)?広告(?:\\s*(?:累計|ポイント|pt))?","(?:pt|ポイント)"),gift:value("ギフト(?:\\s*(?:累計|ポイント|pt)|（累計pt）)?","(?:pt|ポイント)"),active10m:publicActive10m(s)??value("アクティブ(?:人数)?(?:\\s*[（(]10分[）)])?","人\\s*[/／]\\s*10\\s*分")??value("アクティブ(?:人数)?\\s*[（(](?:直近)?10分[）)]","人")};
}
function nicoProfilePath(url){
 if(typeof url!=="string")return "";
 const m=/^https:\/\/(?:www\.)?nicovideo\.jp\/user\/([1-9]\d{0,14})\/?(?:[?#][^\s]*)?$/i.exec(url.trim());
 return m?"https://www.nicovideo.jp/user/"+m[1]:"";
}
function nicoProfile(p){
 const s=p?.supplier??p?.programProvider??p?.provider??{};
 const type=String(s.programProviderType??s.supplierType??s.type??p?.providerType??"").toLowerCase();
 if(type&&type!=="user")return "";
 const paths=[...new Set([s.pageUrl,s.url,s.userPageUrl,s.profileUrl].map(nicoProfilePath).filter(Boolean))];
 const id=String(s.programProviderId??s.supplierId??s.id??"");
 const numeric=/^[1-9]\d{0,14}$/.test(id)?"https://www.nicovideo.jp/user/"+id:"";
 if(paths.length>1||(paths.length===1&&numeric&&paths[0]!==numeric))return "";
 return paths[0]||(type==="user"?numeric:"");
}
function parseNicoRanCards(html){
 if(typeof html!=="string"||html.length>6*1024*1024)return [];
 const safe=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<!--[\s\S]*?-->/gi,"");
 const anchors=[...safe.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)].map(a=>{const href=a[1].match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2]||"";return {id:/^(?:https:\/\/live\.nicovideo\.jp)?\/watch\/(lv\d{5,15})\/?(?:[?#][^\s]*)?$/i.exec(href)?.[1].toLowerCase(),viewer:/^(?:https:\/\/nico-ran\.stream)?\/?viewer\.html\?lv=(lv\d{5,15})(?:&[^"']*)?$/i.exec(href)?.[1].toLowerCase(),start:a.index,end:a.index+a[0].length,raw:a[2],href};});
 const rows=[],seen=new Set();
 const plain=s=>s.replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/\s+/g," ").trim();
 for(let i=0;i<anchors.length&&rows.length<200;i++){
  const a=anchors[i];if(!a.viewer||seen.has(a.viewer))continue;
  // A card's viewer link must match its immediately preceding watch link.
  // Event and top-three cards have no comment-viewer link and cannot contribute.
  let title=null;for(let j=i-1;j>=0;j--){if(anchors[j].viewer)break;if(anchors[j].id){if(anchors[j].id===a.viewer)title=anchors[j];break;}}
  if(!title)continue;
  let next=safe.length;for(let j=i+1;j<anchors.length;j++)if(anchors[j].id||anchors[j].viewer){next=anchors[j].start;break;}
  if(next-a.end>16000)continue;
  const block=plain(safe.slice(a.end,next));
  const metric=(label,points=false)=>{const re=new RegExp("(?:^|\\s)"+label+"\\s*[:：]?\\s*(\\d{1,3}(?:,\\d{3})+|\\d{1,12})(?![\\d,])"+(points?"\\s*(?:pt|ポイント)(?=\\s|$)":"(?=\\s|$)"),"gi");const values=[...block.matchAll(re)].map(m=>Number(m[1].replace(/,/g,"")));return values.length===1&&Number.isSafeInteger(values[0])?values[0]:null;};
  const visitors=metric("来場者(?:数)?"),comments=metric("コメント(?:数)?");
  const name=plain(title.raw).slice(0,240);if(!name)continue;
  const active=[...block.matchAll(/(?:^|\s)アクティブ(?:人数)?\s*[:：]?\s*(\d{1,3}(?:,\d{3})+|\d{1,12})\s*人\s*\/\s*10分(?=\s|$)/g)];const active10m=active.length===1?count(active[0][1]):null;
  const values=parseNicoPublicMetrics(block);const profileLinks=anchors.filter(x=>x.start>=title.end&&x.end<=a.start&&nicoProfilePath(x.href));const profiles=[...new Set(profileLinks.map(x=>nicoProfilePath(x.href)))];const broadcaster=profiles.length===1?plain(profileLinks[0].raw).slice(0,80):"";
  if(visitors==null&&comments==null&&values.advertising==null&&values.gift==null&&values.active10m==null)continue;
  seen.add(a.viewer);rows.push({liveId:a.viewer,title:name,name:broadcaster,visitors,comments,active10m:values.active10m??active10m,advertising:values.advertising,gift:values.gift,profileUrl:profiles.length===1?profiles[0]:""});
 }
 return rows;
}
function supplementNicoHtml(html,rows){
 const safe=String(html).replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,"");
 const known=new Map(rows.map(r=>[r.liveId,r]));
 const anchors=[];
 for(const a of safe.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
  const href=a[1].match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2]||"";
  const id=/^(?:https:\/\/live\.nicovideo\.jp)?\/watch\/(lv\d{5,15})\/?(?:[?#][^\s]*)?$/i.exec(href)?.[1].toLowerCase();
  if(id)anchors.push({id,start:a.index,end:a.index+a[0].length});
 }
 for(let i=0;i<anchors.length;i++){
  const a=anchors[i],row=known.get(a.id);if(!row)continue;
  const next=anchors[i+1];if(!next||next.id===a.id||next.start-a.end>10000)continue;
  const block=safe.slice(a.end,next.start);
  // Require a source-specific pair of counters before attaching any data.
  const fields=labeledNicoMetrics(block);
  if(fields.visitors===null||fields.comments===null)continue;
  for(const key of ["visitors","comments","gift","advertising","duration"])if((row[key]==null||row[key]==="")&&fields[key]!=null&&fields[key]!=="")row[key]=fields[key];
 }
 return rows;
}
function extractJsonRows(value) {
  const rows=[];let visited=0;
  function walk(x,depth) {
    if(depth>16||++visited>30000||rows.length>=LIMIT||!x||typeof x!=="object")return;
    if(Array.isArray(x)){for(const item of x)walk(item,depth+1);return;}
    const row=jsonRow(x);if(row){rows.push(row);return;}
    for(const key of Object.keys(x))if(!["__proto__","constructor","prototype"].includes(key))walk(x[key],depth+1);
  }
  walk(value,0);return rows;
}
function unique(rows) {
  const byId=new Map();
  for(const row of rows){
    if(!row?.liveId)continue;
    const old=byId.get(row.liveId);
    if(!old){
      if(byId.size<LIMIT)byId.set(row.liveId,{...row});
      continue;
    }
    // Keep the first listing position and existing values. Later duplicate
    // records may contain metadata omitted from the first listing.
    // Never combine user identity or artwork across conflicting identities.
    const conflict=old.broadcasterId&&row.broadcasterId&&old.broadcasterId!==row.broadcasterId;
    old.thumbnailCandidates=[...new Set([...(old.thumbnailCandidates||[]),old.thumbnailUrl,...(row.thumbnailCandidates||[]),row.thumbnailUrl].filter(Boolean))].slice(0,8);
    old.programThumbnails=[...new Set([...(old.programThumbnails||[]),...(row.programThumbnails||[])])].slice(0,8);
    for(const field of ["startedAt","thumbnailUrl","visitors","comments","advertising","gift","active10m","duration"]){
      if((old[field]==null||old[field]==="")&&row[field]!=null&&row[field]!=="")old[field]=row[field];
    }
    if(!conflict){
      for(const field of ["name","broadcasterId","iconUrl"]){
        if(!old[field]&&row[field])old[field]=row[field];
      }
    }
  }
  return [...byId.values()];
}
function parseRankingPage(html) {
  if(typeof html!=="string"||html.length>MAX_BYTES)return [];
  const rows=[];
  for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
    if(/application\/(?:ld\+)?json|__NEXT_DATA__|__INITIAL_STATE__/i.test(match[1])){
      try{rows.push(...extractJsonRows(JSON.parse(match[2])));}catch{}
    }
  }
  for(const match of html.matchAll(/\bdata-props\s*=\s*(["'])([\s\S]*?)\1/gi)){
    // Decode attribute entities without stripping JSON strings or truncating.
    try{const json=match[2].replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");rows.push(...extractJsonRows(JSON.parse(json)));}catch{}
  }
  // Structured rows define membership and rank when present. HTML may only
  // supplement images for those same IDs; navigation links cannot add rows.
  const structured=rows.length?unique(rows):null;
  const known=structured?new Map(structured.map(row=>[row.liveId,row])):null;
  // Only accept actual Nico Live watch links with a descriptive anchor title.
  // Never guess a program ID from a user ID, thumbnail or arbitrary text.
  const safeHtml=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,"").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,"");
  for(const a of safeHtml.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
    const href=a[1].match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2];
    const id=liveId(href);
    if(!id)continue;
    const existing=known?.get(id);
    if(known&&!existing)continue;
    // A single non-icon Nico CDN image inside the exact watch link is a
    // conservative thumbnail candidate. Never attach neighboring card art.
    const images=[...a[2].matchAll(/<img\b([^>]*)>/gi)];
    const imageUrls=images.flatMap(img=>{
      const attrs=img[1];
      if(/(?:user[-_ ]?icon|avatar|profile|badge|logo|アイコン)/i.test(attrs))return [];
      const value=name=>attrs.match(new RegExp("(?:^|\\s)"+name+"\\s*=\\s*([\"'])(.*?)\\1","i"))?.[2]?.replace(/&amp;/g,"&");
      const url=firstRankingImage(value("data-src"),value("data-original"),value("src"));
      return url&&!/\/(?:usericon|user-icon|icons?)\//i.test(new URL(url).pathname)?[url]:[];
    });
    const thumbnailUrl=[...new Set(imageUrls)].length===1?imageUrls[0]:"";
    if(existing){if(!existing.thumbnailUrl&&thumbnailUrl)existing.thumbnailUrl=thumbnailUrl;const verified=nicoWatchLinkImages(a[0],id);if(verified.length)existing.programThumbnails=[...new Set([...(existing.programThumbnails||[]),...verified])].slice(0,8);continue;}
    const title=clean(a[1].match(/\b(?:title|aria-label)\s*=\s*(["'])(.*?)\1/i)?.[2]||a[2]);
    if(!title||/^(視聴|見る|開く|放送ページ|LIVE|lv\d+)$/i.test(title))continue;
    rows.push({liveId:id,title,name:"",broadcasterId:"",startedAt:"",iconUrl:"",thumbnailUrl,programThumbnails:nicoWatchLinkImages(a[0],id),visitors:null,comments:null});
  }
  return structured||unique(rows);
}

function officialSupplierUserId(supplier) {
  const type=String(supplier.programProviderType??supplier.supplierType??supplier.type??"").trim().toLowerCase();
  // Do not treat a channel or an official program as an individual user.
  if(type&&type!=="user")return "";
  const raw=String(supplier.programProviderId??supplier.supplierId??supplier.id??"").trim();
  const numeric=/^\d{5,15}$/.test(raw)?raw:"";
  const urls=[supplier.url,supplier.pageUrl,supplier.userPageUrl,supplier.profileUrl];
  const ids=new Set();
  for(const value of urls){
    if(typeof value!=="string")continue;
    try{
      const u=new URL(value);
      if(u.protocol!=="https:"||u.username||u.password||u.port||
         !["www.nicovideo.jp","nicovideo.jp"].includes(u.hostname))continue;
      const match=/^\/user\/(\d{5,15})\/?$/.exec(u.pathname);
      if(match)ids.add(match[1]);
    }catch{}
  }
  if(ids.size>1)return "";
  const linked=ids.values().next().value||"";
  if(numeric&&linked&&numeric!==linked)return "";
  return type==="user"?(numeric||linked):linked;
}

function kickImage(value){
 if(typeof value!=="string"||value.length>2048)return "";
 return /^https:\/\/(?:[a-z0-9-]+\.)*kick\.com\/[^\s<>\\]+$/i.test(value)?value:"";
}
function kickPage(payload){
function kickJapaneseDisplay197(id,original){
 const names={"2455441":"しぐしぐ","9201758":"かつき","10773895":"ケントゥベータ","10790160":"よしおっくす","11500916":"マイゲロ","12926647":"はしもとくん","14460621":"白咲アイリス","17786654":"ぶっち","43343122":"のぶたろう","51582054":"みけねこ","53504259":"わおわお","54746928":"タガミです","54830978":"ガンク","56511144":"横山緑","56516047":"しわしわらくだ","56723710":"ハニー大木","56723834":"アトミックおじさん","56725150":"たくやん","56727504":"ゴロリ","56791489":"みなみの魔王","56803055":"ロバーツ","56803184":"ライトケア","56810108":"こふなばけんと","56819921":"ゴリライモ","56863246":"たにく","56866917":"ぞっくん","56962749":"ぜんか","57146018":"切れたナイフ","57235994":"ニコラ津山","57347704":"二宮金治郎","57435527":"ジンギスカン","57436928":"ずいえき","57441976":"まりにゃん","57442720":"加瀬ちゃん","57448890":"おったん","57456818":"踊る便所太郎","57502260":"のぶ料理長","57503516":"りりりたん","57503525":"アスカタン","57503599":"めぞたん","57597398":"ぴよこ","57667597":"やまおか","57768000":"ウェイパー高橋","57772149":"ドジョウ","57774259":"めじろう","57815996":"ドドンちゃん","57817123":"なべちゃんヌ","57830692":"しみっちゃん","57834089":"クルル","57844209":"野田草履","57855736":"ぽんちゃん","57855965":"タージマハル小林","57878709":"よっさん","57879073":"ごいんきょ","57879697":"こたっちぇ","57906245":"しゅうたそ","57961417":"三杯目ひかる","57974379":"うどんちゃんねる","58074376":"とろみ","58079783":"札幌","58085975":"イノシシ","58157738":"しんやっちょ","58194814":"おもち丸","58245683":"へらじょ","58256628":"かなた","58259129":"ひまわり","58262769":"あむな","58262995":"ポケカメン","58421339":"シェリコフ","58531254":"冨士島三百馬力","58565651":"関慎吾","58614702":"グレンかかく","58705865":"危ないサイトにはいくな","58905014":"ぱんだ院長","58912352":"こまち","58920292":"橘白夜","59011932":"あかね","59092485":"ゆつお","59161152":"テマキ","59176043":"せんちょさん","59183814":"ぽるぽん","59242190":"ユースケ","59368655":"ハライタ","59801563":"ホッシー","60593768":"りょうちゃん","60966004":"雪華綺晶","61212250":"カオス","62009783":"むらまこ","62371921":"鉄床らん","62449455":"ハムの人","62538840":"おさル","63668393":"ドカX","66794856":"勇者トロ","66896148":"伊藤福島","69275378":"グデグデ","71462030":"逢坂愛","75858781":"ヤミー","75921205":"こわい","77166688":"まろん","79369167":"ゼキシン","80242311":"私が噂のNo1四季","80422679":"ぺるしあ","80784156":"ネジコーチョー","80963700":"わいないな","83926653":"山岡🐱","84507101":"いけすか","85440142":"まがまり","86085137":"ほね太","86378561":"田中","86860872":"海老蔵🦐","89501494":"ゴングマン","89855749":"おしし","91105143":"みゅーつー","92411402":"瓜田純士","92621089":"なあぼう","94095800":"なおき兄さん","94918456":"みき","94928492":"冥界おいで","95573732":"れいこさま","95945187":"ねむこ","96844062":"ロンシン","97150534":"村田将一","97947033":"だいちゃん","97985413":"山本ゆりあ","98760356":"くる","99529252":"ユキちゃん","99785270":"わんたろう","102785657":"おてんばココやん","103171251":"えみし","103182915":"かるき","103318388":"AFちゃん","104554296":"夢川みかん","105815960":"柊木リファ","106468198":"ぶなまゆ","106745251":"太ももちゃん","107934030":"ホイミソ","108943807":"いずみ声かけ","113364932":"うみょん","113753734":"Uni君","116571152":"土岐しずか","118121280":"ビーナス","118767372":"爆音那智","119648434":"木村孔次朗","119712976":"シンジ","121075588":"ぴの","124813862":"ひろきっく","124829353":"あんのんくん","125545462":"イケちゃん","127407055":"水野蒼士","128495344":"みやちゃん","130128668":"まぐろ君","130720128":"亀川","131890019":"小岩井温汁せろり","133867124":"シバ"};
 const raw=typeof original==="string"?original.slice(0,100):"";
 if(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(raw)&&!/[<>&\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(raw))return raw;
 const uid=String(id??"");
 return /^[1-9]\d{0,14}$/.test(uid)&&Object.hasOwn(names,uid)?names[uid]:raw;
}

 if(!Array.isArray(payload?.data))throw Error("Kick応答形式が不正");
 const entries=[];let excluded=0;
 for(const r of payload.data){const slug=typeof (r?.channel?.slug??r?.slug)==="string"?(r.channel?.slug??r.slug).toLowerCase():"";const viewers=r?.viewer_count;if(!/^[a-z0-9_-]{1,40}$/.test(slug)||!Number.isSafeInteger(viewers)||viewers<0){excluded++;continue;}const language=typeof (r.language_code??r.language)==="string"?(r.language_code??r.language):"";if(!language){excluded++;continue;}if(!/^ja(?:-|$)/i.test(language))continue;entries.push({id:slug,kickVerified:typeof r.broadcaster_user?.is_verified==="boolean"?r.broadcaster_user.is_verified:null,kickOfficialId:officialGiftCount(r.broadcaster_user_id??r.broadcaster_user?.id??r.channel?.broadcaster_user_id),...(kickAvatar285(r.broadcaster_user?.profile_picture??r.profile_picture,r.broadcaster_user_id??r.broadcaster_user?.id??r.channel?.broadcaster_user_id)?{profilePicture:kickAvatar285(r.broadcaster_user?.profile_picture??r.profile_picture,r.broadcaster_user_id??r.broadcaster_user?.id??r.channel?.broadcaster_user_id)}:{}),name:kickJapaneseDisplay197(r.broadcaster_user_id??r.broadcaster_user?.id??r.channel?.broadcaster_user_id,String(r.broadcaster_user?.username||slug)),kickOriginalName:String(r.broadcaster_user?.username||slug).slice(0,100),title:String(r.title||r.stream_title||"タイトルなし").slice(0,250),viewers,thumbnail:kickFrameCandidates(r).map(kickExplicitImage).find(Boolean)||"",thumbnailCandidates:kickFrameCandidates(r).map(kickExplicitImage).filter(Boolean),thumbnailVerified:true,startedAt:time(r.started_at??r.start_time??r.stream?.start_time),url:"https://kick.com/"+slug});}
 const cursor=payload.pagination?.next_cursor; if(cursor!=null&&(typeof cursor!=="string"||cursor.length>2048))throw Error("Kickページ情報が不正");
 return {entries,cursor:cursor||null,complete:cursor===null||cursor==="",excluded};
}
function rankKick(rows,limit=10){const unique=new Map();for(const row of rows){if(!unique.has(row.id)||row.viewers>unique.get(row.id).viewers)unique.set(row.id,row);}return [...unique.values()].sort((a,b)=>b.viewers-a.viewers||a.id.localeCompare(b.id)).slice(0,limit);}
let token=null;
async function fetchBounded(url,options={},max=MAX_BYTES){
 const signal=AbortSignal.timeout(9000);
 let target=new URL(url),response;
 for(let i=0;i<3;i++){
  response=await fetch(target,{...options,redirect:"manual",signal});
  if(![301,302,303,307,308].includes(response.status))break;
  const location=response.headers.get("location");if(!location)throw Error("HTTP "+response.status);
  const next=new URL(location,target);
  const publicHosts=["www.chikuwachan.com","chikuwachan.com","nico-ran.stream","www.nicoran.stream","live.nicovideo.jp","ikioi-ranking.com","www.ikioi-ranking.com"];
  // Allow only the same official Kick event phase to canonicalize a trailing slash.
  const kickEventRedirect=target.origin==="https://kick.com"&&next.origin===target.origin&&/^\/events\/browse\/(?:live|upcoming)\/?$/.test(target.pathname)&&next.pathname.replace(/\/$/,"")===target.pathname.replace(/\/$/,"")&&!target.search&&!target.hash&&!next.search&&!next.hash;
  if((target.hostname==="live.nicovideo.jp"&&next.hostname!=="live.nicovideo.jp")||options.method==="POST"||options.headers?.authorization||next.protocol!=="https:"||next.username||next.password||next.port||(!kickEventRedirect&&(!publicHosts.includes(next.hostname)||!publicHosts.includes(target.hostname))))throw Error("HTTP "+response.status);
  if(response.body)await response.body.cancel();target=next;
 }
 if([301,302,303,307,308].includes(response.status))throw Error("HTTP "+response.status);
 if(!response.ok)throw Error("HTTP "+response.status);
 if(Number(response.headers.get("content-length")||0)>max)throw Error("取得上限超過");
 const reader=response.body.getReader(),decoder=new TextDecoder();let total=0,out="";
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw Error("取得上限超過");}out+=decoder.decode(value,{stream:true});}out+=decoder.decode();return out;}finally{reader.releaseLock();}
}
async function kickToken(env){
 if(token&&token.expires>Date.now()+60000)return token.value;
 const data=JSON.parse(await fetchBounded("https://id.kick.com/oauth/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"client_credentials",client_id:env.KICK_CLIENT_ID,client_secret:env.KICK_CLIENT_SECRET})},65536));
 if(typeof data.access_token!=="string"||!Number.isFinite(data.expires_in))throw Error("Kick認証に失敗");
 token={value:data.access_token,expires:Date.now()+data.expires_in*1000};return token.value;
}
function kickDuration(value){
 const text=String(value??"").replace(/\s+/g,"").trim();
 const m=/^(?:(\d{1,3})日)?(?:(\d{1,4})時間)?(?:(\d{1,5})分)?$/.exec(text);
 if(!m||!text||(!m[1]&&!m[2]&&!m[3]))return "";
 const minutes=Number(m[1]||0)*1440+Number(m[2]||0)*60+Number(m[3]||0);
 if(!Number.isSafeInteger(minutes)||minutes>525600)return "";
 return (minutes>=1440?Math.floor(minutes/1440)+"日":"")+(minutes%1440>=60?Math.floor(minutes%1440/60)+"時間":"")+minutes%60+"分";
}
function mergeKickDurations(rows,details){
 const byId=new Map();
 for(const d of details){const id=String(d.id??"").toLowerCase();if(!/^[a-z0-9_-]{1,40}$/.test(id))continue;const duration=kickDuration(d.duration);if(duration){if(byId.has(id)&&byId.get(id)!==duration)byId.set(id,"");else if(!byId.has(id))byId.set(id,duration);}}
 const imageMap=new Map(details.map(d=>[d.id,d.thumbnailCandidates||[]]));
 return rows.map(row=>{const duration=kickDuration(row.duration)||byId.get(row.id)||"";const images=[...new Set([...(imageMap.get(row.id)||[]),row.thumbnail,...(row.thumbnailCandidates||[])].filter(Boolean))].slice(0,8);return {...row,duration,thumbnail:images[0]||"",thumbnailCandidates:images,thumbnailVerified:row.thumbnailVerified===true||!!imageMap.get(row.id)?.length};});
}
function parseKickChikuwa(html){
 const safe=String(html||"").replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,"");
 const attr=(tag,key)=>tag.match(new RegExp("(?:^|\\s)"+key+"\\s*=\\s*([\"'])([\\s\\S]*?)\\1","i"))?.[2]?.replace(/&amp;/g,"&")||"";
 const plain=s=>s.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&nbsp;|&#160;/g," ").replace(/\s+/g," ").trim();
 const anchors=[...safe.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)].map(a=>({a,id:/^https:\/\/(?:www\.)?kick\.com\/([a-z0-9_-]{1,40})\/?(?:[?#][^\s]*)?$/i.exec(attr(a[1],"href"))?.[1]?.toLowerCase()})).filter(x=>x.id);
 const rows=[],seen=new Set();
 for(let i=0;i<anchors.length&&rows.length<200;){
  const first=anchors[i],id=first.id;let j=i+1;
  while(j<anchors.length&&anchors[j].id===id)j++;
  const group=anchors.slice(i,j),end=Math.min(anchors[j]?.a.index??safe.length,group.at(-1).a.index+group.at(-1).a[0].length+6000),start=first.a.index;
  const block=safe.slice(start,end),tail=safe.slice(group.at(-1).a.index+group.at(-1).a[0].length,end);
  i=j;
  if(seen.has(id))continue;
  const markers=[...block.matchAll(/<img\b[^>]*>/gi)].map(m=>attr(m[0],"alt")).filter(v=>/^KCK_[a-z0-9_-]+$/i.test(v)).map(v=>v.slice(4).toLowerCase());
  if(!markers.includes(id)||markers.some(v=>v!==id))continue;
  const images=[];
  for(const {a} of group)for(const [tag] of a[2].matchAll(/<img\b[^>]*>/gi)){
   if(/(?:avatar|profile|logo|usericon)/i.test(tag))continue;
   for(const key of ["data-src","data-original","data-lazy-src","src"]){
    let value=attr(tag,key);
    if(value.startsWith("//"))value="https:"+value;
    if(/^https:\/\/[^/?#]+\/[^?#]*\/thumbnail\.jpe?g(?:\?[^#]*)?$/i.test(value)&&!images.includes(value)&&images.length<4)images.push(value);
   }
  }
  const values=[...plain(tail).matchAll(/(?:^|\s)(\d{1,3}(?:,\d{3})+|\d{1,10})\s*viewers\b/gi)];
  const duration=plain(tail).match(/(?:^|\s)((?:\d+日\s*)?(?:\d+時間\s*)?\d+分|\d+日\s*\d+時間|\d+時間|\d+日)(?=\s|$)/)?.[1]||"";
  const title=group.map(({a})=>plain(attr(a[1],"title")||attr(a[1],"aria-label")||a[2])).sort((a,b)=>b.length-a.length)[0]||id;
  seen.add(id);rows.push({id,name:id,title:title.slice(0,250),viewers:values.length===1?Number(values[0][1].replace(/,/g,"")):null,duration,images});
 }
 return rows;
}
function parseKickPublic(html){
 return parseKickChikuwa(html).map(({images,...row})=>{
  const candidates=images.map(v=>kickProxyImage(v)||validatedThumb(v,"kick")).filter(Boolean);
  return {...row,duration:kickDuration(row.duration),thumbnail:candidates[0]||"",thumbnailCandidates:candidates,thumbnailVerified:true};
 });
}
function diagnostic(error){const msg=String(error?.message||"");return /^HTTP \d{3}$/.test(msg)?msg:error?.name==="TimeoutError"||error?.name==="AbortError"?"タイムアウト":msg==="取得上限超過"?"応答サイズ上限":"通信・形式エラー";}
async function publicKickRanking(reason,limit=10){
 const primaryUrl="https://ikioi-ranking.com/v/kick",detailUrl="https://www.chikuwachan.com/live/KCK/";
 const [primary,detail]=await Promise.all([
  fetchBounded(primaryUrl,{headers:{accept:"text/html"}}).then(html=>parseArchiveRanking(html,"kick")).catch(()=>[]),
  fetchBounded(detailUrl,{headers:{accept:"text/html"}}).then(parseKickPublic).catch(()=>[])
 ]);
 if(primary.length)return {source:"勢いランキング・Kick",sourceUrl:primaryUrl,complete:false,metric:"公開データ・参考同時視聴者数順",fetchedAt:new Date().toISOString(),entries:mergeKickDurations(rankKick(primary,limit),detail),notice:reason};
 if(detail.length)return {source:"ちくわちゃん・Kick",sourceUrl:detailUrl,complete:false,metric:"参考掲載順・日本語判定未確認",fetchedAt:new Date().toISOString(),entries:detail.slice(0,limit),notice:reason};
 return {status:"unconfigured",message:reason+"／公開ランキングからも取得できません。",entries:[]};
}

// Read only public, matching program data. Do not connect to watch/chat sockets.
function nicoStatNumber(v){
 if(typeof v==="string"&&/^\d{1,12}$/.test(v))v=Number(v);
 return Number.isSafeInteger(v)&&v>=0&&v<=999999999999?v:null;
}
function parseStatsMessage(raw){
 if(typeof raw!=="string"||raw.length>65536)return null;
 try{
  const event=JSON.parse(raw);if(event.type!=="statistics"||!event.data||typeof event.data!=="object")return null;
  const contributions=contributionFromRecords(event.data);
  const advertising=contributions.advertising,gift=contributions.gift,visitors=nicoStatNumber(event.data.viewers??event.data.watchCount),comments=nicoStatNumber(event.data.comments??event.data.commentCount);
  if(advertising===null&&gift===null&&visitors===null&&comments===null)return null;
  return {advertising,gift,visitors,comments};
 }catch{return null;}
}
const RANK_CACHE_REVISION="r118";
function rankingCacheKeys(origin,type){return ["revision","last-good"].map(key=>new Request(origin+"/api/rankings/"+type+"?"+key+"="+(type==="kick"?"r96":RANK_CACHE_REVISION)));}
function statisticsEndpoint(data,id){
 if(!/^lv\d{5,15}$/.test(id)||liveId(data?.program?.nicoliveProgramId??data?.program?.programId??data?.program?.liveId??data?.program?.id?.value??data?.program?.id)!==id)return null;
 if(data?.program?.isOnAir===false)return null;
 const status=String(data.program.schedule?.status??data.program.liveStatus??data.program.status??"").toUpperCase();
 if(status&&!["ON_AIR","ONAIR","LIVE","ON AIR"].includes(status))return null;
 try{
  const u=new URL(data.site.relive.webSocketUrl);
  if(u.protocol!=="wss:"||u.username||u.password||u.port||u.hash||!/^([a-z0-9-]+\.)*live2\.nicovideo\.jp$/i.test(u.hostname)||!/^\/(?:unama\/)?wsapi\/v2\/watch\/\d+\/?$/.test(u.pathname))return null;
  if(Number.isSafeInteger(data.site.frontendId)&&data.site.frontendId>0)u.searchParams.set("frontend_id",String(data.site.frontendId));
  u.protocol="https:";return u.href;
 }catch{return null;}
}
// One bounded read of public program statistics. Never open the comment
// server or fetch a media playlist; no account credentials or tokens are stored.
function activityVarint(bytes,cursor){
 let value=0n;
 for(let shift=0n;shift<70n&&cursor.pos<bytes.length;shift+=7n){const b=bytes[cursor.pos++];value|=BigInt(b&127)<<shift;if(b<128)return value;}
 throw Error("incomplete varint");
}
function activityFields(bytes,repeated,collect){
 if(!(bytes instanceof Uint8Array))throw Error("invalid message");
 const result=new Map(),cursor={pos:0};
 while(cursor.pos<bytes.length){
  const tag=Number(activityVarint(bytes,cursor)),kind=tag%8;let value;
  if(kind===0)value=activityVarint(bytes,cursor);
  else{const size=kind===2?Number(activityVarint(bytes,cursor)):kind===5?4:kind===1?8:-1;if(!Number.isSafeInteger(size)||size<0||size>bytes.length-cursor.pos)throw Error("invalid field");value=bytes.subarray(cursor.pos,cursor.pos+size);cursor.pos+=size;}
  const key=Math.floor(tag/8);if(key===repeated)collect(value);result.set(key,value);
 }
 return result;
}
function contiguousRecentWindow(intervals,now,minSeconds=60){
 const valid=intervals.filter(x=>Number.isSafeInteger(x.start)&&Number.isSafeInteger(x.end)&&x.start<x.end&&x.end<=now&&x.end>=now-180).sort((a,b)=>b.end-a.end||a.start-b.start);
 // Include older intervals connected to the latest completed interval, even if
 // their end lies outside the recent-end tolerance.
 if(!valid.length)return null;
 const end=valid[0].end;
 let start=valid[0].start;
 const all=intervals.filter(x=>Number.isSafeInteger(x.start)&&Number.isSafeInteger(x.end)&&x.start<x.end&&x.end<=now).sort((a,b)=>b.end-a.end);
 for(const x of all){if(x.end<start)break;if(x.end>=start&&x.start<start)start=x.start;}
 return end-start>=minSeconds?{start,end}:null;
}
function activityIntervalsCover(intervals,from,to){
 let covered=from;
 for(const x of [...intervals].sort((a,b)=>a.start-b.start||b.end-a.end)){
  if(!Number.isSafeInteger(x.start)||!Number.isSafeInteger(x.end)||x.end<=x.start)continue;
  if(x.end<=covered)continue;
  if(x.start>covered)return false;
  covered=x.end;if(covered>=to)return true;
 }
 return covered>=to;
}
function validActivityCursor(value,now){return Number.isSafeInteger(value)&&value>=now-900&&value<=now+60;}
function historyReady(hasBackward,hasPrevious,hasNext,ended){return !!(hasBackward&&(hasPrevious||hasNext||ended)||hasPrevious&&(hasNext||ended));}
function activityAggregate(events,end,coveredSince,startedAt=null,exhausted=false){
 if(!Number.isSafeInteger(end)||!Number.isSafeInteger(coveredSince)||coveredSince>end)return {active10m:null,active60s:null};
 const count=seconds=>{
  const from=end-seconds;
  if(coveredSince>from&&!(exhausted&&Number.isSafeInteger(startedAt)&&startedAt<=end&&coveredSince>=startedAt))return null;
  const users=new Set();for(const e of events){if(e.at>from&&e.at<=end){if(!e.sender)return null;users.add(e.sender);}}return users.size;
 };
 return {active10m:count(600),active60s:count(60)};
}
function activityFeedUrl(raw){
 try{const u=new URL(raw);if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||u.hostname!=="mpn.live.nicovideo.jp"||!/^\/(?:api\/view|data\/[a-z0-9_-]+|api\/(?:segment|backward|packed))\//i.test(u.pathname))return null;return u;}catch{return null;}
}
async function nicoFetchNoRedirect(url,options={},fetcher=fetch){
 const response=await fetcher(url,{...options,redirect:"manual"});
 if(response.status>=300&&response.status<400){
  try{await response.body?.cancel();}catch{}
  throw Error("HTTP "+response.status);
 }
 return response;
}
async function activityBytes(url,signal){
 const res=await nicoFetchNoRedirect(url,{signal});if(!res.ok||!res.body)throw Error("HTTP "+res.status);
 const reader=res.body.getReader();const chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>2097152)throw Error("feed too large");chunks.push(value);}}finally{try{await reader.cancel();}catch{}}
 const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
async function* activityFrames(url,signal){
 const res=await nicoFetchNoRedirect(url,{signal});if(!res.ok||!res.body)throw Error("HTTP "+res.status);
 const reader=res.body.getReader();let pending=new Uint8Array(),total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>2097152)throw Error("feed too large");const bytes=new Uint8Array(pending.length+value.length);bytes.set(pending);bytes.set(value,pending.length);let offset=0;
 while(offset<bytes.length){const c={pos:offset};let length;try{length=Number(activityVarint(bytes,c));}catch{break;}if(!Number.isSafeInteger(length)||length>1048576)throw Error("invalid frame");if(bytes.length-c.pos<length)break;yield activityFields(bytes.subarray(c.pos,c.pos+length));offset=c.pos+length;}pending=bytes.slice(offset);}
 if(pending.length)throw Error("truncated feed");
 }finally{try{await reader.cancel();}catch{}}
}
// Adapted from the uploaded worker/activity.mjs. One closed history snapshot,
// no continuous listener, no persisted comment contents or sender identifiers.

function recentActivityCount(events,start,end){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=end||end-start>600)return {};
 const ids=new Set();
 for(const event of events){
  if(event.at<=start||event.at>end)continue;
  if(!event.sender)return {};
  ids.add(event.sender);
 }
 return {activeRecent:ids.size,activityRecentSeconds:end-start,activityRecentEnd:end};
}
async function sampleNicoActivity(raw,startedAt){
 const view=activityFeedUrl(raw);if(!view)return {activityStage:"履歴URL未対応"};
 const signal=AbortSignal.timeout(22000),now=Math.floor(Date.now()/1000);
 const decode=b=>b instanceof Uint8Array?activityFeedUrl(new TextDecoder().decode(b)):null;
 const stamp=b=>b instanceof Uint8Array?Number(activityFields(b).get(1)):NaN;
 view.searchParams.set("at","now");
 let back=null,previous=null,events=[],unknownTime=false,historyStage="履歴接続中",exhausted=false,partial=null,requests=0;
 const budget=()=>{if(++requests>16)throw Error("履歴取得上限");};
 const frames=(url,abort=signal)=>{budget();return activityFrames(url,abort);};
 const bytes=url=>{budget();return activityBytes(url,signal);};
 function record(chunk){
  if(!chunk.has(2))return;
  const message=activityFields(chunk.get(2)),raw=message.get(1)||message.get(20);if(!raw)return;
  const meta=chunk.get(1);const at=meta instanceof Uint8Array?stamp(activityFields(meta).get(2)):NaN;
  if(!Number.isSafeInteger(at)){unknownTime=true;return;}
  if(at<now-900||at>now+2)return;
  const chat=activityFields(raw),sender=typeof chat.get(5)==="bigint"&&chat.get(5)>0n?"u"+String(chat.get(5)):chat.get(6) instanceof Uint8Array&&chat.get(6).length?"h"+new TextDecoder().decode(chat.get(6)):null;
  if(events.length>=20000)throw Error("too many comments");events.push({at,sender});
 }
 try{
  const readHistory=async()=>{
   if(!back&&!previous)return {activityStage:"過去履歴接続先未受信"};
   const joined=back&&previous&&previous.start<=back.end&&previous.end>=back.end;
   const sampleEnd=joined?previous.end:back?back.end:previous.end;
   let covered=sampleEnd;
   if(joined||!back){historyStage="直前セグメント";for await(const chunk of frames(previous.url))record(chunk);covered=previous.start;}
   if(back){
    historyStage="過去セグメント";
    let url=back.url,oldest=back.end;const seen=new Set();
    for(let i=0;url&&i<16;i++){
     if(seen.has(url.href))throw Error("repeated history");seen.add(url.href);
     const packet=activityFields(await bytes(url),1,b=>{
      const chunk=activityFields(b);if(!chunk.has(1))return;
      const at=stamp(activityFields(chunk.get(1)).get(2));if(!Number.isSafeInteger(at)){record(chunk);return;}
      oldest=Math.min(oldest,at);record(chunk);
     });
     covered=Math.min(covered,oldest);
     if(covered<=sampleEnd-600)break;
     if(!packet.has(2)){exhausted=true;break;}
     url=decode(activityFields(packet.get(2)).get(1));if(!url)return {activityStage:"過去履歴URL形式未対応"};
    }
   }
   if(unknownTime)return {activityStage:"履歴時刻未取得"};
   const start=Math.floor(Date.parse(startedAt)/1000),result=activityAggregate(events,sampleEnd,covered,Number.isSafeInteger(start)?start:null,exhausted);
   const measured=recentActivityCount(events,Math.max(covered,sampleEnd-600),sampleEnd);
   return {...result,...measured,activitySampleEnd:sampleEnd,activityStage:result.active10m!=null?"10分履歴取得済み":events.some(e=>e.at>sampleEnd-600&&e.at<=sampleEnd&&!e.sender)?"投稿者ID欠落":measured.activeRecent!=null?"過去履歴の実測取得済み":"10分履歴不足"};
  };
  // MessageStream supports both segment (field 1) and previous (field 3).
  // When now supplies only a cursor/forward entries, request a bounded
  // historical view using the same public view URI and numeric at.
  const readView=async(at,firstClosed=false)=>{
   const u=new URL(view.href);u.searchParams.set("at",String(at));
   const segments=[];let next=null;
   try{for await(const e of frames(u,AbortSignal.any([signal,AbortSignal.timeout(4500)]))){
    if(e.has(2)){const entry=activityFields(e.get(2)),end=stamp(entry.get(1)),url=entry.has(2)?decode(activityFields(entry.get(2)).get(1)):null;
     if(url&&end<=now+2&&end>=now-180&&(!back||end>=back.end)){back={end,url};}}
    for(const field of [1,3])if(e.has(field)){
     const info=activityFields(e.get(field)),start=stamp(info.get(1)),end=stamp(info.get(2)),url=decode(info.get(3));
     if(url&&Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start<end&&end<=now&&end>=now-900){
      segments.push({start,end,url});if(field===3&&end>=now-180)previous={start,end,url};
     }
    }
    if(firstClosed&&back&&previous)break;
    if(e.has(4)){next=Number(activityFields(e.get(4)).get(1));break;}
    if(segments.length>=64)break;
   }}catch(e){if(!segments.length&&!back&&!next)throw e;}
   return {segments,next};
  };
  const initial=await readView("now",true);
  if(!back&&!initial.segments.length&&validActivityCursor(initial.next,now)){
   historyStage="公式履歴カーソル接続";
   const follow=await readView(initial.next,true);
   initial.segments.push(...follow.segments);initial.next=follow.next;
  }
  // Original Sites behavior: immediately read one recently completed
  // segment instead of waiting for the full ten-minute view chain.
  const recent=initial.segments.filter(x=>x.end>=now-180).sort((a,b)=>b.end-a.end)[0];
  if(recent&&!back){
   historyStage="直近コメント区間";
   for await(const chunk of frames(recent.url))record(chunk);
   if(!unknownTime){
    const start=Math.max(recent.start,recent.end-600);
    const measured=recentActivityCount(events,start,recent.end);
    const exact=activityAggregate(events,recent.end,start);
    if(measured.activeRecent!=null){
     partial={...exact,...measured,activitySampleEnd:recent.end,activityStage:exact.active10m!=null?"10分履歴取得済み":"直近完了区間の実測取得済み"};
     if(exact.active10m!=null)return partial;
    }
   }
  }
  if(back){
   try{const result=await readHistory();
   if(result.active10m!=null)return result;
   if(result.activeRecent!=null)partial=result;
   else if(result.active60s!=null)partial={...result,activeRecent:result.active60s,activityRecentSeconds:60,activityRecentEnd:result.activitySampleEnd};
   }catch(e){historyStage="過去履歴："+diagnostic(e);}
  }
  // Discard partial backward samples before trying the ordinary segment route.
  events=[];unknownTime=false;
  historyStage="時刻指定履歴";
  const targetEnd=now-10,targetStart=targetEnd-600,all=new Map(),cursors=new Set();
  for(const seg of initial.segments)if(seg.end>now-900&&seg.end<=now)all.set(seg.url.href,seg);
  let cursor=targetStart;
  for(let page=0;page<6&&requests<16;page++){
   if(cursors.has(cursor))break;cursors.add(cursor);
   const response=await readView(cursor);
   for(const seg of response.segments)if(seg.end>targetStart&&seg.start<targetEnd)all.set(seg.url.href,seg);
   if(activityIntervalsCover([...all.values()],targetStart,targetEnd))break;
   const discovered=Math.max(cursor,...response.segments.map(x=>x.end));
   const next=Number.isSafeInteger(response.next)&&response.next>cursor&&response.next<=now?response.next:discovered;
   if(next<=cursor||next>now)break;cursor=next;
  }
  const window=contiguousRecentWindow([...all.values()],now);
  if(!window)return partial||{activityStage:all.size?"時刻指定履歴不足（連続1分未満）":"過去履歴接続先未受信"};
  const end=window.end,from=Math.max(window.start,end-600);
  const intervals=[...all.values()].filter(x=>x.end>from&&x.start<end).sort((a,b)=>a.start-b.start);
  if(intervals.length>22-requests)return partial||{activityStage:"履歴取得上限"};
  // Only count completed segments, never claim continuous coverage of missing intervals.
  const completed=[];
  for(let i=0;i<intervals.length;i+=3){
   await Promise.all(intervals.slice(i,i+3).map(async seg=>{
    for await(const chunk of frames(seg.url))record(chunk);
    completed.push(seg);
   }));
  }
  if(unknownTime||!activityIntervalsCover(completed,from,end))return partial||{activityStage:"履歴時刻または範囲不足"};
  const result=activityAggregate(events,end,from),measured=recentActivityCount(events,from,end);
  if(result.active10m==null&&result.active60s==null&&partial)return partial;
  return {...result,...measured,activitySampleEnd:end,activityStage:result.active10m!=null?"10分履歴取得済み":result.active60s!=null?"10分履歴不足・1分実測取得済み":"投稿者ID欠落"};
 }catch(e){return partial||{activityStage:historyStage+"："+diagnostic(e)};}
}
function watchStartRequest(){return {type:"startWatching",data:{stream:{quality:"abr",protocol:"hls",latency:"low",chasePlay:false},room:{protocol:"webSocket",commentable:false},reconnect:false}};}
function watchErrorLabel(message){
 const code=String(message?.data?.code??message?.data?.reason??"");
 return /^[A-Z][A-Z0-9_]{1,60}$/.test(code)?code:"詳細なし";
}
async function fetchNicoStatistics(endpoint,wantActivity=false,startedAt="",onProgress=null){
 if(!endpoint)return {watchStage:"視聴接続先未取得"};
 let ws;
 try{
  // A single deadline covers the handshake and short read. Do not abort
  // a successful upgraded connection at the old four-second deadline.
  const signal=AbortSignal.timeout(68000);
  const response=await nicoFetchNoRedirect(endpoint,{headers:{Upgrade:"websocket",Origin:"https://live.nicovideo.jp"},signal});
  ws=response.webSocket;
  if(!ws){const status=response.status;try{await response.body?.cancel();}catch{}return {watchStage:"視聴接続 HTTP "+status};}
  return await new Promise(resolve=>{
   let done=false,latest=null,timer,seatTimer,viewReceived=false,activityRunning=false,activity=null,activityStage="",watchStage="接続成功・statistics未受信";
   function finish(reason){if(done)return;done=true;clearTimeout(timer);clearInterval(seatTimer);signal.removeEventListener("abort",onAbort);try{ws.close(1000,"statistics complete");}catch{}resolve({...latest,...activity,watchStage:latest?(latest.advertising!=null&&latest.gift!=null?"広告・ギフト受信済み":"statistics受信・広告またはギフトなし"):reason||watchStage,activityStage:activityStage||"コメント履歴接続先未取得"});}
   function onAbort(){finish("視聴通信タイムアウト");}
   function maybeFinish(){if(latest?.advertising!=null&&latest?.gift!=null&&(!wantActivity||(viewReceived&&!activityRunning)))finish();}
   function send(value){if(done)return;try{ws.send(JSON.stringify(value));}catch{finish("視聴メッセージ送信失敗");}}
   timer=setTimeout(()=>finish(),65000);
   signal.addEventListener("abort",onAbort,{once:true});
   ws.addEventListener("close",event=>{if(activityRunning){watchStage="視聴接続終了・履歴取得中";return;}finish("視聴接続切断 "+(Number.isInteger(event.code)?event.code:"詳細なし"));});
   ws.addEventListener("error",()=>{if(activityRunning){watchStage="視聴接続エラー・履歴取得中";return;}finish("視聴接続エラー");});
   ws.addEventListener("message",event=>{
    if(done)return;
    let raw=event.data;
    if(raw instanceof ArrayBuffer){if(raw.byteLength>65536)return;raw=new TextDecoder().decode(raw);}
    if(typeof raw!=="string"||raw.length>65536)return;
    const stat=parseStatsMessage(raw);
    if(stat){latest={advertising:stat.advertising??latest?.advertising??null,gift:stat.gift??latest?.gift??null,visitors:stat.visitors??latest?.visitors??null,comments:stat.comments??latest?.comments??null};try{onProgress?.(latest);}catch{}maybeFinish();return;}
    try{
     const message=JSON.parse(raw);
     if(message.type==="ping")send({type:"pong"});
     else if(message.type==="seat"){clearInterval(seatTimer);const seconds=Math.max(10,Math.min(300,Number(message.data?.keepIntervalSec)||30));seatTimer=setInterval(()=>send({type:"keepSeat"}),seconds*1000);}
     else if(message.type==="messageServer"&&wantActivity&&!viewReceived){
      const view=activityFeedUrl(message.data?.viewUri);
      if(view){viewReceived=true;activityRunning=true;activityStage="コメント履歴取得中";
       sampleNicoActivity(view.href,startedAt).then(result=>{if(done)return;activity=result;activityRunning=false;activityStage=result?.activityStage||"コメント履歴取得失敗";maybeFinish();}).catch(()=>{if(done)return;activityRunning=false;activityStage="コメント履歴取得失敗";maybeFinish();});
      }else activityStage="コメント履歴URL形式未対応";
     }else if(message.type==="disconnect"||message.type==="error"){if(activityRunning)watchStage="視聴サーバー "+watchErrorLabel(message);else finish("視聴サーバー "+watchErrorLabel(message));}
    }catch{}
   });
   try{ws.accept();send(watchStartRequest());}catch{finish("視聴接続初期化失敗");}
  });
 }catch(e){try{ws?.close(1000,"statistics unavailable");}catch{}return {watchStage:"視聴接続: "+diagnostic(e)};}
}

function publicNicoDetail(html,id,selectedObservedAt748){
 for(const tag of String(html||"").matchAll(/<[^>]+\bid\s*=\s*(["'])embedded-data\1[^>]*>/gi)){
  const attr=tag[0].match(/\bdata-props\s*=\s*(["'])([\s\S]*?)\1/i)?.[2];if(!attr)continue;
  try{const data=JSON.parse(attr.replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&"));
   const p=data?.program;if(!p||liveId(p.nicoliveProgramId??p.programId??p.liveId??p.id?.value??p.id)!==id)continue;
   const status=String(p.schedule?.status??p.liveStatus??p.status??"").toUpperCase();if(status&&!["ON_AIR","ONAIR","LIVE","ON AIR"].includes(status))continue;
   const stats=p.statistics??p.stats??data.statistics??{},v=contributionFromRecords(p,data),images=programThumbnailCandidates(p,data);
   const brand=new Set(imageCandidates(...nicoSupplierImageFields(p,data)).map(rankingImageUrl).filter(Boolean));
   const posters=nicoMetaImageValues(html,id,true).map(rankingImageUrl).filter(url=>url&&!brand.has(url)&&!nicoBrandImage(url));
   const screenshotThumbnails=imageCandidates(p.screenshot?.urlSet,p.screenshot?.urls,p.screenshot,p.thumbnail?.screenshot).map(rankingImageUrl).filter(url=>url&&!brand.has(url)&&!nicoBrandImage(url));
   const programThumbnails=[...new Set([...screenshotThumbnails,...posters,...nicoProgramThumbnails(p,data),...imageCandidates(p.thumbnail?.large,p.thumbnail?.middle,p.thumbnail?.small).map(rankingImageUrl).filter(v=>v&&!brand.has(v)&&!nicoBrandImage(v))])].slice(0,12);
   const detail={channelOwner:nicoChannelOwner(p,data),providerKind:nicoProviderKind(p,data),title:clean(p.title,180),publicViewer:['ON_AIR','ONAIR','LIVE','ON AIR'].includes(status)&&p.isPrivate!==true&&p.isTest!==true&&p.isFollowerOnly!==true,music:/歌枠|歌ってみた|カラオケ|歌唱|音楽|楽曲|演奏|music concert|singing|karaoke/i.test([p.title,...(Array.isArray(p.tags)?p.tags.map(t=>typeof t==='string'?t:t?.text??t?.name??''):[])].join(' ')),programThumbnails,profileUrl:nicoProfile(p),historyOwner:nicoOwnerForHistory(p),name:clean(p.supplier?.name??p.programProvider?.name,80),advertising:v.advertising,gift:v.gift,visitors:count(stats.watchCount??stats.visitorCount??stats.viewers??stats.viewCount??p.watchCount),comments:count(stats.commentCount??stats.comments??p.commentCount),startedAt:time(p.schedule?.beginTime??p.beginTime??p.beginAt??p.startTime??p.startedAt),scheduledEndAt:time(p.schedule?.endTime??p.schedule?.endAt??p.endTime??p.endAt),thumbnailUrl:images[0]||"",thumbnailCandidates:images,statisticsEndpoint:statisticsEndpoint(data,id)};
   if(Number.isSafeInteger(selectedObservedAt748)){const meta=nicoViewerMeta748(p,data,detail,selectedObservedAt748,Date.parse(detail.startedAt));if(meta)detail.viewerMeta748=meta;}
   return detail;
  }catch{}
 }
 return null;
}
// Bounded lookups with per-program Cache API entries. No shared I/O promises.
async function enrichPublicNico(rows,origin){
 const candidates=rows.slice(0,10).filter(r=>!r.profileUrl||!r.thumbnailUrl||r.advertising==null||r.gift==null||r.active10m==null||!r.startedAt||r.visitors==null||r.comments==null);
 const missing=[];
 function apply(row,detail){if(!detail)return;for(const k of ["name","profileUrl","historyOwner","channelOwner","providerKind","advertising","gift","visitors","comments","startedAt","thumbnailUrl","active10m","active60s","activitySampleEnd"])if((row[k]==null||row[k]==="")&&detail[k]!=null&&detail[k]!=="")row[k]=detail[k];row.thumbnailCandidates=[...new Set([row.thumbnailUrl,...(row.thumbnailCandidates||[]),...(detail.thumbnailCandidates||[])].filter(Boolean))].slice(0,8);row.programThumbnails=[...new Set([...(detail.programThumbnails||[]),...(row.programThumbnails||[])])].slice(0,8);}
 const rotation=Math.floor(Date.now()/10000)%10;const ordered=[...candidates].sort((a,b)=>((rows.indexOf(a)-rotation+10)%10)-((rows.indexOf(b)-rotation+10)%10));
 for(const row of ordered){const key=new Request(origin+"/__cache/nico-detail/"+row.liveId+"?r58");try{const cached=await caches.default.match(key);if(cached){apply(row,await cached.json());continue;}}catch{}missing.push({row,key});}
 await Promise.all(missing.slice(0,3).map(async({row,key})=>{
  let detail=null;
  try{detail=publicNicoDetail(await fetchBounded("https://live.nicovideo.jp/watch/"+row.liveId,{headers:{accept:"text/html"}}),row.liveId);if(detail)delete detail.statisticsEndpoint;}catch{}
  apply(row,detail);
  try{await caches.default.put(key,json(detail,200,"public, max-age="+(detail?120:60)));}catch{}
 }));

}

function parseArchiveRanking(html,service){
 // Adapted from worker/index.mjs: rankingEntries + rank in the supplied archive.
 const root={links:new Set()},entries=[];let node=root;
 const source=String(html).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,"");
 for(const [token] of source.matchAll(/<!--[^]*?-->|<(?:[^>"']|"[^"]*"|'[^']*')+>|[^<]+/g)){
  if(token.startsWith("<!--")||token.startsWith("<!"))continue;
  const tag=token.match(/^<(\/?)([a-z][\w-]*)/i);
  if(!tag){for(const part of token.split("\n")){const text=part.trim().replaceAll("&amp;","&").replaceAll("&quot;",'"').replaceAll("&#39;","'").replaceAll("&nbsp;"," ").trim();if(text)entries.push({text,node});}continue;}
  const name=tag[2].toLowerCase();
  if(tag[1]){let end=node;while(end.parent&&end.name!==name)end=end.parent;if(end.parent)node=end.parent;continue;}
  const child={name,parent:node,links:new Set()};
  const attrs=token.replace(/%2f/ig,"/").replace(/%3a/ig,":");
  const id=service==="nico"?attrs.match(/\blv(\d{5,15})\b/i)?.[1]:attrs.match(/(?:https?:)?\/\/(?:www\.)?kick\.com\/([a-z0-9_-]{1,40})(?=[/?#"'&\s]|$)/i)?.[1];
  if(id){const key=service==="nico"?"lv"+id:id.toLowerCase();for(let p=child;p;p=p.parent)p.links.add(key);}
  if(name==="img"){
   const image=(attrs.match(/\s(?:data-src|data-original)\s*=\s*["']([^"']+)["']/i)?.[1]||attrs.match(/\ssrc\s*=\s*["']([^"']+)["']/i)?.[1]||"").replaceAll("&amp;","&");
   const url=image.startsWith("//")?"https:"+image:image;
   const trusted=service==="nico"?/^https:\/\/(?:[a-z0-9-]+\.)*(?:nimg|simg)\.jp\/[^\s<>\\]+$/i.test(url):/^https:\/\/(?:images|files)\.kick\.com\/[^\s<>\\]+$/i.test(url);
   if(trusted&&!/profile|avatar|banner|usericon|channel-icon/i.test(url))for(let p=child;p&&!p.thumbnail;p=p.parent)p.thumbnail=url;
  }
  if(!/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(name)&&!token.endsWith("/>"))node=child;
 }
 const unit=service==="nico"?"ポイント":"人視聴中",pattern=new RegExp("^([0-9,]+)\\s*"+unit+"$"),seen=new Set(),rows=[];
 for(let i=2;i<entries.length&&rows.length<200;i++){
  const separate=entries[i].text===unit,m=pattern.exec(separate?entries[i-1].text+unit:entries[i].text);if(!m)continue;
  const at=separate?i-1:i,title=entries[at-2],channel=entries[at-1];if(!title||!channel)continue;
  const value=Number(m[1].replaceAll(",",""));if(!Number.isSafeInteger(value)||value<0)continue;
  let box=title.node;while(box&&!box.links.size)box=box.parent;
  if(!box||box.links.size!==1)continue;
  const id=[...box.links][0];if(seen.has(id)||service==="kick"&&["categories","browse","login","signup","settings","search","about","terms","privacy"].includes(id))continue;
  // Require title, channel and value to share a container with exactly one broadcast.
  let card=title.node;const includes=(outer,inner)=>{for(let p=inner;p;p=p.parent)if(p===outer)return true;return false;};
  while(card&&(!includes(card,channel.node)||!includes(card,entries[i].node)||!card.links.size))card=card.parent;
  if(!card||card===root||card.links.size!==1||!card.links.has(id))continue;
  seen.add(id);
  const image=card.thumbnail||box.thumbnail||"";
  rows.push(service==="nico"?{liveId:id,title:title.text.slice(0,240),name:channel.text.slice(0,80),momentum:value,thumbnailUrl:image}:{id,title:title.text.slice(0,250),name:channel.text.slice(0,100),viewers:value,thumbnail:image,url:"https://kick.com/"+id});
 }
 return rows;
}
function parseArchiveRss(xml){
 const images=new Map();
 for(const [item] of String(xml).matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)){
  const id=item.match(/<link>[^<]*?\b(lv\d{5,15})\b/i)?.[1];
  const url=item.match(/<media:thumbnail\b[^>]*?\burl=["'](https:\/\/[^"']+)["']/i)?.[1]?.replaceAll("&amp;","&");
  if(id&&url&&/^https:\/\/(?:[a-z0-9-]+\.)*(?:nimg|simg)\.jp\/[^\s<>\\]+$/i.test(url))images.set(id,url);
 }
 return images;
}
function selectRankingSource(results){
 const usable=results.filter(x=>x.rows.length>0);
 return usable.find(x=>x.rows.length>=10)||usable.sort((a,b)=>b.rows.length-a.rows.length)[0]||null;
}
function selectNicoReference(results){
 const reference=results.find(r=>r.source.name==="nico-ran.stream");
 const hasValue=v=>Number.isSafeInteger(v)&&v>=0;
 // Prefer this source only when a full list with actual program-level data is available.
 if(reference?.rows.length>=10&&reference.rows.slice(0,10).some(r=>hasValue(r.active10m))&&reference.rows.slice(0,10).some(r=>hasValue(r.advertising)||hasValue(r.gift)))return reference;
 return null;
}
function nicoReferenceCoverage(rows,reference){
 const ids=new Set((reference?.rows||[]).map(x=>x.liveId));
 const values=k=>rows.filter(x=>Number.isSafeInteger(x[k])&&x[k]>=0).length;
 return {referenceStatus:reference?.reason||"取得済み",matched:rows.filter(x=>ids.has(x.liveId)).length,total:rows.length,advertising:values("advertising"),gift:values("gift"),active10m:values("active10m")};
}
async function fetchNicoReferencePage(origin,source){
 const key=new Request(origin+"/__cache/nico-ran-public-r41");
 try{const hit=await caches.default.match(key);if(hit)return await hit.json();}catch{}
 let result;
 try{
  const html=await fetchBounded(source.url,{headers:{accept:"text/html,application/json;q=0.9"}});
  const cards=parseNicoRanCards(html);
  // Do not treat watch links alone or event points as program statistics.
  let structured=[];try{structured=unique(extractJsonRows(JSON.parse(html)));}catch{}
  if(!structured.length)structured=parseRankingPage(html);
  const lookup=new Map(structured.map(row=>[row.liveId,row]));
  const rows=cards.map(card=>{const old=lookup.get(card.liveId)||{};const out={...old};for(const [k,v] of Object.entries(card))if(v!=null&&v!=="")out[k]=v;return out;});
  const known=new Set(rows.map(row=>row.liveId));for(const row of structured){if(!known.has(row.liveId)&&[row.advertising,row.gift,row.active10m].some(v=>Number.isSafeInteger(v)&&v>=0)){rows.push(row);known.add(row.liveId);}}
  result={source,rows,reason:rows.length?"取得済み":"番組別の公開統計がHTMLにありません"};
 }catch(e){result={source,rows:[],reason:"接続失敗: "+diagnostic(e)};}
 try{await caches.default.put(key,json(result,200,"public, max-age=60"));}catch{}
 return result;
}
function nicoAccountIdentity(row){const ids=new Set();const m=typeof row.profileUrl==="string"?/^https:\/\/(?:www\.)?nicovideo\.jp\/user\/([1-9]\d{0,14})\/?$/.exec(row.profileUrl):null;if(m)ids.add(m[1]);if(/^[1-9]\d{0,14}$/.test(String(row.userId??"")))ids.add(String(row.userId));if(/^[1-9]\d{0,14}$/.test(String(row.historyOwner??"")))ids.add(String(row.historyOwner));if(row.providerKind==="channel"||row.channelOwner){const id=String(row.channelOwner??"");return {userId:"",channelId:/^[1-9]\d{0,14}$/.test(id)?id:""};}return {userId:ids.size===1?[...ids][0]:"",channelId:""};}

function chooseNicoRows(archive,readPage,readJson,html){
 let rows=[];
 try{if(archive)rows=readPage(html,true);}catch{}
 if(rows.length>=10)return rows;
 try{const structured=readJson(html);if(structured.length>rows.length)rows=structured;}catch{}
 try{const alternate=readPage(html,false);if(alternate.length>rows.length)rows=alternate;}catch{}
 return rows;
}
function nicoRetrySeconds(reason){return /^HTTP (403|429)$/.test(reason)?300:/^HTTP 5\d\d$/.test(reason)||reason==="タイムアウト"?90:60;}
async function collectNicoSources(sources,read){
 return Promise.all(sources.map(async source=>{try{const result=await read(source);return result&&Array.isArray(result.rows)?result:{source,rows:[],reason:"番組データなし"};}catch(e){return {source,rows:[],reason:"取得処理失敗: "+diagnostic(e)};}}));
}
async function readNicoRankingSource(origin,source){
 const key=new Request(origin+"/__cache/nico-source-retry-r117/"+encodeURIComponent(source.name));
 try{const hit=await caches.default.match(key);if(hit){const p=await hit.json();if(Number.isFinite(p.retryAt)&&p.retryAt>Date.now())return {source,rows:[],reason:p.reason+"・再試行待ち"};}}catch{}
 let result;
 try{
  if(source.name==="nico-ran.stream")result=await fetchNicoReferencePage(origin,source);
  else{
   const html=await fetchBounded(source.url,{headers:{accept:"text/html,application/json;q=0.9"}});
   // First try a bounded prefix: top ten rows normally occur near the start.
   const head=html.slice(0,768*1024);
   const archive=source.name==="勢いランキング";
   const parsed=chooseNicoRows(archive,(value,strict)=>strict?parseArchiveRanking(value,"nico"):parseRankingPage(value),value=>unique(extractJsonRows(JSON.parse(value))),head);
   let rows=parsed;
   if(rows.length<10&&head.length<html.length&&!archive){
    // Structured JSON or an embedded-data attribute may span the prefix.
    const full=chooseNicoRows(false,(value)=>parseRankingPage(value),value=>unique(extractJsonRows(JSON.parse(value))),html);
    if(full.length>rows.length)rows=full;
   }
   rows=unique(rows.filter(row=>/^lv\d{5,15}$/.test(row?.liveId||"")&&typeof row.title==="string"&&row.title.trim())).slice(0,100);
   if(source.name==="ちくわちゃん"){
    // Metadata is optional; a parser exception cannot invalidate the list.
    try{supplementNicoHtml(head,rows);}catch{}
    try{const images=nicoListingImageMap(head);for(const row of rows.slice(0,10))row.programThumbnails=[...new Set([...(row.programThumbnails||[]),...(images.get(row.liveId)||[])])].slice(0,9);}catch{}
   }
   result={source,rows,reason:rows.length?"":"番組データなし"};
  }
 }catch(e){result={source,rows:[],reason:diagnostic(e)};}
 if(!result.rows.length){
  const reason=String(result.reason||"番組データなし").replace(/^接続失敗: /,""),sec=nicoRetrySeconds(reason);
  try{await caches.default.put(key,json({reason,retryAt:Date.now()+sec*1000},200,"public, max-age="+sec));}catch{}
 }
 return result;
}
function nicoRssCandidates(xml){
 const rows=[],seen=new Set();
 for(const [item] of String(xml||"").matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)){
  const value=key=>item.match(new RegExp("<"+key+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+key+"\\s*>","i"))?.[1]?.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/,"$1").trim()||"";
  const url=value("link").replaceAll("&amp;","&");
  const id=/^https:\/\/live\.nicovideo\.jp\/watch\/(lv\d{5,15})\/?(?:[?#][^\s]*)?$/i.exec(url)?.[1]?.toLowerCase(),title=clean(value("title"));
  if(!id||!title||seen.has(id))continue;
  const status=value("liveStatus")||value("live:status")||value("status");
  if(status&&!/^(?:ON_AIR|ONAIR|LIVE|ON AIR)$/i.test(status))continue;
  seen.add(id);rows.push({liveId:id,title,name:"",thumbnailUrl:"",startedAt:""});
  if(rows.length>=10)break;
 }
 return rows;
}
function nicoVerifiedLiveRow(html,id,title){
 for(const tag of String(html||"").matchAll(/<[^>]+\bid\s*=\s*(["'])embedded-data\1[^>]*>/gi)){
  const attr=tag[0].match(/\bdata-props\s*=\s*(["'])([\s\S]*?)\1/i)?.[2];if(!attr)continue;
  try{
   const data=JSON.parse(attr.replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")),p=data?.program;
   if(!p||liveId(p.nicoliveProgramId??p.programId??p.liveId??p.id?.value??p.id)!==id||p.isOnAir===false)continue;
   const status=String(p.schedule?.status??p.liveStatus??p.status??"").toUpperCase();
   if(!/^(?:ON_AIR|ONAIR|LIVE|ON AIR)$/.test(status)&&!(p.isOnAir===true&&!status))continue;
   const row=jsonRow({...p,title:p.title||title});if(row){const detail=publicNicoDetail(html,id);if(detail)delete detail.statisticsEndpoint;return {...row,...(detail||{}),liveId:id,title:row.title};}
  }catch{}
 }
 return null;
}
async function nicoRssFallback(xml,origin){
 const source={name:"ニコ生公式RSS（放送中確認・暫定）",url:"https://live.nicovideo.jp/recent/rss?tab=live"},rows=[];
 // No extra account or service. At most three public watch-page checks.
 const candidates=nicoRssCandidates(xml).slice(0,3);
 const results=await Promise.all(candidates.map(async r=>{try{return nicoVerifiedLiveRow(await fetchBounded("https://live.nicovideo.jp/watch/"+r.liveId,{headers:{accept:"text/html"}},2*1024*1024),r.liveId,r.title);}catch{return null;}}));
 for(const row of results)if(row)rows.push(row);
 return {source,rows,reason:rows.length?"公式RSSの候補を放送ページで確認":"公式RSSの放送中番組を確認できません"};
}

function directNicoText(v,max=250){return typeof v==="string"?v.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim().slice(0,max):"";}
function directNicoId(v){if(typeof v!=="string")return "";return /^(lv\d{5,15})$/i.exec(v)?.[1].toLowerCase()||/^(?:https:\/\/live\.nicovideo\.jp)?\/watch\/(lv\d{5,15})\/?(?:[?#][^\s]*)?$/i.exec(v)?.[1].toLowerCase()||"";}
function directNicoCount(...xs){for(const x of xs){if(typeof x==="number"&&Number.isSafeInteger(x)&&x>=0)return x;if(typeof x==="string"&&/^\d{1,12}$/.test(x))return Number(x);}return null;}
function directNicoImage(v){return typeof v==="string"&&v.length<2048&&/^https:\/\/(?:[a-z0-9-]+\.)*(?:nimg\.jp|simg\.jp|dlive\.nicovideo\.jp)\/[^\s<>\\]+$/i.test(v)&&!/avatar|profile|user[-_]?icon|channel[-_]?icon|logo|placeholder/i.test(v)?v:"";}
function directNicoWrappedProgram(x){
 const nested=x?.program??x?.liveProgram??x?.contentMeta?.program??x?.contentMeta;
 if(!nested||typeof nested!=="object"||Array.isArray(nested))return x;
 const outer=directNicoId(x.nicoliveProgramId??x.liveId??x.programId??x.contentId??x.id?.value??x.id??x.watchPageUrl??x.watchUrl);
 const inner=directNicoId(nested.nicoliveProgramId??nested.liveId??nested.programId??nested.contentId??nested.id?.value??nested.id??nested.watchPageUrl??nested.watchUrl);
 if(outer&&inner&&outer!==inner)return null;
 if(!outer&&!inner)return x;
 return {...nested,nicoliveProgramId:inner||outer,supplier:nested.supplier??nested.programProvider??nested.provider??x.supplier??x.programProvider??x.provider,statistics:nested.statistics??nested.stats??x.statistics??x.stats,isOnAir:nested.isOnAir??x.isOnAir};
}
function directNicoProgram(p){
 if(!p||typeof p!=="object"||Array.isArray(p))return null;
 const id=directNicoId(p.nicoliveProgramId??p.liveId??p.programId??p.contentId??p.id?.value??p.id??p.watchPageUrl??p.watchUrl);
 const title=directNicoText(p.title??p.programTitle);if(!id||!title)return null;
 const status=String(p.schedule?.status??p.liveStatus??p.broadcastStatus??p.status??"").toUpperCase().replace(/[-_ ]/g,"");
 if(p.isOnAir===false||(status&&!["ONAIR","LIVE","LIVING"].includes(status)))return null;
 const confirmed=p.isOnAir===true||["ONAIR","LIVE","LIVING"].includes(status);
 const provider=p.supplier??p.programProvider??p.provider??p.broadcaster??{},stats=p.statistics??p.stats??{};
 const type=String(provider.programProviderType??provider.supplierType??provider.type??"").toLowerCase(),pid=String(provider.programProviderId??provider.supplierId??provider.id??"");
 let profileUrl="",userId="",channelId="";
 if(/^[1-9]\d{0,14}$/.test(pid)&&type==="user"){userId=pid;profileUrl="https://www.nicovideo.jp/user/"+pid;}else if(/^(?:ch)?[1-9]\d{0,14}$/.test(pid)&&type==="channel"){channelId=pid.replace(/^ch/,"");profileUrl="https://ch.nicovideo.jp/ch"+channelId;}
 let startedAt="";const start=p.schedule?.beginTime??p.beginTime??p.startTime??p.startedAt??p.beginAt;const t=typeof start==="number"?(start<1e12?start*1000:start):typeof start==="string"?Date.parse(start):NaN;if(Number.isFinite(t)&&t>0&&t<Date.now()+30000)startedAt=new Date(t).toISOString();
 const images=[p.screenshot?.url,p.screenshot?.urlSet?.large,p.thumbnail?.screenshot?.large,p.thumbnail?.screenshot,p.thumbnail?.large,p.thumbnail?.middle,p.thumbnail?.small,p.thumbnailUrl,p.thumbnail].map(directNicoImage).filter(Boolean);
 return {id,title,name:directNicoText(provider.name??p.broadcasterName??p.providerName,100),profileUrl,userId,channelId,providerKind:['channel','official'].includes(type)?'channel':type==='user'?'user':'',programKind:['user','official','channel'].includes(type)?type:'unknown',startedAt,confirmed,visitors:directNicoCount(stats.watchCount,stats.visitors,stats.viewers,p.watchCount,p.viewCounter,p.visitors),comments:directNicoCount(stats.commentCount,stats.comments,p.commentCount,p.comments),advertising:directNicoCount(stats.advertisingPoint,stats.totalAdPoints,stats.totalNicoadPoints,p.advertisingPoint,p.totalAdPoints),gift:directNicoCount(stats.giftPoint,stats.totalGiftPoints,p.giftPoint,p.totalGiftPoints),thumbnail:images[0]||"",thumbnailCandidates:[...new Set(images)],programThumbnails:[...new Set(images)],url:"https://live.nicovideo.jp/watch/"+id};
}
function directNicoDecode(v){return v.replace(/&quot;|&#34;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");}
function directNicoPayloads(raw){
 const payloads=[];if(typeof raw!=="string"||!raw||raw.length>6*1024*1024)return payloads;
 try{payloads.push(JSON.parse(raw));return payloads;}catch{}
 for(const m of raw.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(/application\/(?:ld\+)?json|__NEXT_DATA__|__INITIAL_STATE__/i.test(m[1]))try{payloads.push(JSON.parse(m[2]));}catch{}if(payloads.length>=8)break;}
 for(const m of raw.matchAll(/\bdata-(?:props|state)\s*=\s*(["'])([\s\S]*?)\1/gi)){try{payloads.push(JSON.parse(directNicoDecode(m[2])));}catch{}if(payloads.length>=12)break;}
 return payloads;
}
function directNicoList(raw){
 const known=new Map(),rejected=new Set();let visited=0;
 function put(row){if(!row)return;const old=known.get(row.id);if(!old||(!old.confirmed&&row.confirmed))known.set(row.id,row);else if(old.confirmed===row.confirmed){for(const k of ["name","profileUrl","userId","channelId","providerKind","startedAt","visitors","comments","advertising","gift","thumbnail"])if((old[k]==null||old[k]==="")&&row[k]!=null&&row[k]!=="")old[k]=row[k];}}
 function walk(x,d){if(d>16||++visited>20000||!x||typeof x!=="object"||known.size>=250)return;if(Array.isArray(x)){for(const y of x)walk(y,d+1);return;}const p=directNicoWrappedProgram(x);const status=String(p?.schedule?.status??p?.liveStatus??p?.broadcastStatus??p?.status??"").toUpperCase().replace(/[-_ ]/g,""),id=directNicoId(p?.nicoliveProgramId??p?.liveId??p?.programId??p?.contentId??p?.id?.value??p?.id);if(id&&(p?.isOnAir===false||["ENDED","PAST","RESERVED","FINISHED","NOTSTARTED","CLOSED"].includes(status)))rejected.add(id);put(directNicoProgram(p));for(const k of Object.keys(x))if(!["__proto__","constructor","prototype"].includes(k))walk(x[k],d+1);}
 for(const p of directNicoPayloads(raw))walk(p,0);
 if(typeof raw==="string"&&known.size<250){const safe=raw.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,"");for(const m of safe.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){const id=directNicoId(m[1].match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2]);if(!id||known.has(id))continue;const title=directNicoText(m[1].match(/\b(?:title|aria-label)\s*=\s*(["'])(.*?)\1/i)?.[2]||m[2]);if(!title||/^(視聴|見る|開く|放送ページ|LIVE|lv\d+)$/i.test(title))continue;known.set(id,{id,title,confirmed:false});if(known.size>=250)break;}
 for(const [item] of safe.matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)){const val=k=>item.match(new RegExp("<"+k+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+k+"\\s*>","i"))?.[1]?.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/,"$1").trim()||"";const id=directNicoId(val("link")),title=directNicoText(val("title")),status=val("liveStatus")||val("status");if(!id||!title||known.has(id)||status&&!/^(?:ON_AIR|ONAIR|LIVE|ON AIR)$/i.test(status))continue;known.set(id,{id,title,confirmed:false});if(known.size>=250)break;}}
 return [...known.values()].filter(r=>!rejected.has(r.id));
}
function directNicoWatch(raw,id){for(const payload of directNicoPayloads(raw)){const p=directNicoWrappedProgram(payload?.data?.program?payload.data:payload);const r=directNicoProgram(p);if(r?.id===id&&r.confirmed)return r;}return null;}
async function collectDirectNico(read,limit=10,watchLimit=3,offset=0,keep=limit){
 const urls=[["公式ランキング","https://live.nicovideo.jp/ranking"],["公式おすすめ一覧","https://live.nicovideo.jp/front/api/v1/recommend-contents?recipe=live_top_guest&v=2&site=nicolive&content_meta=true&frontend_id=9"],["公式RSS","https://live.nicovideo.jp/recent/rss?tab=live"]];
 const rows=new Map(),pending=new Map(),diagnostics=[];let pause=0;
 function add(r){if(r.confirmed){const old=rows.get(r.id);if(!old)rows.set(r.id,r);else for(const k of ["name","startedAt","profileUrl","userId","channelId","providerKind","visitors","comments","advertising","gift","thumbnail"])if((old[k]==null||old[k]==="")&&r[k]!=null&&r[k]!=="")old[k]=r[k];pending.delete(r.id);}else if(!rows.has(r.id)&&!pending.has(r.id))pending.set(r.id,r);}
 for(const [name,url] of urls){if(rows.size>=limit||pause)break;try{const raw=await read(url);const parsed=directNicoList(raw);for(const r of parsed)add(r);diagnostics.push({source:name,count:parsed.filter(r=>r.confirmed).length,candidates:parsed.length,reason:parsed.length?"取得済み":"番組データなし"});}catch(e){const reason=/^HTTP \d{3}$/.test(e?.message||"")?e.message:"通信・形式エラー";diagnostics.push({source:name,count:0,reason});if(/^HTTP (403|429)$/.test(reason))pause=300000;}}
 if(!pause&&rows.size<limit&&pending.size){const list=[...pending.values()],start=Math.max(0,offset)%list.length,n=Math.min(watchLimit,list.length,limit-rows.size);for(let i=0;i<n;i++){const candidate=list[(start+i)%list.length];try{const verified=directNicoWatch(await read("https://live.nicovideo.jp/watch/"+candidate.id),candidate.id);if(verified)add(verified);}catch(e){if(/^HTTP (403|429)$/.test(e?.message||"")){pause=300000;break;}}}}
 const output=[...rows.values()].slice(0,keep).map(({confirmed,...r})=>r);
 return {rows:output,diagnostics,pause,source:"ニコニコ生放送・公式直接取得",partial:output.length<limit};
}
let directNicoPauseUntil=0;
async function nicoRanking(origin,keep=10){
 const pauseKey=new Request(origin+"/__cache/nico-direct-pause-r118");
 try{const cached=await caches.default.match(pauseKey);if(cached){const value=await cached.json();if(Number.isFinite(value.until))directNicoPauseUntil=Math.max(directNicoPauseUntil,value.until);}}catch{}
 if(Date.now()<directNicoPauseUntil)return {status:"error",message:"ニコ生公式取得制限・再試行待ち",entries:[]};
 const result=await collectDirectNico(url=>fetchBounded(url,{headers:{accept:"text/html,application/json,application/rss+xml"}},2*1024*1024),10,3,Math.floor(Date.now()/60000)*3,keep);
 if(result.pause){directNicoPauseUntil=Date.now()+result.pause;try{await caches.default.put(pauseKey,json({until:directNicoPauseUntil},200,"public, max-age="+Math.ceil(result.pause/1000)));}catch{}}
 if(!result.rows.length)return {status:"error",message:"ニコ生公式直接取得失敗（"+result.diagnostics.map(x=>x.source+": "+x.reason).join("／")+"）",entries:[],sourceDiagnostics:result.diagnostics};
 const rows=result.rows.map(r=>({...r,liveId:r.id,thumbnailUrl:r.thumbnail}));
 if(!result.pause)try{await enrichPublicNico(rows,origin);}catch{}
 const entries=rows.map(r=>({...r,thumbnail:r.providerKind==="channel"?(r.programThumbnails?.[0]||""):r.thumbnailUrl||r.thumbnail||"",momentum:null}));
 return {source:result.source,sourceUrl:"https://live.nicovideo.jp/ranking",directNico:true,complete:false,fallback:result.partial,metric:"公式公開データ・独自総合勢い（取得済み候補）",sourceDiagnostics:result.diagnostics,fetchedAt:new Date().toISOString(),entries};
}
async function kickRanking(env,limit=10){
 if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)return publicKickRanking("Kick公式API認証未設定",limit);
 const access=await kickToken(env);let cursor=null,complete=false,excluded=0;const seen=new Set(),rows=[];
 for(let page=0;page<3;page++){const url=new URL("https://api.kick.com/public/v2/livestreams");url.searchParams.set("limit","1000");url.searchParams.set("language_code","ja");if(cursor)url.searchParams.set("cursor",cursor);
 const result=kickPage(JSON.parse(await fetchBounded(url,{headers:{authorization:"Bearer "+access,accept:"application/json"}})));rows.push(...result.entries);excluded+=result.excluded;cursor=result.cursor;if(!cursor){complete=result.complete;break;}if(seen.has(cursor))break;seen.add(cursor);}
 return {source:"Kick公式API",sourceUrl:"https://kick.com/",complete:complete&&excluded===0,metric:"日本語配信・同時視聴者数順",fetchedAt:new Date().toISOString(),entries:rankKick(rows,limit)};
}
function kickChatTime(value){
 if(typeof value!=="string")return NaN;
 // Kick's older public endpoint uses timezone-less UTC timestamps.
 return Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?$/.test(value)?value.replace(" ","T")+"Z":value);
}
function kickChatId(value){
 if(typeof value==="number")return Number.isSafeInteger(value)&&value>0?String(value):"";
 return typeof value==="string"&&value.length<=128&&/^[a-zA-Z0-9_-]+$/.test(value)?value:"";
}
function recentKickSample(payload,roomId,startedAt,now,terminal=false){
 const messages=payload?.data?.messages;
 if(!Array.isArray(messages)||!messages.length||messages.length>16000||!Number.isFinite(startedAt)||startedAt>now)return null;
 const windows=[30,15,10,5].filter(sec=>now-startedAt>=sec*1000).map(sec=>({sec,cutoff:now-sec*1000,covered:false,uncertain:false,ids:new Set()}));
 const activity=[600,300,180,60,30].filter(sec=>now-startedAt>=sec*1000).map(sec=>({sec,cutoff:now-sec*1000,covered:false,uncertain:false,senders:new Set()}));
 // A newly started stream can have a shorter, explicitly labelled activity window.
 if(!activity.length&&now-startedAt>=1000)activity.push({sec:Math.floor((now-startedAt)/1000),cutoff:startedAt,covered:false,uncertain:false,senders:new Set()});
 const ids=new Set();let valid=0;
 for(const msg of messages){
  const at=kickChatTime(msg?.created_at),id=kickChatId(msg?.id);
  // Messages newer than the fixed sample time are outside this sample.
  if(Number.isFinite(at)&&at>now)continue;
  const invalid=!msg||typeof msg!=="object"||!id||!Number.isFinite(at)||(msg.chatroom_id!=null&&(!roomId||String(msg.chatroom_id)!==String(roomId)));
  if(invalid){for(const v of [...windows,...activity])if(!Number.isFinite(at)||at>v.cutoff)v.uncertain=true;continue;}
  valid++;
  for(const v of [...windows,...activity])if(at<=v.cutoff)v.covered=true;
  if(msg.type!=null&&!["message","reply","celebration"].includes(msg.type)){for(const v of [...windows,...activity])if(at>v.cutoff)v.uncertain=true;continue;}
  if(ids.has(id))continue;ids.add(id);
  for(const v of windows)if(at>v.cutoff)v.ids.add(id);
  const sender=kickChatId(msg.sender?.id??msg.sender?.user_id);
  for(const v of activity)if(at>v.cutoff){if(sender&&/^[1-9]\d*$/.test(sender))v.senders.add(sender);else v.uncertain=true;}
 }
 if(!valid)return null;
 const chatCounts=Object.fromEntries(windows.filter(v=>(v.covered||terminal)&&!v.uncertain).map(v=>[v.sec,v.ids.size]));
 const chatWindowSeconds=[30,15,10,5].find(sec=>Number.isSafeInteger(chatCounts[sec]))??null;
 const active=activity.find(v=>(v.covered||terminal)&&!v.uncertain);
 const full=active?.sec===600;
 return {receivedComments:chatWindowSeconds===null?null:chatCounts[chatWindowSeconds],chatCounts,activeUsers:full?active.senders.size:null,activeRecentUsers:active?.senders.size??null,activeRecentSeconds:active?.sec??null,chatPartial:chatWindowSeconds===null,activePartial:!full,chatStage:chatWindowSeconds===null?"短時間のチャット履歴を確認中":"直近"+chatWindowSeconds+"秒の履歴範囲確認済み",activeStage:full?"直近10分の履歴範囲確認済み":active?"直近"+active.sec+"秒の実測取得済み・10分集計中":"アクティブ履歴確認中",chatWindowSeconds,activeWindowSeconds:600,sampledAt:new Date(now).toISOString()};
}
function kickHistoryError(e){
 const msg=String(e?.message||"");
 if(/^HTTP \d{3}$/.test(msg))return msg;
 if(e?.name==="TimeoutError"||e?.name==="AbortError")return "タイムアウト";
 if(e instanceof SyntaxError)return "JSON応答形式不正";
 const labels={"channel not verified live":"配信者情報・ライブ状態不一致","stream identity mismatch":"放送開始時刻不一致","公開チャット履歴なし":"有効な履歴なし","chat history format":"履歴応答形式不正","chat history timestamp":"履歴の時刻形式不正"};
 return labels[msg]||(/redirect/i.test(msg)?"リダイレクト拒否":e instanceof TypeError?"ネットワーク接続失敗":diagnostic(e));
}
function kickVerifiedIdentity(channel,row){
 const c=channel?.data&&typeof channel.data==="object"&&!Array.isArray(channel.data)?channel.data:channel;
 const slug=typeof c?.slug==="string"?c.slug.toLowerCase():"";
 const channelId=kickChatId(c?.id??c?.channel_id),room=kickChatId(c?.chatroom?.id??c?.chatroom_id);
 if(slug!==row.id||!/^\d+$/.test(channelId))throw Error("channel not verified live");
 if(c?.user_id&&row.kickOfficialId&&Number(c.user_id)!==row.kickOfficialId)throw Error("channel not verified live");
 const live=c?.livestream;
 if(live?.is_live===false||c?.is_live===false)throw Error("channel not verified live");
 const raw=live?.start_time??live?.created_at??live?.started_at;
 const actual=Number.isFinite(kickChatTime(raw))?new Date(kickChatTime(raw)).toISOString():time(raw);
 const known=Number.isFinite(kickChatTime(row.startedAt))?new Date(kickChatTime(row.startedAt)).toISOString():time(row.startedAt);
 if(actual&&known&&Math.abs(Date.parse(actual)-Date.parse(known))>180000)throw Error("stream identity mismatch");
 const startedAt=known||actual;
 if(!startedAt)throw Error("stream identity mismatch");
 return {channelId,room,startedAt};
}
async function readKickHistoryPage(identity,cursor,readJson){
 const legacy=new URL("https://kick.com/api/v2/channels/"+identity.channelId+"/messages");
 if(cursor)legacy.searchParams.set("cursor",cursor);
 try{
  const payload=await readJson(legacy);
  if(!Array.isArray(payload?.data?.messages))throw Error("chat history format");
  return payload;
 }catch(e){
  if(cursor||/^HTTP (401|403|429)$/.test(String(e?.message)))throw e;
  const url=new URL("https://web.kick.com/api/v1/chat/"+identity.channelId+"/history");
  const payload=await readJson(url);
  if(!Array.isArray(payload?.data?.messages))throw Error("chat history format");
  return {data:{messages:payload.data.messages},snapshotOnly:true};
 }
}
async function recentKickHistory(readPage,roomId,startedAt,clock=Date.now,windowMs=600000,onProgress=null){
 const messages=[],seen=new Set(),now=clock(),deadline=now+8500;
 // Kick reverse history cursor uses Unix microseconds. Keep its returned cursor opaque.
 let cursor="",terminal=false,last=Infinity,reported=0;
 for(let page=0;page<(windowMs===30000?4:12);page++){
  if(page&&clock()>=deadline)break;
  let payload;
  try{payload=await readPage(cursor);}catch(e){if(page===0)throw e;break;}
  if(page===0&&!payload.snapshotOnly&&(!Array.isArray(payload?.data?.messages)||!payload.data.messages.length)){cursor=String(now*1000);payload=await readPage(cursor);}
  const data=payload?.data,items=data?.messages;
  if(!Array.isArray(items)||items.length>1000){if(page===0)throw Error("chat history format");break;}
  // Page ordering may vary. Validate all timestamps, reject repeated or non-progressing
  // pages, and deduplicate overlapping message IDs when aggregating.
  if(items.some(m=>!Number.isFinite(kickChatTime(m?.created_at)))){if(page===0)throw Error("chat history timestamp");break;}
  const sorted=[...items].sort((a,b)=>kickChatTime(b.created_at)-kickChatTime(a.created_at));
  const oldest=sorted.length?kickChatTime(sorted[sorted.length-1].created_at):Infinity;
  if(sorted.length&&oldest>=last)break;
  if(sorted.length){messages.push(...sorted);last=oldest;}
  if(onProgress&&reported<30&&last<=now-5000){const sample=recentKickSample({data:{messages}},roomId,startedAt,now);if(sample?.chatWindowSeconds>reported){reported=sample.chatWindowSeconds;try{onProgress(sample);}catch{}}}
  if(payload.snapshotOnly||sorted.length&&last<=Math.max(startedAt,now-windowMs))break;
  if(Object.prototype.hasOwnProperty.call(data,"cursor")&&data.cursor===null&&((items.length>0&&items.length<25)||(!items.length&&messages.length>0))){terminal=true;break;}
  const next=typeof data.cursor==="string"?data.cursor:typeof data.cursor==="number"&&Number.isSafeInteger(data.cursor)?String(data.cursor):"";
  if(!items.length||!next||next.length>512||/[\x00-\x20\x7f]/.test(next)||seen.has(next)||next===cursor)break;
  seen.add(cursor);cursor=next;
 }
 return recentKickSample({data:{messages}},roomId,startedAt,now,terminal);
}

function officialGiftCount(value){if(typeof value==="string"&&/^\d{1,12}$/.test(value))value=Number(value);return Number.isSafeInteger(value)&&value>=0&&value<=999999999999?value:null;}
function officialGiftEvent(type,payload,now){
 const broadcaster=officialGiftCount(payload?.broadcaster?.user_id),at=Date.parse(payload?.created_at);
 if(!broadcaster||!Number.isFinite(at)||at>now+60000||at<now-86400000)return null;
 let amount=null;
 if(type==="kicks.gifted")amount=officialGiftCount(payload.gift?.amount);
 else if(type==="channel.subscription.gifts"&&Array.isArray(payload.giftees)&&payload.giftees.length<=1000)amount=payload.giftees.length;
 return amount>0?{broadcaster,at,amount,type}:null;
}
function kickGiftedSubs(payload,slug){
 const rows=payload?.data;if(!Array.isArray(rows))return null;
 const matches=rows.filter(x=>typeof x?.slug==="string"&&x.slug.toLowerCase()===slug);
 return matches.length===1?officialGiftCount(matches[0].active_gifted_subscribers_count):null;
}
async function kickGiftKey(){
 const raw=await fetchBounded("https://api.kick.com/public/v1/public-key",{headers:{accept:"application/json,text/plain"}},16384);
 let pem=raw;
 try{const p=JSON.parse(raw);pem=p?.data?.public_key??p?.public_key??p?.data;}catch{}
 if(typeof pem!=="string"||!/^-----BEGIN PUBLIC KEY-----[\s\S]+-----END PUBLIC KEY-----\s*$/.test(pem.trim()))throw Error("invalid key");
 const der=Uint8Array.from(atob(pem.replace(/-----BEGIN PUBLIC KEY-----|-----END PUBLIC KEY-----|\s/g,"")),c=>c.charCodeAt(0));
 return crypto.subtle.importKey("spki",der,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
}
function giftAllowedIds(env){return String(env.KICK_GIFT_SUBSCRIPTION_IDS||"").split(/[,\s]+/).map(x=>x.trim().toUpperCase()).filter(x=>/^[0-9A-HJKMNP-TV-Z]{26}$/.test(x));}
const CHAT_SCHEMA="CREATE TABLE IF NOT EXISTS kick_chat_receipts (event_id TEXT PRIMARY KEY, broadcaster_id INTEGER NOT NULL, occurred_at INTEGER NOT NULL, sender_hash TEXT NOT NULL)",CHAT_INDEX="CREATE INDEX IF NOT EXISTS kick_chat_receipts_channel_time ON kick_chat_receipts(broadcaster_id, occurred_at)",CHAT_TIME_INDEX="CREATE INDEX IF NOT EXISTS kick_chat_receipts_time ON kick_chat_receipts(occurred_at)";
// Home server owns the shared Kick app by default. Legacy CF receipt/management
// is opt-in only; loss of home connectivity must never change ownership.
function cloudflareOwnsKickWebhook(env){return env?.KICK_WEBHOOK_MODE==="cloudflare";}
const KICK_EVENTS=["chat.message.sent","kicks.gifted","channel.subscription.gifts"];
function kickChatEvent(payload,now){
 const broadcaster=officialGiftCount(payload?.broadcaster?.user_id),sender=officialGiftCount(payload?.sender?.user_id),at=Date.parse(payload?.created_at);
 if(!broadcaster||!Number.isFinite(at)||at>now+60000||at<now-600000)return null;
 return {broadcaster,sender:sender||null,at,type:"chat.message.sent"};
}
async function verifyChatSubscription(env,origin,id,event){
 if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)throw Error("missing API credentials");
 const key=new Request(origin+"/__cache/kick-chat-sub-r100/"+event.broadcaster+"/"+id);
 try{const hit=await caches.default.match(key);if(hit)return (await hit.json()).ok===true;}catch{}
 const token=await kickToken(env),url="https://api.kick.com/public/v1/events/subscriptions?broadcaster_user_id="+event.broadcaster;
 const rows=giftSubscriptionRows(JSON.parse(await fetchBounded(url,{headers:{authorization:"Bearer "+token,accept:"application/json"}},1024*1024)));
 const ok=giftSubscriptionMatch(rows,id,event);
 if(ok)try{await caches.default.put(key,json({ok:true},200,"public, max-age=120"));}catch{}
 return ok;
}
async function recordKickChat(env,origin,messageId,subscriptionId,event){
 if(!await verifyChatSubscription(env,origin,subscriptionId,event))return giftWebhookResult(403,"chat_subscription_not_matched");
 if(!adminSecretReady(env.KICK_ADMIN_PASSWORD))return giftWebhookResult(503,"chat_hash_secret_missing");
 const hash=event.sender?await adminSign("kick-chat:"+event.broadcaster+":"+event.sender,env.KICK_ADMIN_PASSWORD):"";
 // Store a short-lived pseudonymous key only. Never store message text or usernames.
 await env.KICK_GIFT_DB.prepare("INSERT OR IGNORE INTO kick_chat_receipts(event_id,broadcaster_id,occurred_at,sender_hash) VALUES(?,?,?,?)").bind(messageId,event.broadcaster,event.at,hash).run();
 return giftWebhookResult(204,"chat_stored_or_duplicate");
}
async function enrichKickChatReceipts(rows,env,origin){
 if(!cloudflareOwnsKickWebhook(env)||!env.KICK_GIFT_DB)return;
 const ids=[...new Set(rows.map(r=>r.kickOfficialId).filter(v=>Number.isSafeInteger(v)&&v>0))];
 if(!ids.length)return;
 const now=Date.now();
 try{
  const key=new Request(origin+"/__cache/kick-chat-cleanup-r97");
  if(!await caches.default.match(key)){await env.KICK_GIFT_DB.prepare("DELETE FROM kick_chat_receipts WHERE occurred_at < ?").bind(now-600000).run();await caches.default.put(key,json({},200,"public, max-age=60"));}
  const starts=rows.filter(row=>ids.includes(row.kickOfficialId)&&Number.isFinite(Date.parse(row.startedAt))&&Date.parse(row.startedAt)<=now).map(row=>({id:row.kickOfficialId,at:Math.max(now-600000,Date.parse(row.startedAt))}));if(!starts.length)return;
  const query="SELECT broadcaster_id, COUNT(CASE WHEN occurred_at > ? THEN 1 END) AS recent, COUNT(DISTINCT CASE WHEN sender_hash <> '' THEN sender_hash END) AS active, COUNT(*) AS total FROM kick_chat_receipts WHERE occurred_at <= ? AND ("+starts.map(()=>"(broadcaster_id = ? AND occurred_at > ?)").join(" OR ")+") GROUP BY broadcaster_id";
  const result=await env.KICK_GIFT_DB.prepare(query).bind(now-30000,now,...starts.flatMap(r=>[r.id,r.at])).all();
  for(const x of result.results||[]){
   const row=rows.find(r=>r.kickOfficialId===Number(x.broadcaster_id));
   if(!row||!Number.isFinite(Date.parse(row.startedAt)))continue;
   row.webhookChatReceived=officialGiftCount(x.recent);row.webhookActiveReceived=officialGiftCount(x.active);row.webhookActiveSeconds=Math.max(1,Math.min(600,Math.floor((now-Date.parse(row.startedAt))/1000)));row.webhookChatSampledAt=new Date(now).toISOString();
  }
 }catch{}
}
async function registerKickRankingEvents(request,env,origin){
 if(!cloudflareOwnsKickWebhook(env))return {message:"自宅管理モードです。Cloudflareから公式購読を変更しません。"};
 if(!env.KICK_GIFT_DB||!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)return {message:"公式API認証とD1を設定してください。"};
 if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get("content-type")||"")||Number(request.headers.get("content-length")||0)>1024)return {message:"入力形式不正"};
 const raw=await request.text();if(raw.length>1024)return {message:"入力上限"};
 const form=new URLSearchParams(raw),slug=(form.get("slug")||"").trim().toLowerCase(),chat=form.get("chat")==="yes";
 if(!/^[a-z0-9_-]{1,40}$/.test(slug))return {message:"Kickのユーザー名を入力してください。"};
 const key=new Request(origin+"/__cache/kick-subscribe-attempt-r97/"+slug);
 if(await caches.default.match(key))return {message:"直前に登録を試行しました。重複登録防止のため5分後に再確認してください。"};
 await caches.default.put(key,json({},200,"public, max-age=300"));
 const token=await kickToken(env),headers={authorization:"Bearer "+token,accept:"application/json"};
 const read=async url=>JSON.parse(await fetchBounded(url,{headers},1024*1024));
 const channel=(await read("https://api.kick.com/public/v1/channels?slug="+encodeURIComponent(slug))).data?.find(r=>r.slug?.toLowerCase()===slug),id=officialGiftCount(channel?.broadcaster_user_id);
 if(!id)return {message:"公式チャンネルIDが確認できません。"};
 const url="https://api.kick.com/public/v1/events/subscriptions",list=async()=>giftSubscriptionRows(await read(url+"?broadcaster_user_id="+id));
 const existing=await list(),wanted=KICK_EVENTS.filter(e=>chat||e!=="chat.message.sent"),configured=String(env.KICK_GIFT_SUBSCRIPTION_IDS||"").trim();
 if(chat){
  await env.KICK_GIFT_DB.prepare(CHAT_SCHEMA).run();
  await env.KICK_GIFT_DB.prepare(CHAT_INDEX).run();
  await env.KICK_GIFT_DB.prepare(CHAT_TIME_INDEX).run();
 }
 const missing=wanted.filter(e=>!existing.some(x=>x.event===e&&Number(x.broadcaster_user_id)===id)&&(!configured||e==="chat.message.sent"));
 let postError="";
 if(missing.length)try{const posted=JSON.parse(await fetchBounded(url,{method:"POST",headers:{...headers,"content-type":"application/json"},body:JSON.stringify({broadcaster_user_id:id,method:"webhook",events:missing.map(name=>({name,version:1}))})},1024*1024));const results=Array.isArray(posted?.data)?posted.data:[];postError=" ／ 登録応答 "+results.length+"件（最終状態は公式購読一覧で照合）";}catch(e){postError=" ／ 登録応答: "+diagnostic(e);}
 const confirmed=await list(),labels=wanted.map(e=>e+": "+(confirmed.some(x=>x.event===e&&Number(x.broadcaster_user_id)===id&&(!configured||e==="chat.message.sent"||giftAllowedIds(env).includes(x.id.toUpperCase())))?"購読確認済み":"未確認"));
 try{await caches.default.delete(new Request(origin+"/__cache/kick-gift-subscription-status-r95"));await caches.default.delete(new Request(origin+"/__cache/kick-connection-r100"));}catch{}
 return {message:slug+" ／ "+labels.join(" ／ ")+postError+(configured?" ／ ギフト購読IDの手動制限あり":"")+" ／ 実際の受信は別途確認してください。"};
}
async function listKickRegisteredChannels(env,readApi,now=Date.now()){
 const rows=giftSubscriptionRows(await readApi("https://api.kick.com/public/v1/events/subscriptions"));
 const allowed=new Set(giftAllowedIds(env)),restricted=cloudflareOwnsKickWebhook(env)&&!!String(env.KICK_GIFT_SUBSCRIPTION_IDS||"").trim(),groups=new Map(),seen=new Set();
 try{const auto=cloudflareOwnsKickWebhook(env)?(await env.KICK_GIFT_DB?.prepare("SELECT id FROM kick_auto_gift_subscriptions LIMIT 181").all())?.results||[]:[];for(const row of auto)allowed.add(row.id);}catch{}
 for(const r of rows){
  const id=officialGiftCount(r.broadcaster_user_id),sub=r.id.toUpperCase();
  if(seen.has(sub))continue;seen.add(sub);
  if(!groups.has(id))groups.set(id,{id,slug:"",events:{}});
  const group=groups.get(id),entry=group.events[r.event]||(group.events[r.event]={count:0,allowed:0});
  entry.count++;if(!restricted||r.event==="chat.message.sent"||allowed.has(sub))entry.allowed++;
 }
 const all=[...groups.values()].sort((a,b)=>a.id-b.id),lookup=all.slice(0,250);
 for(let i=0;i<lookup.length;i+=50){
  const batch=lookup.slice(i,i+50),url="https://api.kick.com/public/v1/channels?"+batch.map(g=>"broadcaster_user_id="+encodeURIComponent(g.id)).join("&");
  try{const payload=await readApi(url);if(!Array.isArray(payload?.data))continue;for(const c of payload.data){const group=groups.get(officialGiftCount(c?.broadcaster_user_id));if(group&&batch.includes(group)&&typeof c.slug==="string"&&/^[a-z0-9_-]{1,40}$/i.test(c.slug))group.slug=c.slug;}}catch{}
 }
 all.sort((a,b)=>Number(!a.slug)-Number(!b.slug)||a.slug.localeCompare(b.slug)||a.id-b.id);
 return {status:"ok",checkedAt:now,channels:all,channelCount:all.length,eventCount:seen.size,restricted,nameLookupIncomplete:all.some(g=>!g.slug)};
}

function selectKickRemoval(rows,bid,kind,expected){
 if(!Number.isSafeInteger(bid)||bid<=0||!["chat.message.sent","kicks.gifted","channel.subscription.gifts","all"].includes(kind)||!Number.isSafeInteger(expected)||expected<1||expected>30)return null;
 const ids=[...new Set(rows.filter(x=>Number(x.broadcaster_user_id)===bid&&(kind==="all"||x.event===kind)&&["chat.message.sent","kicks.gifted","channel.subscription.gifts"].includes(x.event)&&/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(x.id||"")).map(x=>x.id.toUpperCase()))];
 return ids.length===expected?ids:null;
}
async function executeKickRemoval({list,remove,bid,kind,expected}){
 const ids=selectKickRemoval(await list(),bid,kind,expected);
 if(!ids)return {status:"changed",message:"購読一覧が変わっています。最新の一覧を確認し、もう一度選択してください。"};
 const status=await remove(ids);
 if(status!==204)return {status:"error",message:"公式APIが解除を確認できませんでした（HTTP "+status+"）。再登録や解除の前に一覧を更新してください。"};
 try{
  const after=await list(),remaining=after.filter(x=>ids.includes(String(x.id).toUpperCase())).length,recreated=after.some(x=>Number(x.broadcaster_user_id)===bid&&(kind==="all"||x.event===kind));
  if(remaining)return {status:"pending",message:"解除要求は受理されましたが、公式一覧に対象IDが残っています。時間を置いて確認してください。"};
  return {status:"ok",message:ids.length+"件の公式購読を解除しました。"+(recreated?" 同じ種類の購読が残っているか、自動再登録されています。":"")};
 }catch{return {status:"pending",message:"公式APIは解除を受理しました。解除後の一覧確認に失敗したため、一覧を再確認してください。"};}
}
async function kickRemoveSubscriptions(request,env,origin){
 if(!cloudflareOwnsKickWebhook(env))return json({status:"disabled",message:"自宅管理モードです。共通の公式購読はCloudflareから解除しません。"},409,"no-store");
 if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)return json({status:"error",message:"公式API認証が未設定です。"},503,"no-store");
 if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get("content-type")||"")||Number(request.headers.get("content-length")||0)>1024||!request.body)return json({status:"error",message:"入力形式不正"},400,"no-store");
 const reader=request.body.getReader(),decoder=new TextDecoder();let raw="",size=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();return json({status:"error",message:"入力上限"},413,"no-store");}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
 const form=new URLSearchParams(raw),bid=Number(form.get("broadcaster")),kind=form.get("kind"),expected=Number(form.get("count"));
 if(form.get("confirm")!=="yes"||!/^\d{1,12}$/.test(form.get("broadcaster")||"")||!Number.isSafeInteger(bid)||bid<=0||![...KICK_EVENTS,"all"].includes(kind)||!Number.isInteger(expected)||expected<1||expected>30)return json({status:"error",message:"解除対象または確認が不正です。"},400,"no-store");
 const token=await kickToken(env),headers={authorization:"Bearer "+token,accept:"application/json"},base="https://api.kick.com/public/v1/events/subscriptions";
 const list=async()=>giftSubscriptionRows(JSON.parse(await fetchBounded(base+"?broadcaster_user_id="+bid,{headers},1024*1024)));
 const result=await executeKickRemoval({list,bid,kind,expected,remove:async ids=>{
  const response=await fetch(base+"?"+ids.map(id=>"id="+encodeURIComponent(id)).join("&"),{method:"DELETE",headers,redirect:"manual",signal:AbortSignal.timeout(8000)});
  await response.body?.cancel();return response.status;
 }});
 try{await caches.default.delete(new Request(origin+"/__cache/kick-gift-subscription-status-r95"));await caches.default.delete(new Request(origin+"/__cache/kick-connection-r100"));}catch{}
 return json(result,result.status==="changed"?409:result.status==="error"?502:200,"no-store");
}

async function kickRegisteredChannelsResponse(env){
 if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)return json({status:"error",message:"公式API認証が未設定です。"},503,"no-store");
 try{const token=await kickToken(env),result=await listKickRegisteredChannels(env,url=>fetchBounded(url,{headers:{authorization:"Bearer "+token,accept:"application/json"}},1024*1024).then(JSON.parse));return json({...result,readOnly:!cloudflareOwnsKickWebhook(env)},200,"no-store");}
 catch(e){return json({status:"error",message:"公式購読一覧の確認に失敗しました: "+connectionError(e)},502,"no-store");}
}
function giftSubscriptionRows(payload){if(!Array.isArray(payload?.data))throw Error("invalid subscriptions");return payload.data.filter(x=>x?.method==="webhook"&&Number(x.version)===1&&KICK_EVENTS.includes(x.event)&&/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(x.id||"")&&officialGiftCount(x.broadcaster_user_id)>0);}
function giftSubscriptionMatch(rows,id,event){return rows.some(x=>x.id.toUpperCase()===id.toUpperCase()&&x.event===event.type&&officialGiftCount(x.broadcaster_user_id)===event.broadcaster);}
async function verifyGiftSubscription(env,id,event){
 if(await autoGiftMatch(env,id,event))return true;
 const configured=String(env.KICK_GIFT_SUBSCRIPTION_IDS||"").trim();
 if(configured)return giftAllowedIds(env).includes(id.toUpperCase());
 if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)throw Error("missing API credentials");
 const token=await kickToken(env),url="https://api.kick.com/public/v1/events/subscriptions?broadcaster_user_id="+event.broadcaster;
 const payload=JSON.parse(await fetchBounded(url,{headers:{authorization:"Bearer "+token,accept:"application/json"}},1024*1024));
 return giftSubscriptionMatch(giftSubscriptionRows(payload),id,event);
}
function giftWebhookResult(status,stage){console.log("kick-gift-webhook",status,stage);return new Response(null,{status});}
async function kickGiftWebhook(request,env){
 if(request.method!=="POST")return new Response(null,{status:405});
 // Legacy callback is disabled; acknowledge stray deliveries without writes or API calls.
 if(!cloudflareOwnsKickWebhook(env))return new Response(null,{status:204,headers:{"cache-control":"no-store"}});
 if(!env.KICK_GIFT_DB)return giftWebhookResult(503,"db_binding_missing");
 const type=request.headers.get("Kick-Event-Type"),version=request.headers.get("Kick-Event-Version");
 if(!KICK_EVENTS.includes(type)||version!=="1")return new Response(null,{status:400});
 const id=request.headers.get("Kick-Event-Message-Id")||"",subscription=request.headers.get("Kick-Event-Subscription-Id")||"",stamp=request.headers.get("Kick-Event-Message-Timestamp")||"",signature=request.headers.get("Kick-Event-Signature")||"";
 const configured=String(env.KICK_GIFT_SUBSCRIPTION_IDS||"").trim();
 const now=Date.now(),sent=Date.parse(stamp);
 if(!/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(id)||!/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(subscription)||!Number.isFinite(sent)||sent>now+60000||sent<now-86400000||!signature||signature.length>2048)return new Response(null,{status:403});
 if(!request.body||Number(request.headers.get("content-length")||0)>262144)return new Response(null,{status:413});
 let raw;try{
  const reader=request.body.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>262144){await reader.cancel();return new Response(null,{status:413});}chunks.push(value);}}finally{reader.releaseLock();}
  raw=new Uint8Array(size);let offset=0;for(const chunk of chunks){raw.set(chunk,offset);offset+=chunk.length;}
 }catch{return new Response(null,{status:400});}
 try{
  const key=await kickGiftKey(),prefix=new TextEncoder().encode(id+"."+stamp+"."),signed=new Uint8Array(prefix.length+raw.length);
  signed.set(prefix);signed.set(raw,prefix.length);
  if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,Uint8Array.from(atob(signature),c=>c.charCodeAt(0)),signed))return new Response(null,{status:403});
 }catch{return new Response(null,{status:503});}
 let event;try{const payload=JSON.parse(new TextDecoder().decode(raw));event=type==="chat.message.sent"?kickChatEvent(payload,now):officialGiftEvent(type,payload,now);}catch{return new Response(null,{status:400});}
 if(!event)return giftWebhookResult(400,"payload_invalid");
 if(type==="chat.message.sent"){try{return await recordKickChat(env,new URL(request.url).origin,id,subscription,event);}catch{return giftWebhookResult(503,"chat_store_or_verify_failed");}}
 try{if(!await verifyGiftSubscription(env,subscription,event))return giftWebhookResult(403,"subscription_not_matched");}catch{return giftWebhookResult(503,"subscription_api_unavailable");}
 try{
  // Store only the verified event ID, public channel ID, time, and aggregate amount.
  // INSERT OR IGNORE makes repeated delivery idempotent.
  await env.KICK_GIFT_DB.batch([
   env.KICK_GIFT_DB.prepare("INSERT OR IGNORE INTO kick_gift_events (event_id,broadcaster_id,kind,occurred_at,amount) VALUES (?,?,?,?,?)").bind(id,event.broadcaster,event.type,event.at,event.amount),
   env.KICK_GIFT_DB.prepare("DELETE FROM kick_gift_events WHERE occurred_at < ?").bind(now-86400000)
  ]);
  return giftWebhookResult(204,"stored_or_duplicate");
 }catch{return giftWebhookResult(503,"db_write_failed");}
}
async function kickGiftSubscriptionStatus(origin,env){
 if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)return null;
 const key=new Request(origin+"/__cache/kick-gift-subscription-status-r95");
 try{const hit=await caches.default.match(key);if(hit)return await hit.json();}catch{}
 try{
  const token=await kickToken(env),payload=JSON.parse(await fetchBounded("https://api.kick.com/public/v1/events/subscriptions",{headers:{authorization:"Bearer "+token,accept:"application/json"}},1024*1024));
  const allowed=giftAllowedIds(env),configured=String(env.KICK_GIFT_SUBSCRIPTION_IDS||"").trim();
  const ids=[...new Set(giftSubscriptionRows(payload).filter(x=>x.event==="kicks.gifted"&&(!configured||allowed.includes(x.id.toUpperCase()))).map(x=>officialGiftCount(x.broadcaster_user_id)))];
  const result={ids,checked:true};try{await caches.default.put(key,json(result,200,"public, max-age=300"));}catch{}return result;
 }catch{return null;}
}
async function enrichOfficialKickGiftEvents(rows,env,origin){
 if(!cloudflareOwnsKickWebhook(env)){for(const row of rows)row.kicksGiftStage="自宅Webhook管理・Cloudflare受信停止";return;}
 for(const row of rows){row.kicksGiftStage=!env.KICK_GIFT_DB?"ギフト受信DB未設定":!env.KICK_GIFT_SUBSCRIPTION_IDS&&!(env.KICK_CLIENT_ID&&env.KICK_CLIENT_SECRET)?"Webhook購読認証未設定":!row.kickOfficialId?"公式配信者ID未取得":"公式ギフトイベント受信待ち";}
 if(!env.KICK_GIFT_DB)return;
 const ids=[...new Set(rows.map(r=>r.kickOfficialId).filter(v=>Number.isSafeInteger(v)&&v>0))];
 if(!ids.length)return;
 try{
  const now=Date.now();
  const query="SELECT broadcaster_id, kind, SUM(amount) AS total FROM kick_gift_events WHERE occurred_at >= ? AND occurred_at <= ? AND broadcaster_id IN ("+ids.map(()=>"?").join(",")+") GROUP BY broadcaster_id,kind";
  const result=await env.KICK_GIFT_DB.prepare(query).bind(now-86400000,now,...ids).all();
  const subscriptions=await kickGiftSubscriptionStatus(origin,env);
  for(const row of rows)if(ids.includes(row.kickOfficialId)){const subscribed=subscriptions?.ids?.includes(row.kickOfficialId);row.kicksGiftStage=subscribed?"購読確認済み・24時間受信記録なし":subscriptions?.checked?"対象番組のKICKs購読未確認":"KICKs購読確認不可・24時間受信なし";row.kicksGiftRecordCount=0;row.kicksGiftSubscriptionVerified=!!subscribed;}
  for(const item of result.results||[]){
   const row=rows.find(r=>r.kickOfficialId===officialGiftCount(item.broadcaster_id)),total=officialGiftCount(item.total);
   if(!row||total==null)continue;
   if(item.kind==="kicks.gifted"){row.kicksGift=total;row.kicksGiftRecordCount=null;row.kicksGiftStage="公式Webhook・直近24時間受信分";}
   if(item.kind==="channel.subscription.gifts")row.giftedSubscriptionsReceived=total;
  }
 }catch{for(const row of rows)row.kicksGiftStage="公式ギフト集計DB取得失敗";}
}
function mergeShobonThumbnails(rows,reference){
 return rows.map(row=>{
  if(row.thumbnail||row.thumbnailCandidates?.length)return row;
  const candidates=reference[row.id];
  if(!Array.isArray(candidates)||!candidates.length)return row;
  return {...row,thumbnail:candidates[0],thumbnailCandidates:candidates.slice(0,3),thumbnailVerified:true,thumbnailSource:"しょぼんランキング"};
 });
}
async function shobonThumbnailSnapshot(origin){
 // The reference publishes data approximately every ten minutes. Fetch only
 // the public page, not an undocumented endpoint, and cache negative results.
 const key=new Request(origin+"/__cache/kick-shobon-images-r53");
 try{
  const cached=await caches.default.match(key);
  if(cached)return await cached.json();
  // Best-effort per-edge request guard; no per-channel requests to this site.
  await caches.default.put(key,json({},200,"public, max-age=600"));
 }catch{return {};}
 const rows=Object.create(null);
 try{
  const html=await fetchBounded("https://shobon-ranking.com/jp/rank/realtime",{headers:{accept:"text/html"}},3*1024*1024);
  for(const [slug,images] of parseKickReferenceImages(html)){
   // Only established Kick live-frame CDN paths, never third-party images.
   const checked=images.map(v=>validatedThumb(v,"kick")).filter(Boolean).slice(0,3);
   if(checked.length)rows[slug]=checked;
  }
  await caches.default.put(key,json(rows,200,"public, max-age=600"));
 }catch{}
 return rows;
}
async function enrichKickPublicMetrics(data,origin,env,onProgress=null){
 if(!Array.isArray(data.entries)||!data.entries.length)return data;
 const rows=data.entries.slice(0,10);
 const emit=()=>{try{onProgress?.({...data,status:"ok",entries:rows.map(row=>({...row}))});}catch{}};
 for(const row of rows){row.receivedComments=null;row.activeUsers=null;row.kicksGift=null;row.giftedSubscriptions=null;row.giftedSubscriptionsReceived=null;row.giftedSubscriptionsStage="公式API認証未設定";}
 // Official channel-level active gifted subscriptions are not gifts during this stream.
 // Batch top ten only; cache channel totals for two minutes.
 if(env.KICK_CLIENT_ID&&env.KICK_CLIENT_SECRET){
  for(const row of rows)row.giftedSubscriptionsStage="公式API取得待ち";
  try{
   const key=new Request(origin+"/__cache/kick-channels-r88/"+rows.map(r=>r.id).sort().join(","));
   const cached=await caches.default.match(key);let payload;
   if(cached)payload=await cached.json();
   else{
    const access=await kickToken(env),url=new URL("https://api.kick.com/public/v1/channels");
    for(const row of rows)if(/^[a-z0-9_-]{1,40}$/.test(row.id))url.searchParams.append("slug",row.id);
    const response=JSON.parse(await fetchBounded(url,{headers:{authorization:"Bearer "+access,accept:"application/json"}},1024*1024));
    // Cache only the public aggregate fields, never account tokens or other metadata.
    if(!Array.isArray(response.data))throw Error("Kick channel format");
    payload={data:response.data.map(x=>({slug:x.slug,broadcaster_user_id:officialGiftCount(x.broadcaster_user_id),stream:{is_live:x.stream?.is_live,start_time:x.stream?.start_time,thumbnail:kickFrameCandidates(x.stream).map(kickExplicitImage).filter(Boolean)[0]||""},active_gifted_subscribers_count:x.active_gifted_subscribers_count}))};
    try{await caches.default.put(key,json(payload,200,"public, max-age=30"));}catch{}
   }
   for(const row of rows){const channel=payload.data?.find(x=>typeof x?.slug==="string"&&x.slug.toLowerCase()===row.id);row.kickOfficialId=officialGiftCount(channel?.broadcaster_user_id)??row.kickOfficialId;row.giftedSubscriptions=kickGiftedSubs(payload,row.id);row.giftedSubscriptionsStage=row.giftedSubscriptions!=null?"Kick公式API取得済み":channel?"公式APIに有効ギフト数なし":"公式APIに対象チャンネルなし";const stream=kickChannelLiveRow(payload,row.id);if(!stream)continue;const started=time(stream.start_time),known=time(row.startedAt);if(started&&known&&Math.abs(Date.parse(started)-Date.parse(known))>60000)continue;const images=kickFrameCandidates(stream).map(kickExplicitImage).filter(Boolean);if(images.length){row.thumbnail=images[0];row.thumbnailCandidates=images;row.thumbnailVerified=true;}if(!row.startedAt&&started)row.startedAt=started;}
  }catch(e){for(const row of rows)row.giftedSubscriptionsStage="公式API: "+diagnostic(e);}
 }
 emit();
 await enrichOfficialKickGiftEvents(rows,env,origin);
 await enrichKickChatReceipts(rows,env,origin);
 emit();
 // Keep short chat and longer activity aggregates on separate freshness clocks.
 // Public cache contains counts and stream identity only, never message bodies or sender IDs.
 const targets=[],clock=Date.now();
 const cacheRead=async key=>{try{const hit=await caches.default.match(key);return hit?await hit.json():null;}catch{return null;}};
 const cachePut=async(key,value,ttl)=>{try{await caches.default.put(key,json(value,200,"public, max-age="+ttl));}catch{}};
 const sameStream=(row,sample)=>sample&&Number.isFinite(Date.parse(sample.startedAt))&&(!row.startedAt||Math.abs(Date.parse(row.startedAt)-Date.parse(sample.startedAt))<=60000);
 const ageOf=(value,key)=>{const t=Date.parse(value?.[key]);return Number.isFinite(t)&&t<=clock?clock-t:Infinity;};
 const applyChat=(row,value)=>{for(const k of ["receivedComments","chatCounts","chatPartial","chatStage","chatWindowSeconds","sampledAt"])row[k]=value[k];};
 const applyActive=(row,value)=>{for(const k of ["activeUsers","activeRecentUsers","activeRecentSeconds","activePartial","activeStage","activeWindowSeconds","activeSampledAt"])row[k]=value[k];};
 await Promise.all(rows.map(async row=>{
  if(!/^[a-z0-9_-]{1,40}$/.test(row.id))return;
  const chatKey=new Request(origin+"/__cache/kick-chat-r85/"+row.id),activeKey=new Request(origin+"/__cache/kick-active-r85/"+row.id),identityKey=new Request(origin+"/__cache/kick-room-r95/"+row.id);
  const attemptKey=new Request(origin+"/__cache/kick-attempt-r85/"+row.id);
  let [chat,active,attempt]=await Promise.all([cacheRead(chatKey),cacheRead(activeKey),cacheRead(attemptKey)]);
  if(!sameStream(row,chat))chat=null;if(!sameStream(row,active))active=null;
  const chatAge=ageOf(chat,"sampledAt"),activeAge=ageOf(active,"activeSampledAt");
  if(chat&&chatAge<=180000)applyChat(row,chat);
  if(active&&activeAge<=240000)applyActive(row,active);
  targets.push({row,chatKey,activeKey,identityKey,attemptKey,attempt:sameStream(row,attempt)?attempt.at:0,chatAge,activeAge});
 }));
 emit();
 const rotation=Math.floor(clock/10000)%Math.max(1,rows.length);
 const tie=t=>(rows.indexOf(t.row)-rotation+rows.length)%rows.length;
 const oldest=(key)=>(a,b)=>(a.attempt||0)-(b.attempt||0)||(a[key]===b[key]?tie(a)-tie(b):a[key]<b[key]?-1:1);
 const long=targets.filter(t=>t.activeAge>=60000).sort(oldest("activeAge")).slice(0,2);
 const longIds=new Set(long.map(t=>t.row.id));
 const short=targets.filter(t=>!longIds.has(t.row.id)&&t.chatAge>=10000).sort(oldest("chatAge")).slice(0,Math.max(0,4-long.length));
 await Promise.all([...long.map(t=>({...t,full:true})),...short.map(t=>({...t,full:false}))].map(async({row,chatKey,activeKey,identityKey,attemptKey,full})=>{
  try{
   let identity=await cacheRead(identityKey);
   if(!sameStream(row,identity)||!row.startedAt){
    const channel=JSON.parse(await fetchBounded("https://kick.com/api/v2/channels/"+encodeURIComponent(row.id),{headers:{accept:"application/json"}},1024*1024));
    identity=kickVerifiedIdentity(channel,row);
    if(!sameStream(row,identity))throw Error("stream identity mismatch");
    await cachePut(identityKey,identity,120);
   }
   if(!row.startedAt&&identity.startedAt){row.startedAt=identity.startedAt;emit();}
   const sample=await recentKickHistory(cursor=>readKickHistoryPage(identity,cursor,async url=>JSON.parse(await fetchBounded(url,{headers:{accept:"application/json"}},1024*1024))),identity.room,Date.parse(identity.startedAt),Date.now,full?600000:30000,onProgress?partial=>{if(partial.chatPartial===false){applyChat(row,{...partial,startedAt:identity.startedAt});emit();}}:null);
   if(!sample)throw Error("公開チャット履歴なし");
   const chat={startedAt:identity.startedAt,receivedComments:sample.receivedComments,chatCounts:sample.chatCounts,chatPartial:sample.chatPartial,chatStage:sample.chatStage,chatWindowSeconds:sample.chatWindowSeconds,sampledAt:sample.sampledAt};
   // A failed refresh cannot silently replace a prior verified count with zero.
   if(!chat.chatPartial||row.receivedComments==null){applyChat(row,chat);await cachePut(chatKey,chat,180);}
   if(full||sample.activePartial===false){
    const active={startedAt:identity.startedAt,activeUsers:sample.activeUsers,activeRecentUsers:sample.activeRecentUsers,activeRecentSeconds:sample.activeRecentSeconds,activePartial:sample.activePartial,activeStage:sample.activeStage,activeWindowSeconds:sample.activeWindowSeconds,activeSampledAt:sample.sampledAt};
    if(!active.activePartial||row.activeUsers==null){if(active.activeRecentUsers!=null||row.activeRecentUsers==null){applyActive(row,active);await cachePut(activeKey,active,240);}}
   }
  }catch(e){const reason=kickHistoryError(e);if(row.receivedComments==null)row.chatStage="チャット取得: "+reason;if(row.activeUsers==null)row.activeStage="履歴取得: "+reason;}
  await cachePut(attemptKey,{startedAt:row.startedAt,at:Date.now()},300);emit();
 }));
 const enriched=rows.some(row=>!row.thumbnail&&!row.thumbnailCandidates?.length)?mergeShobonThumbnails(rows,await shobonThumbnailSnapshot(origin)):rows;
 return {...data,entries:enriched};
}

function json(value,status=200,cache="no-store"){return new Response(JSON.stringify(value),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":cache,"x-content-type-options":"nosniff"}});}
async function resolveNicoProfile(request){
 const id=new URL(request.url).searchParams.get("id");
 if(!/^lv\d{5,15}$/.test(id||""))return json({status:"error",message:"番組IDが不正です"},400);
 try{const detail=publicNicoDetail(await fetchBounded("https://live.nicovideo.jp/watch/"+id,{headers:{accept:"text/html"}}),id);if(detail?.profileUrl)return Response.redirect(detail.profileUrl,302);}catch{}
 return new Response("配信者のユーザーページを確認できませんでした。",{status:404,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});
}

function imageCandidates(...items){
 const out=[];const walk=(v,depth)=>{if(typeof v==="string"){out.push(v.replaceAll("&amp;","&"));return;}if(!v||typeof v!=="object"||depth>3)return;for(const k of ["screenshot","urlSet","urls","large","huge","middle","small","normal","url","uri","src","uri640x360","uri320x180","uri160x90"])if(Object.prototype.hasOwnProperty.call(v,k))walk(v[k],depth+1);};
 for(const item of items)walk(item,0);return [...new Set(out)].slice(0,24);
}
function kickExplicitImage(raw){
 if(typeof raw!=="string"||raw.length>2048)return "";
 try{const u=new URL(raw.trim().replaceAll("&amp;","&"));if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||/profile|avatar|usericon|channel-icon|category|banner|\/icons?\//i.test(u.pathname))return "";return u.hostname==="kick.com"||u.hostname.endsWith(".kick.com")?u.href:"";}catch{return "";}
}
function kickProxyImage(raw){
 const value=kickExplicitImage(raw);
 if(!value)return "";
 const u=new URL(value);
 return ["images.kick.com","files.kick.com","stream.kick.com"].includes(u.hostname)&&(/\.(?:webp|jpe?g|png|gif|avif)$/i.test(u.pathname)||/\/(?:video_thumbnails|thumbnails|thumbnail)\//i.test(u.pathname))?value:"";
}
function kickFramePath(host,path){
 return (host==="images.kick.com"&&/^\/video_thumbnails\/[a-z0-9_-]+\/[a-z0-9_-]+\/[^/]+\.(?:webp|jpe?g|png)$/i.test(path))||
 (["stream.kick.com","files.kick.com","kick-prod-videos-30-day.s3.us-west-2.amazonaws.com"].includes(host)&&/^\/thumbnails\/livestream\/[^/]+\/[^/]+\/video_thumbnail\/.+\.(?:webp|jpe?g|png)$/i.test(path));
}
function kickLivePayload(payload,id,livestreamRoute){
 if(!payload||typeof payload!=="object"||Array.isArray(payload))return null;
 const root=payload.data&&typeof payload.data==="object"&&!Array.isArray(payload.data)?payload.data:payload;
 const candidates=[payload.slug,root.slug,payload.channel?.slug,root.channel?.slug].filter(v=>typeof v==="string");
 if(candidates.some(v=>v.toLowerCase()!==id)||root.is_live===false||payload.is_live===false)return null;
 let live=root.livestream??root.stream??payload.livestream??payload.stream;
 if(!live&&livestreamRoute&&!("livestream" in root)&&!("stream" in root)&&!("livestream" in payload)&&!("stream" in payload))live=root;
 if(!live||typeof live!=="object"||Array.isArray(live)||live.is_live===false)return null;
 if([live.slug,live.channel?.slug].some(v=>typeof v==="string"&&v.toLowerCase()!==id))return null;
 return live;
}
function kickOrderedThumbnailFields(live){
 if(!live||typeof live!=="object"||live.is_live===false)return [];
 const thumb=live.thumbnail;
 return [...new Set([thumb?.url,thumb?.src,live.thumbnail_url,typeof thumb==="string"?thumb:null,live.thumbnailUrl,thumb?.link].filter(v=>typeof v==="string"&&v.trim()).map(v=>v.trim().replaceAll("&amp;","&")))];
}
function kickFrameCandidates(live){
 if(!live||typeof live!=="object"||live.is_live===false)return [];
 const values=kickOrderedThumbnailFields(live);
 for(const v of [live.thumbnail,live.thumbnail_url,live.thumbnailUrl,live.thumbnail_image_url,live.thumbnailImageUrl,live.preview_image_url,live.previewImageUrl,live.preview,live.preview_image]){
  if(typeof v==="string")values.push(v);
  else if(v&&typeof v==="object"){
   for(const k of ["url","src","link"])if(typeof v[k]==="string")values.push(v[k]);
   for(const src of [v.srcset,v.srcSet,v.responsive])if(typeof src==="string"){
    const parts=[...src.matchAll(/(https:\/\/[^\s,]+)\s+(\d+)w(?:\s*,|$)/g)].map(m=>({url:m[1],width:Number(m[2])}));
    parts.sort((a,b)=>Math.abs(a.width-480)-Math.abs(b.width-480));values.push(...parts.slice(0,3).map(x=>x.url));
   }
  }
 }
 return [...new Set(values.map(v=>v.replaceAll("&amp;","&")))].slice(0,8);
}
function kickChannelLiveRow(payload,id){
 const channel=payload?.data?.find?.(x=>typeof x?.slug==="string"&&x.slug.toLowerCase()===id);
 return channel?.stream?.is_live===true?channel.stream:null;
}
function validatedThumb(value,type){
 if(typeof value!=="string"||value.length>2048)return "";
 try{const u=new URL(value.startsWith("//")?"https:"+value:value);const host=u.hostname.toLowerCase();
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||/profile|avatar|usericon|user-icon|channel-icon|\/icons?\//i.test(u.pathname))return "";
  const ok=type==="nico"?nicoImageHost(host,u.pathname):kickFramePath(host,u.pathname);
  return ok?u.href:"";
 }catch{return "";}
}
function ogImage(html){
 for(const m of String(html).matchAll(/<meta\b[^>]*>/gi)){
  const tag=m[0];if(!/\b(?:property|name)\s*=\s*["']og:image["']/i.test(tag))continue;
  const content=tag.match(/\bcontent\s*=\s*(["'])(.*?)\1/i)?.[2];if(content)return content.replaceAll("&amp;","&");
 }
 return "";
}
async function resolveThumbnailCandidates(type,id,rows){
 const known=rows.find(row=>row.id===id),fromRank=imageCandidates(known?.thumbnail,...(known?.thumbnailCandidates||[]));
 if(type==="nico"){
  let detail=null,poster="";let metadataImages=[];
  try{const html=await fetchBounded("https://live.nicovideo.jp/watch/"+id,{headers:{accept:"text/html"}},6*1024*1024);detail=publicNicoDetail(html,id);if(!detail)metadataImages=nicoMetaImageValues(html,id,false).map(rankingImageUrl).filter(Boolean);}catch{}
  const programImages=[...new Set([...(detail?.programThumbnails||[]),...(known?.programThumbnails||[]),...metadataImages,poster,known?.rssThumbnail].filter(Boolean))].filter(v=>!nicoBrandImage(v));
  const kind=detail?.providerKind||known?.providerKind||"";
  if(kind==="channel"||known?.channelOwner||(!kind&&!known?.historyOwner&&!known?.profileUrl)){
   const owner=detail?.channelOwner||known?.channelOwner||"";
   const historyPromise=/^[1-9]\d{0,14}$/.test(owner)?(async()=>{
    // Best-effort extension of the existing public history endpoint. Channel support is not guaranteed.
    const query="https://live.nicovideo.jp/front/api/v1/user-broadcast-history?providerType=channel&isIncludeNonPublic=false&offset=0&limit=10&providerId="+owner;
    try{const payload=JSON.parse(await fetchBounded(query,{headers:{accept:"application/json"}},2*1024*1024));return imageCandidates(...nicoHistoryImageItems(payload,id));}catch{return [];}
   })():Promise.resolve([]);
   const listingPromise=Promise.resolve([]);
   const [history,listing]=await Promise.all([historyPromise,listingPromise]);
   return [...new Set([...listing,...programImages,...history,...fromRank.filter(v=>exactProgramImage(v,id))].filter(v=>!nicoBrandImage(v)).map(v=>validatedThumb(v,"nico")).filter(Boolean))];
  }
  const detailImages=imageCandidates(...(detail?.thumbnailCandidates||[]),detail?.thumbnailUrl);
  const profileOwner=String(known?.profileUrl||"").match(/^https:\/\/www\.nicovideo\.jp\/user\/([1-9]\d{0,14})$/)?.[1];
  const owner=detail?.historyOwner||known?.historyOwner||profileOwner||"";
  const historyImages=[];
  if(/^[1-9]\d{0,14}$/.test(owner)){
   for(const version of ["v2","v1"]){
    try{
     const query="https://live.nicovideo.jp/front/api/"+version+"/user-broadcast-history?providerType=user&isIncludeNonPublic=false&offset=0&limit=5&withTotalCount=true&providerId="+owner;
     const history=JSON.parse(await fetchBounded(query,{headers:{accept:"application/json","X-Frontend-Id":"9"}},2*1024*1024));
     const images=imageCandidates(...nicoHistoryImageItems(history,id)).map(v=>validatedThumb(v,"nico")).filter(Boolean);
     if(images.length){historyImages.push(...images);break;}
    }catch{}
   }
  }
  return [...new Set([...historyImages,...programImages,...detailImages,...fromRank,poster].filter(v=>!nicoBrandImage(v)).map(v=>validatedThumb(v,"nico")).filter(Boolean))];
 }

 return type==="kick"?fromRank.map(v=>validatedThumb(v,"kick")).filter(Boolean):fromRank;
}
function parseKickReferenceImages(html){
 const rows=new Map(),safe=String(html||"").replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,"");
 const attr=(tag,key)=>tag.match(new RegExp("(?:^|\\s)"+key+"\\s*=\\s*([\"'])([\\s\\S]*?)\\1","i"))?.[2]?.replace(/&amp;/g,"&")||"";
 for(const match of safe.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
  const id=/^https:\/\/(?:www\.)?kick\.com\/([a-z0-9_-]{1,40})\/?(?:[?#][^\s]*)?$/i.exec(attr(match[1],"href"))?.[1]?.toLowerCase();
  if(!id)continue;
  for(const [tag] of match[2].matchAll(/<img\b[^>]*>/gi)){
   if(/(?:avatar|profile|logo|usericon)/i.test(tag))continue;
   for(const key of ["data-src","data-original","data-lazy-src","src"]){
    const value=attr(tag,key);
    // Never infer a CDN path from the basename alone, or reuse the profile icon.
    if(!/^https:\/\/[^/?#]+\/[^?#]*\/thumbnail\.jpe?g(?:[?#].*)?$/i.test(value))continue;
    if(!rows.has(id))rows.set(id,[]);
    if(!rows.get(id).includes(value)&&rows.get(id).length<3)rows.get(id).push(value);
   }
  }
 }
 return rows;
}
async function kickChikuwaImages(origin,id){
 const key=new Request(origin+"/__cache/kick-chikuwa-images-r51");
 try{const cached=await caches.default.match(key);if(cached){const rows=await cached.json();return Array.isArray(rows[id])?rows[id]:[];}}catch{}
 try{const html=await fetchBounded("https://www.chikuwachan.com/live/KCK/",{headers:{accept:"text/html"}},6*1024*1024);const rows=Object.create(null);
 for(const row of parseKickPublic(html)){if(row.thumbnailCandidates.length)rows[row.id]=row.thumbnailCandidates;}
 try{await caches.default.put(key,json(rows,200,"public, max-age=60"));}catch{}return rows[id]||[];
 }catch{return [];}
}
async function kickReferenceImages(origin,id){
 const key=new Request(origin+"/__cache/kick-reference-images-r50");
 try{
  const saved=await caches.default.match(key);
  if(saved){const rows=await saved.json();return Array.isArray(rows[id])?rows[id]:[];}
 }catch{}
 try{
  const html=await fetchBounded("https://cf383735.cloudfree.jp/kick-ar/",{headers:{accept:"text/html"}},3*1024*1024);
  const parsed=parseKickReferenceImages(html),rows=Object.create(null);
  for(const [slug,images] of parsed){
   const checked=images.map(v=>kickProxyImage(v)||validatedThumb(v,"kick")).filter(Boolean);
   if(checked.length)rows[slug]=checked;
  }
  try{await caches.default.put(key,json(rows,200,"public, max-age=60"));}catch{}
  return rows[id]||[];
 }catch{return [];}
}
async function kickEndpointImages(id,known,suffix){
 try{
  const payload=JSON.parse(await fetchBounded("https://kick.com/api/v2/channels/"+encodeURIComponent(id)+suffix,{headers:{accept:"application/json"}},1024*1024));
  const live=kickLivePayload(payload,id,suffix==="/livestream");
  if(!live)return [];
  const started=time(live.start_time??live.started_at??live.created_at),expected=time(known?.startedAt);
  if(started&&expected&&Math.abs(Date.parse(started)-Date.parse(expected))>60000)return [];
  return kickFrameCandidates(live).map(v=>kickProxyImage(v)||validatedThumb(v,"kick")).filter(Boolean);
 }catch{return [];}
}
function oldNicoPageImages(html,id){
 const tag=String(html||"").match(/<script\b[^>]*\bid=["']embedded-data["'][^>]*>/i)?.[0];
 const raw=tag?.match(/\bdata-props\s*=\s*(["'])([\s\S]*?)\1/i)?.[2];
 let p=null;
 if(raw){try{p=JSON.parse(raw.replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")).program;}catch{}}
 const meta=(name)=>{
  for(const [t] of String(html||"").matchAll(/<meta\b[^>]*>/gi)){
   if(t.match(/\s(?:property|name)\s*=\s*(["'])(.*?)\1/i)?.[2]?.toLowerCase()===name)return t.match(/\scontent\s*=\s*(["'])(.*?)\1/i)?.[2]?.replaceAll("&amp;","&")||"";
  }return "";
 };
 const declared=p?.nicoliveProgramId??p?.programId??p?.liveId??p?.id?.value??p?.id;
 const page=meta("og:url");
 const pageId=/^https:\/\/live\.nicovideo\.jp\/watch\/(lv\d{5,15})\/?(?:[?#].*)?$/i.exec(page)?.[1]?.toLowerCase();
 if(declared!=null&&String(declared)!==id&&"lv"+String(declared)!==id)return [];
 if(page&&pageId!==id)return [];
 // The caller uses a fixed watch URL, and refuses all redirects.
 const shot=p?.thumbnail?.screenshot;
 const values=typeof shot==="string"?[shot]:[shot?.large,shot?.middle,shot?.small,shot?.url];
 const poster=meta("og:image");
 const screen=p?.screenshot?.urlSet;
 return [...new Set([...values,screen?.large,screen?.middle,screen?.small,poster,meta("og:image:secure_url"),meta("twitter:image")].filter(v=>typeof v==="string"&&v))].slice(0,8);
}
function oldNicoImageUrl(raw){
 if(typeof raw!=="string"||raw.length>2048||nicoBrandImage(raw))return "";
 try{
  const u=new URL(raw.replaceAll("&amp;","&"),"https://live.nicovideo.jp");
  const host=u.hostname.toLowerCase();
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||!(host==="nimg.jp"||host.endsWith(".nimg.jp")||host==="simg.jp"||host.endsWith(".simg.jp")||host==="nicovideo.jp"||host.endsWith(".nicovideo.jp")))return "";
  return u.href;
 }catch{return "";}
}
async function oldNicoWatchImages(id){
 try{
  // Source implementation from live-ranking-source.zip: direct watch page,
  // thumbnail.screenshot then program poster. No speculative channel API.
  const res=await nicoFetchNoRedirect("https://live.nicovideo.jp/watch/"+id,{signal:AbortSignal.timeout(7000),headers:{accept:"text/html"},cf:{cacheEverything:true,cacheTtl:2}});
  if(!res.ok||!res.body||Number(res.headers.get("content-length")||0)>6291456){try{await res.body?.cancel();}catch{}return [];}
  const reader=res.body.getReader(),decoder=new TextDecoder();let size=0,html="";
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>6291456){await reader.cancel();return [];}html+=decoder.decode(value,{stream:true});}html+=decoder.decode();}finally{reader.releaseLock();}
  return oldNicoPageImages(html,id).map(oldNicoImageUrl).filter(Boolean);
 }catch{return [];}
}
async function thumbnailResponse(raw,type,preview=false,verified=false){
 const validate=value=>validatedThumb(value,type)||(type==="nico"&&verified?oldNicoImageUrl(value):type==="kick"&&verified?kickProxyImage(value):"");
 let url=validate(raw);if(!url)return null;
 const signal=AbortSignal.timeout(type==="nico"?7000:6000);
 const maxBytes=type==="nico"?4194304:2097152;
 try{
  let response;
  for(let i=0;i<3;i++){
   response=await fetch(url,{signal,redirect:"manual",...(type==="nico"?{cf:{cacheEverything:true,cacheTtl:2}}:preview?{cache:"no-store"}:{}),headers:{Accept:"image/avif,image/webp,image/png,image/jpeg,image/gif",Referer:type==="nico"?(new URL(url).hostname==="www.chikuwachan.com"?"https://www.chikuwachan.com/live/":"https://live.nicovideo.jp/"):"https://kick.com/"}});
   if(![301,302,303,307,308].includes(response.status))break;
   const location=response.headers.get("location");if(response.body)await response.body.cancel();if(!location)return null;
   url=validate(new URL(location,url).href);if(!url)return null;
  }
  const contentType=(response.headers.get("content-type")||"").split(";")[0].toLowerCase();
  if(!response.ok||!/^image\/(jpeg|png|webp|gif|avif)$/.test(contentType)||Number(response.headers.get("content-length")||0)>maxBytes||!response.body){if(response.body)await response.body.cancel();return null;}
  const reader=response.body.getReader(),chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>maxBytes){await reader.cancel();return null;}chunks.push(value);}}finally{reader.releaseLock();}
  if(!total)return null;
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return new Response(bytes,{headers:{"content-type":contentType,"cache-control":preview?"public, max-age=3":type==="kick"?"public, max-age=60":"public, max-age=30","x-content-type-options":"nosniff"}});
 }catch{return null;}
}
function homeKickThumbnailRows261(data,id,now=Date.now()){
 const age=now-data?.checkedAt,frame=data?.frames?.kick,at=Date.parse(frame?.fetchedAt);
 if(data?.status!=="ok"||!Number.isFinite(age)||age<0||age>15000||frame?.status!=="ok"||frame?.stale===true||!Number.isFinite(at)||at>now+30000||now-at>180000||!Array.isArray(frame.entries))return [];
 return frame.entries.some(r=>r?.id===id)?frame.entries:[];
}
async function liveThumbnail(request){
 const url=new URL(request.url),type=url.searchParams.get("service"),id=url.searchParams.get("id")||"";
 if(request.method!=="GET")return new Response(null,{status:405});
 if(!(type==="nico"?/^lv\d{5,15}$/.test(id):type==="kick"&&/^[a-z0-9_-]{1,40}$/.test(id)))return new Response(null,{status:400});
 const preview=type==="nico"&&url.searchParams.get("preview")==="1";
 const key=new Request(url.origin+"/__cache/live-thumbnail-"+(type==="nico"?"r59":"r316")+"/"+type+"/"+id+(preview?"/preview":""));
 const sourceKey=new Request(url.origin+"/__cache/nico-preview-source-r59/"+id);
 try{const cached=await caches.default.match(key);if(cached)return cached;}catch{}
 let rows=[];
 // Prefer validated home ranking membership, then normal ranking cache. No user-supplied upstream URLs.
 if(type==="kick")try{const cached=await caches.default.match(new Request(new URL("/__cache/home-ranking-data-r232",url.origin)));if(cached)rows=homeKickThumbnailRows261(await cached.json(),id);}catch{}
 for(const cacheKey of rows.length?[]:rankingCacheKeys(url.origin,type)){
  try{const response=await caches.default.match(cacheKey);const data=response&&await response.json();if(Array.isArray(data?.entries)&&data.entries.some(x=>x.id===id)){rows=data.entries;break;}}catch{}
 }
 // A cold edge may have no ranking cache. Independently observed public
 // listing images can still establish channel membership without trusting caller URLs.
 // Cache API is local to an edge location. A valid public Nico watch ID may
 // use the bounded legacy source even if this edge has no ranking cache.
 const known=rows.find(x=>x.id===id)||{id},rankImages=imageCandidates(known.thumbnail,...(known.thumbnailCandidates||[]));
 if(preview){
  // Only use a previously successful public image URL; never repeat expensive program detail lookups.
  let source="";
  try{const saved=await caches.default.match(sourceKey);if(saved){const value=(await saved.json())?.url;source=oldNicoImageUrl(value)||validatedThumb(value,"nico");}}catch{}
  const response=source?await thumbnailResponse(source,"nico",true,true):null;
  const result=response||new Response(null,{status:404,headers:{"cache-control":"public, max-age=3"}});
  try{await caches.default.put(key,result.clone());}catch{}
  return result;
 }
 // Prefer already observed program images; resolve from fixed public endpoints if unavailable.
 let attempted=new Set(),workingSource="";
 async function tryImages(images,verified=false){
  for(const raw of images){const candidate=validatedThumb(raw,type)||(type==="nico"&&verified?oldNicoImageUrl(raw):type==="kick"&&verified?kickProxyImage(raw):"");if(!candidate||(type==="nico"&&nicoBrandImage(candidate))||attempted.has(candidate)||attempted.size>=(type==="nico"?6:9))continue;attempted.add(candidate);const response=await thumbnailResponse(candidate,type,false,verified);if(response){workingSource=candidate;return response;}}return null;
 }
 const isNicoUser=type==="nico"&&(known.providerKind==="user"||(!known.providerKind&&!known.channelOwner&&!!known.profileUrl));
 const initial=type==="nico"&&!isNicoUser?(known.programThumbnails||[]).filter(v=>!nicoBrandImage(v)):rankImages;
 let result=null;
 if(type==="nico"){
  const direct=await oldNicoWatchImages(id);
  result=await tryImages(direct.slice(0,3),true);
  if(!result&&rows.length){try{const saved=await caches.default.match(sourceKey);if(saved)result=await tryImages([(await saved.json())?.url],true);}catch{}}
 }else result=await tryImages(initial.slice(0,2),known.thumbnailVerified===true);
 // Public listing sources are independent of the home relay.
 if(!result&&type==="nico"&&rows.length)result=await tryImages(initial.slice(0,2));
 if(!result&&type==="kick")result=await tryImages((await kickChikuwaImages(url.origin,id)).slice(0,2),true);
 if(!result&&type==="kick")result=await tryImages((await kickReferenceImages(url.origin,id)).slice(0,1),true);
 if(!result&&type==="kick"&&rows.length){
  for(const suffix of ["/livestream",""]){
   result=await tryImages((await kickEndpointImages(id,known,suffix)).slice(0,2),true);
   if(result)break;
  }
  if(!result)result=await tryImages(rankImages,type==="kick"&&known.thumbnailVerified===true);
 }else if(!result&&rows.length)result=await tryImages(await resolveThumbnailCandidates(type,id,rows),false);
 if(!result&&type==="kick"){
  const relayUrl=new URL('/api/home-ranking-thumbnail',url.origin);
  relayUrl.searchParams.set('service','kick');relayUrl.searchParams.set('id',id);
  const relay=await homeThumbnailResponse(new Request(relayUrl));
  if(relay.ok){
   // Only this public, validated image route is embeddable from the home dashboard.
   // Do not relax the same-origin policy on the underlying home relay endpoint.
   const headers=new Headers(relay.headers);
   headers.set("cross-origin-resource-policy","cross-origin");
   result=new Response(relay.body,{status:200,headers});
  }
 }
 if(!result)result=new Response(null,{status:404,headers:{"cache-control":type==="kick"?"public, max-age=5":"public, max-age=25"}});
 if(type==="nico"&&workingSource){try{await caches.default.put(sourceKey,json({url:workingSource},200,"public, max-age=120"));}catch{}}
 try{await caches.default.put(key,result.clone());}catch{}
 return result;
}

function retainNicoStats(old,row,now=Date.now()){
 const out={...old,...row};
 for(const k of ["advertising","gift"]){
  if(Number.isSafeInteger(row?.[k])&&row[k]>=0){out[k]=row[k];out[k+"At"]=row[k+"At"]??row.checkedAt??null;}
  else if(Number.isSafeInteger(old?.[k])&&old[k]>=0){out[k]=old[k];out[k+"At"]=old[k+"At"]??old.checkedAt??null;}
  if(Number.isFinite(out[k+"At"])&&now-out[k+"At"]>86400000){delete out[k];delete out[k+"At"];}
 }
 let last=null;
 for(const v of [old,row]){
  if(!v)continue;
  for(const [value,at] of [[v.lastActive10m,v.lastActiveAt],[v.active10m,v.activitySampleEnd]])if(Number.isSafeInteger(value)&&value>=0&&Number.isSafeInteger(at)&&at*1000<=now+30000&&now-at*1000<=1800000&&(!last||at>=last.at))last={value,at};
 }
 if(last){out.lastActive10m=last.value;out.lastActiveAt=last.at;if(now-last.at*1000<=240000){out.active10m=last.value;out.activitySampleEnd=last.at;}else{delete out.active10m;delete out.activitySampleEnd;}}
 else{delete out.lastActive10m;delete out.lastActiveAt;if(Number.isFinite(out.activitySampleEnd)&&now-out.activitySampleEnd*1000>240000){delete out.active10m;delete out.activitySampleEnd;}}
 for(const [value,at] of [["active60s","activitySampleEnd"],["activeRecent","activityRecentEnd"]])if(Number.isFinite(out[at])&&now-out[at]*1000>240000||out[at]==null&&Number.isFinite(old?.[at]))delete out[value];
 return out;
}
function statisticsFields(result){
 const out={};
 for(const k of ["advertising","gift","advertisingAt","giftAt","active10m","active60s","activitySampleEnd","activeRecent","activityRecentSeconds","activityRecentEnd","lastActive10m","lastActiveAt"])if(Number.isSafeInteger(result?.[k])&&result[k]>=0)out[k]=result[k];
 return out;
}
async function nicoSupplementalStatistics(request,emit=null,rankInput=null){
 if(request.method!=="GET")return json({status:"error",message:"GETのみ対応"},405);
 const url=new URL(request.url),origin=url.origin;
 let rank=rankInput;
 if(!Array.isArray(rank?.entries)||!rank.entries.length)for(const cacheKey of rankingCacheKeys(origin,"nico")){try{const hit=await caches.default.match(cacheKey);if(hit){rank=await hit.json();if(Array.isArray(rank.entries)&&rank.entries.length)break;}}catch{}}
 if(!Array.isArray(rank?.entries)||!rank.entries.length)return json({status:"pending",message:"ランキングキャッシュ待ち",entries:[]},200,"no-store");
 const rows=rank.entries.slice(0,10).filter(row=>/^lv\d{5,15}$/.test(row.id)),results=[],pending=[],priorById=new Map((Array.isArray(rank.previousStats)?rank.previousStats:[]).filter(v=>/^lv\d{5,15}$/.test(v.id)).map(v=>[v.id,v]));
 for(const row of rows){
  const key=new Request(origin+"/__cache/nico-stats-r96/"+row.id);
  let saved;try{const hit=await caches.default.match(key);if(hit)saved=await hit.json();}catch{}
  const persisted=priorById.get(row.id);if(persisted&&(!saved||persisted.checkedAt>=saved.checkedAt))saved=persisted;
  const source={...statisticsFields(row),checkedAt:Date.parse(rank.fetchedAt)||Date.now()};for(const k of ["advertising","gift"])if(source[k]!=null)source[k+"At"]=source.checkedAt;
  const fields=statisticsFields(retainNicoStats(saved,source));
  if(Number.isFinite(fields.activitySampleEnd)&&Date.now()-fields.activitySampleEnd*1000>240000){delete fields.active10m;delete fields.active60s;delete fields.activitySampleEnd;}
  if(Number.isFinite(fields.activityRecentEnd)&&Date.now()-fields.activityRecentEnd*1000>240000){delete fields.activeRecent;delete fields.activityRecentSeconds;delete fields.activityRecentEnd;}
  if(saved){const retained={...saved,...fields};for(const k of ["active10m","active60s","activitySampleEnd","activeRecent","activityRecentSeconds","activityRecentEnd"])if(fields[k]==null)delete retained[k];results.push(retained);if(Date.now()-saved.checkedAt<20000)continue;}
  if(!saved&&fields.advertising!=null&&fields.gift!=null&&fields.active10m!=null){results.push({id:row.id,...fields,stage:"公開統計取得済み",checkedAt:Date.now()});continue;}
  pending.push({row,key,saved,fields});
 }
 if(emit&&results.length)emit({status:"ok",entries:[...results]});
 const rotation=Math.floor(Date.now()/10000)%10;
 pending.sort((a,b)=>(a.saved?.checkedAt||0)-(b.saved?.checkedAt||0)||((rows.indexOf(a.row)-rotation+10)%10)-((rows.indexOf(b.row)-rotation+10)%10));
 await Promise.all(pending.slice(0,2).map(async({row,key,fields})=>{
  const result={id:row.id,...fields,stage:"番組情報取得失敗",checkedAt:Date.now()};
  if(!Number.isFinite(result.activitySampleEnd)||Date.now()-result.activitySampleEnd*1000>180000){delete result.active10m;delete result.active60s;delete result.activitySampleEnd;}
  try{
   const page=await fetchBounded("https://live.nicovideo.jp/watch/"+row.id,{headers:{accept:"text/html"}},6*1024*1024);
   const detail=publicNicoDetail(page,row.id);
   if(detail){
    Object.assign(result,nicoAccountIdentity(detail));if(detail.profileUrl)result.profileUrl=detail.profileUrl;if(detail.providerKind)result.providerKind=detail.providerKind;if(detail.startedAt)result.startedAt=detail.startedAt;
    for(const [k,v] of Object.entries(statisticsFields(detail))){if(k==="advertising"||k==="gift"){result[k]=v;result[k+"At"]=Date.now();}else if(result[k]==null)result[k]=v;}
    result.stage="公式統計接続先未取得";
    if(emit)emit({status:"ok",entries:[{...result,stage:"番組情報取得済み・追加統計確認中",checkedAt:Date.now()}]});
    if(detail.statisticsEndpoint){
     const wantActivity=result.active10m==null||!Number.isFinite(result.activitySampleEnd)||Date.now()-result.activitySampleEnd*1000>120000;
     const stat=await fetchNicoStatistics(detail.statisticsEndpoint,wantActivity,detail.startedAt||row.startedAt,emit?value=>{const at=Date.now(),fields=statisticsFields(value);for(const k of ["advertising","gift"])if(fields[k]!=null)fields[k+"At"]=at;emit({status:"ok",entries:[{...result,...fields,stage:"公式統計受信済み・履歴確認中",checkedAt:at}]});}:null);
     result.stage=stat?.watchStage||"公式統計通信失敗";
     if(stat){
      Object.assign(result,statisticsFields(stat));for(const k of ["advertising","gift"])if(stat[k]!=null)result[k+"At"]=Date.now();
      if(wantActivity&&result.advertising!=null&&result.gift!=null)result.stage=stat.activityStage||"コメント履歴接続先未取得";
     }
    }
   }
  }catch(e){result.stage="番組情報: "+diagnostic(e);}
  if(result.advertising!=null&&result.gift!=null&&result.active10m!=null)result.stage="3項目取得済み";
  else if(result.advertising!=null&&result.gift!=null)result.stage="広告・ギフト取得済み／"+result.stage;
  result.checkedAt=Date.now();const retained=retainNicoStats(fields,result,result.checkedAt);results.push(retained);
  if(emit)emit({status:"ok",entries:[retained]});
  try{await caches.default.put(key,json(retained,200,"public, max-age="+(900)));}catch{}
 }));
 return json({status:"ok",entries:results,pending:Math.max(0,pending.length-2)},200,"no-store");
}

function nicoStatisticsStream(request,rankInput=null){
 const encoder=new TextEncoder();let closed=false;
 const body=new ReadableStream({
  start(controller){
   const emit=value=>{if(!closed)controller.enqueue(encoder.encode(JSON.stringify(kickRankingNames720(value))+"\n"));};
   (async()=>{try{const result=await nicoSupplementalStatistics(request,emit,rankInput);emit({...await result.json(),done:true});}
   catch{try{emit({status:"error",message:"追加統計通信失敗",done:true});}catch{}}
   finally{if(!closed){closed=true;controller.close();}}})();
  },
  cancel(){closed=true;}
 });
 return new Response(body,{headers:{"content-type":"application/x-ndjson; charset=utf-8","cache-control":"no-store, no-transform","x-content-type-options":"nosniff"}});
}
function connectionError(e){const message=String(e?.message||"");return /^HTTP \d{3}$/.test(message)?message:e?.name==="TimeoutError"||e?.name==="AbortError"?"タイムアウト":"接続失敗・応答確認";}
async function kickConnectionProbe(env,getToken,readApi,clock){
 const out={webhookMode:cloudflareOwnsKickWebhook(env)?"cloudflare":"home",configured:!!(env.KICK_CLIENT_ID&&env.KICK_CLIENT_SECRET),clientIdConfigured:!!env.KICK_CLIENT_ID,clientSecretConfigured:!!env.KICK_CLIENT_SECRET,tokenStatus:"未設定",livestreamStatus:"未確認",giftApiStatus:"未確認",giftDbConfigured:!!env.KICK_GIFT_DB,giftSubscriptionsConfigured:!!env.KICK_GIFT_SUBSCRIPTION_IDS,giftDbStatus:"未設定",checkedAt:clock()};
 if(out.configured){
  try{
   const token=await getToken(env);
   if(typeof token!=="string"||!token)throw Error("認証失敗");
   out.tokenStatus="接続成功";
   if(!cloudflareOwnsKickWebhook(env))out.giftSubscriptionStatus="自宅管理・Cloudflare購読変更停止";else try{const subscriptions=giftSubscriptionRows(await readApi("https://api.kick.com/public/v1/events/subscriptions",token));const ids=giftAllowedIds(env),matched=String(env.KICK_GIFT_SUBSCRIPTION_IDS||"").trim()?subscriptions.filter(x=>ids.includes(x.id.toUpperCase())):subscriptions;out.giftSubscriptionStatus="公式API確認: KICKs "+subscriptions.filter(x=>x.event==="kicks.gifted").length+"件 / ギフトサブ "+subscriptions.filter(x=>x.event==="channel.subscription.gifts").length+"件 / チャット "+subscriptions.filter(x=>x.event==="chat.message.sent").length+"件 ／ 受信対象 "+matched.length+"件"+(String(env.KICK_GIFT_SUBSCRIPTION_IDS||"").trim()?"（手動ID照合）":"（公式API自動照合）");}catch(e){out.giftSubscriptionStatus="公式購読確認失敗: "+connectionError(e);}
   try{const data=await readApi("https://api.kick.com/public/v2/livestreams?limit=1",token);if(!Array.isArray(data?.data))throw Error("応答形式不正");out.livestreamStatus="接続成功";
    const slug=data.data.find(x=>typeof x?.channel?.slug==="string"&&/^[a-z0-9_-]{1,40}$/i.test(x.channel.slug))?.channel.slug;
    if(slug){
     try{const channel=await readApi("https://api.kick.com/public/v1/channels?slug="+encodeURIComponent(slug),token);if(!Array.isArray(channel?.data))throw Error("応答形式不正");const match=channel.data.find(x=>x.slug?.toLowerCase()===slug.toLowerCase());out.giftApiStatus=match&&Number.isSafeInteger(match.active_gifted_subscribers_count)&&match.active_gifted_subscribers_count>=0?"接続成功・有効数取得可":"接続成功・項目未確認";}catch(e){out.giftApiStatus=connectionError(e);}
    }else out.giftApiStatus="確認用配信なし";
   }catch(e){out.livestreamStatus=connectionError(e);}
  }catch(e){out.tokenStatus=connectionError(e);}
 }
 if(!cloudflareOwnsKickWebhook(env)){Object.assign(out,{giftDbStatus:"休止（自宅管理）",giftReceiveStatus:"Cloudflare受信停止",chatDbStatus:"休止（自宅管理）",kicksEventCount:null,giftSubEventCount:null,lastGiftReceivedAt:null,chatReceiptCount:null,lastChatReceivedAt:null,checkedAt:clock()});return out;}
 out.giftReceiveStatus="受信DB未設定";out.kicksEventCount=null;out.giftSubEventCount=null;out.lastGiftReceivedAt=null;
 if(out.giftDbConfigured){try{const now=clock(),r=await env.KICK_GIFT_DB.prepare("SELECT COUNT(CASE WHEN kind = 'kicks.gifted' THEN 1 END) AS kicks, COUNT(CASE WHEN kind = 'channel.subscription.gifts' THEN 1 END) AS subs, MAX(occurred_at) AS latest FROM kick_gift_events WHERE occurred_at >= ? AND occurred_at <= ?").bind(now-86400000,now).first();out.giftDbStatus="接続成功";out.kicksEventCount=Number(r?.kicks)||0;out.giftSubEventCount=Number(r?.subs)||0;out.lastGiftReceivedAt=Number(r?.latest)||null;out.giftReceiveStatus=out.kicksEventCount+out.giftSubEventCount>0?"直近24時間の受信記録あり":"直近24時間の受信記録なし";}catch{out.giftDbStatus="接続失敗・テーブル確認";out.giftReceiveStatus="DB確認失敗";}}
 out.chatDbStatus="未設定";out.chatReceiptCount=null;out.lastChatReceivedAt=null;
 if(out.giftDbConfigured){try{const now=clock(),r=await env.KICK_GIFT_DB.prepare("SELECT COUNT(*) AS count, MAX(occurred_at) AS latest FROM kick_chat_receipts WHERE occurred_at > ? AND occurred_at <= ?").bind(now-600000,now).first();out.chatDbStatus="接続成功";out.chatReceiptCount=Number(r?.count)||0;out.lastChatReceivedAt=Number(r?.latest)||null;}catch{out.chatDbStatus="チャット受信テーブル未確認・購読登録で初期化";}}
 out.checkedAt=clock();
 return out;
}
function adminSessionParts(value,now){
 if(typeof value!=="string"||value.length>150)return null;
 const m=/^(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(value);
 if(!m)return null;
 const expiry=Number(m[1]);
 if(expiry<=now||expiry>now+3600)return null;
 return {message:m[1]+"."+m[2],signature:m[3]};
}
function adminCookieValue(raw){
 if(typeof raw!=="string"||raw.length>8192)return "";
 const values=raw.split(";").map(s=>s.trim()).filter(s=>s.startsWith("__Host-kick_admin="));
 return values.length===1?values[0].slice("__Host-kick_admin=".length):"";
}
function adminSecretReady(value){return typeof value==="string"&&value.length>=12&&value.length<=256&&/^[!-~]+$/.test(value);}
function equalDigest(a,b){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;}
const ADMIN_COOKIE="__Host-kick_admin";
const ADMIN_COOKIE_FLAGS="; Path=/; Secure; HttpOnly; SameSite=Strict";
function adminHex(bytes){return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,"0")).join("");}
async function adminSign(message,secret){
 const encoder=new TextEncoder();
 const key=await crypto.subtle.importKey("raw",encoder.encode("kick-admin-session-v1:"+secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return adminHex(await crypto.subtle.sign("HMAC",key,encoder.encode(message)));
}
async function kickAdminAuthorized(request,env){
 if(!adminSecretReady(env.KICK_ADMIN_PASSWORD)||new URL(request.url).protocol!=="https:")return false;
 const session=adminSessionParts(adminCookieValue(request.headers.get("cookie")),Math.floor(Date.now()/1000));
 if(!session)return false;
 const expected=await adminSign(session.message,env.KICK_ADMIN_PASSWORD);
 const encoder=new TextEncoder();
 return equalDigest(encoder.encode(expected),encoder.encode(session.signature));
}
async function adminPasswordMatches(password,secret){
 if(!password)return false;
 const encoder=new TextEncoder();
 const a=new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(password)));
 const b=new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(secret)));
 return equalDigest(a,b);
}
async function adminReadForm(request){
 if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get("content-type")||"")||Number(request.headers.get("content-length")||0)>2048||!request.body)return null;
 const reader=request.body.getReader(),decoder=new TextDecoder();let n=0,text="";
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>2048){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}
 const p=new URLSearchParams(text+decoder.decode()),name=p.getAll("username"),password=p.getAll("password");
 return name.length===1&&password.length===1&&name[0]==="admin"&&adminSecretReady(password[0])?password[0]:null;
 }catch{return null;}finally{reader.releaseLock();}
}
function adminResponse(body,status,headers={}){
 return new Response(body,{status,headers:{"cache-control":"no-store, private","x-content-type-options":"nosniff","x-frame-options":"DENY","referrer-policy":"same-origin",...headers}});
}
const KICK_ADMIN_PAGE="<!doctype html><html lang=\"ja\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>管理者専用 | Kick API接続</title><style>:root{--paper:#fff;--line:#dce4ee;--ink:#182236;--muted:#53657a;--bg:#f1f5fa}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 system-ui,\"Meiryo\",sans-serif}main{width:min(950px,calc(100% - 32px));margin:24px auto}.heading{display:flex;justify-content:space-between;align-items:center;gap:12px}h2{margin:0;font-size:22px}.rank-eyebrow,.hint,.status{color:var(--muted);font-size:13px}button{cursor:pointer}button:disabled{opacity:.6}a{color:#1859b8}.kick-api-settings{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:18px;margin:24px 0}.kick-check{padding:8px 14px;border:1px solid #b7c5d6;border-radius:8px;background:white;color:var(--ink);font-weight:700}.kick-api-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}.kick-api-grid div{padding:10px;background:var(--bg);border-radius:8px}.kick-api-grid dt{font-size:12px;color:var(--muted)}.kick-api-grid dd{margin:0;font-weight:700;font-size:14px;overflow-wrap:anywhere}.kick-api-settings summary{cursor:pointer;font-weight:700}.kick-api-settings code{overflow-wrap:anywhere}.kick-api-settings ol{padding-left:1.4em}.kick-registered{margin-top:20px;border-top:1px solid var(--line);padding-top:14px}.kick-registered h3{font-size:17px;margin:0}.kick-registered-scroll{overflow-x:auto}.kick-registered table{width:100%;border-collapse:collapse;font-size:13px;min-width:420px}.kick-registered th,.kick-registered td{text-align:left;padding:9px 8px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.kick-registered thead{background:var(--bg)}.kick-registered th small{display:block;color:var(--muted);font-weight:400}.kick-remove{display:block;margin-top:5px;padding:4px 8px;border:1px solid #c78b8b;border-radius:6px;background:#fff;color:#9a2525;font:inherit;white-space:nowrap}.kick-remove:hover{background:#fff1f1}.kick-sub-ok{color:#176f43;font-weight:700}.kick-sub-none{color:var(--muted)}.kick-sub-limit{color:#a05b11;font-weight:700}.budget-table{width:100%;border-collapse:collapse;font-size:13px}.budget-table th,.budget-table td{text-align:left;padding:8px;border-bottom:1px solid var(--line)}.budget-table thead{background:var(--bg)}.budget-meters{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.budget-meters>div{background:var(--bg);border-radius:8px;padding:12px;min-width:0}.budget-meters progress[hidden]{display:none}.budget-meters progress{display:block;width:100%;height:12px;margin:9px 0;accent-color:#1859b8}.budget-meters p{font-size:13px;margin:0;overflow-wrap:anywhere}</style></head><body><main><p><a href=\"/\">← ホームページ</a> ／ 管理者専用</p><section class=\"kick-api-settings\" id=\"free-budget\"><div class=\"heading\"><div><span class=\"rank-eyebrow\">CLOUDFLARE / FREE</span><h2>無料枠・使用状況</h2></div><button class=\"kick-check\" type=\"button\" id=\"budget-refresh\">使用状況更新</button></div><p class=\"hint\">Cloudflare公式無料プランの上限（2026年11月28日確認）。契約プランの実際の状態・アカウント全体の消費量は未連携です。</p><h3>Cloudflare公式無料上限</h3><div class=\"kick-registered-scroll\"><table class=\"budget-table\"><thead><tr><th>対象</th><th>無料上限</th></tr></thead><tbody><tr><td>Workers リクエスト</td><td>100,000回 / 日</td></tr><tr><td>Workers CPU時間</td><td>10ms / 実行</td></tr><tr><td>Workers サブリクエスト</td><td>50回 / リクエスト</td></tr><tr><td>Durable Objects リクエスト</td><td>100,000回 / 日</td></tr><tr><td>Durable Objects 実行時間</td><td>13,000 GB秒 / 日</td></tr><tr><td>Durable Objects SQLite 読み取り / 書き込み</td><td>5,000,000行 / 100,000行 / 日</td></tr><tr><td>Durable Objects SQLite 保存容量</td><td>合計5GB</td></tr><tr><td>D1 読み取り</td><td>5,000,000行 / 日</td></tr><tr><td>D1 書き込み</td><td>100,000行 / 日</td></tr><tr><td>D1 保存容量</td><td>合計5GB</td></tr></tbody></table></div><p class=\"hint\">日次枠は日本時間9:00（UTC 0:00）にリセット。保存容量は日次リセットされません。公式使用量は未取得。</p><p><a href=\"https://dash.cloudflare.com/\" target=\"_blank\" rel=\"noopener noreferrer\">Cloudflare管理画面で実際の使用量を確認</a> ／ <a href=\"https://developers.cloudflare.com/workers/platform/limits/\" target=\"_blank\" rel=\"noopener noreferrer\">Workers</a> ・ <a href=\"https://developers.cloudflare.com/durable-objects/platform/pricing/\" target=\"_blank\" rel=\"noopener noreferrer\">Durable Objects</a> ・ <a href=\"https://developers.cloudflare.com/d1/platform/pricing/\" target=\"_blank\" rel=\"noopener noreferrer\">D1</a></p><h3>自宅サーバーのランキング取得状況（実測）</h3><p class=\"hint\">既存の共有スナップショットを再利用します。ニコニコ・Kickの取得済み番組数と最終更新、サーバーのCPU・メモリを表示します。自宅サーバーには下記Cloudflare旧待機取得枠の上限を適用しません。</p><dl class=\"kick-api-grid\"><div><dt>ニコニコ｜取得番組数・取得時刻</dt><dd id=\"budget-home-nico\">未取得</dd></div><div><dt>Kick｜取得番組数・取得時刻</dt><dd id=\"budget-home-kick\">未取得</dd></div><div><dt>自宅CPU使用率</dt><dd id=\"budget-home-cpu\">未取得</dd></div><div><dt>自宅メモリ使用率</dt><dd id=\"budget-home-memory\">未取得</dd></div><div><dt>負荷の観測時刻（日本時間）</dt><dd id=\"budget-home-load-at\">未取得</dd></div></dl><p id=\"budget-home-state\" class=\"hint\" role=\"status\" aria-live=\"polite\">自宅サーバーの共有スナップショットを確認中…</p><h3>このサイト独自のランキング取得枠（実測・予約込み）</h3><h4>自宅サーバー（現在の運用）｜実際のランキング取得処理</h4><p class=\"hint\">ニコニコ・Kick・共有ブリッジの当日開始分の処理開始回数と経過時間をローカルで日次記録。処理時間は同時実行分も加算され、CPU時間・公式APIリクエスト数とは異なります。ブリッジが通信を省略する場合も処理開始に含みます。自宅サーバーにはCloudflareの事前予約方式・取得上限を適用しません。日次集計は日本時間9:00で区切ります。</p><dl class=\"kick-api-grid\"><div><dt>本日の取得処理開始回数</dt><dd id=\"budget-home-started325\">未取得</dd></div><div><dt>完了処理の実測経過時間</dt><dd id=\"budget-home-work325\">未取得</dd></div><div><dt>実行中の取得処理</dt><dd id=\"budget-home-running325\">未取得</dd></div><div><dt>実行中処理の実測経過時間</dt><dd id=\"budget-home-ongoing325\">未取得</dd></div><div><dt>中断（時間未計測）</dt><dd id=\"budget-home-interrupted325\">未取得</dd></div><div><dt>事前予約方式</dt><dd>なし（自宅の取得上限なし）</dd></div><div><dt>ニコニコ</dt><dd id=\"budget-home-nicoruns325\">未取得</dd></div><div><dt>Kick</dt><dd id=\"budget-home-kickruns325\">未取得</dd></div><div><dt>共有ブリッジ</dt><dd id=\"budget-home-bridgeruns325\">未取得</dd></div></dl><p id=\"budget-acquisition-state325\" class=\"hint\" role=\"status\" aria-live=\"polite\">自宅の実測台帳を確認中…</p><h4>旧Cloudflare待機取得枠（実測・予約込み）</h4><p class=\"hint\"><strong>旧Cloudflare待機取得専用</strong>。ニコ生・Kick共通の旧取得サイクル数と処理経過時間です。自宅サーバーの取得数・CPU時間、公式リクエスト数、課金対象時間、D1消費量とは異なります。記録が取得できた実行中は安全予約分を含みます。</p><div id=\"budget-meters\" class=\"budget-meters\"><div><strong>取得回数</strong><progress id=\"budget-cycle-bar\" max=\"100\"></progress><p id=\"budget-cycle-value\">未確認</p></div><div><strong>処理経過時間</strong><progress id=\"budget-work-bar\" max=\"100\"></progress><p id=\"budget-work-value\">未確認</p></div><div><strong>閲覧者なし時の休止基準（共通処理時間）</strong><progress id=\"budget-idle-bar\" max=\"100\"></progress><p id=\"budget-idle-value\">未確認</p></div></div><p id=\"budget-state\" role=\"status\" aria-live=\"polite\" class=\"hint\">使用状況を確認中…</p><h3>自宅保存の圧縮・容量（実測）</h3><p class=\"hint\">専用ギフト履歴JSONのみ可逆圧縮します。画像・動作中のSQLite本体は変更しません。サイズは論理サイズであり、PCの割当容量と異なる場合があります。</p><dl class=\"kick-api-grid\"><div><dt>圧縮で削減した割当容量（起動後確認分）</dt><dd id=\"budget-compress-saved325\">未取得</dd></div><div><dt>圧縮確認済みファイル（起動後）</dt><dd id=\"budget-compress-files325\">未取得</dd></div><div><dt>SQLite本体の論理サイズ</dt><dd id=\"budget-compress-db325\">未取得</dd></div><div><dt>WALの論理サイズ</dt><dd id=\"budget-compress-wal325\">未取得</dd></div></dl><p id=\"budget-compress-state325\" class=\"hint\" role=\"status\" aria-live=\"polite\">自宅の保存圧縮状況を確認中…</p></section><section class=\"kick-api-settings\" id=\"kick-api\" aria-labelledby=\"kick-api-title\">\n <div class=\"heading\"><div><span class=\"rank-eyebrow\">KICK / OFFICIAL API</span><h2 id=\"kick-api-title\">Kick API接続</h2></div><button class=\"kick-check\" id=\"kick-api-check\" type=\"button\">接続確認</button></div>\n <p class=\"hint\">公式ランキング・ギフト情報のサーバー接続設定です。認証情報は公開ページに入力せず、CloudflareのSecretに登録してください。</p>\n <dl class=\"kick-api-grid\">\n <div><dt>Client ID</dt><dd id=\"kick-id-status\">未確認</dd></div><div><dt>Client Secret</dt><dd id=\"kick-secret-status\">未確認</dd></div><div><dt>公式API認証</dt><dd id=\"kick-token-status\">未確認</dd></div><div><dt>配信一覧API</dt><dd id=\"kick-live-status\">未確認</dd></div><div><dt>ギフトサブスクAPI</dt><dd id=\"kick-sub-status\">未確認</dd></div><div><dt>ギフト受信DB</dt><dd id=\"kick-db-status\">未確認</dd></div><div><dt>Webhook購読ID設定</dt><dd id=\"kick-hook-status\">未確認</dd></div><div><dt>Webhook受信記録</dt><dd id=\"kick-receive-status\">未確認</dd></div><div><dt>KICKsイベント件数 / 24時間</dt><dd id=\"kick-event-count\">未確認</dd></div><div><dt>ギフトサブイベント件数 / 24時間</dt><dd id=\"kick-sub-event-count\">未確認</dd></div><div><dt>最新イベント時刻</dt><dd id=\"kick-last-event\">未確認</dd></div><div><dt>チャット受信DB</dt><dd id=\"kick-chat-db\">未確認</dd></div><div><dt>チャット受信件数 / 10分</dt><dd id=\"kick-chat-count\">未確認</dd></div><div><dt>最新チャット受信時刻</dt><dd id=\"kick-chat-last\">未確認</dd></div></dl>\n <p id=\"kick-api-result\" class=\"status\" role=\"status\" aria-live=\"polite\">設定後に接続確認を押してください。確認結果は最大60秒キャッシュされます。</p>\n <details><summary>接続設定方法（管理者用）</summary><ol><li><a href=\"https://docs.kick.com/\" target=\"_blank\" rel=\"noopener noreferrer\">Kick公式開発者ドキュメント</a>を参照し、KickのDeveloper設定でアプリを作成してClient IDとClient Secretを取得。</li><li><a href=\"https://dash.cloudflare.com/\" target=\"_blank\" rel=\"noopener noreferrer\">Cloudflare管理画面</a>の Workers &amp; Pages → kanachin-app-collection → Settings → Variables and Secrets で <code>KICK_CLIENT_ID</code> と <code>KICK_CLIENT_SECRET</code> をSecretとして登録し、反映。</li><li>このページに戻り、接続確認を実行。</li></ol><p class=\"hint\">KICKsギフトの受信には別途D1と公式Webhook購読が必要です。<br>① CloudflareでD1を作成し kick-gifts.sql を実行。Workerのバインディング名は KICK_GIFT_DB。<br>② Kick Developerのアプリ編集で Enable Webhooks をONにし、下記URLを登録。<br>③ 公式イベント購読APIで対象配信者の kicks.gifted と channel.subscription.gifts (version 1) を登録。既存の公式購読はAPIで自動照合。KICK_GIFT_SUBSCRIPTION_IDS を設定済みの場合はそのIDだけ許可します。<br>④ 再度接続確認。設定前のギフトは取得できません。購読ID設定済みは実際の受信成功を示すものではありません。</p><p>Webhook URL：<code id=\"kick-hook-url\">/api/kick-gift-events</code></p><p><a href=\"https://github.com/kanenao/kanachin-app-collection#readme\" target=\"_blank\" rel=\"noopener noreferrer\">ギフト受信設定の詳細</a></p></details>\n </section><p class=\"hint\">共有端末では利用後にブラウザーを閉じてください。ブラウザーのHTTP認証情報が保持される場合があります。</p></main><script>async function checkKickApi(){\n const button=document.getElementById(\"kick-api-check\"),status=document.getElementById(\"kick-api-result\");\n button.disabled=true;status.textContent=\"Kick公式APIに接続中…\";\n try{\n  const response=await fetch(\"/admin/status\",{cache:\"no-store\",signal:AbortSignal.timeout(35000)});if(!response.ok)throw Error(\"HTTP \"+response.status);\n  const d=await response.json();if(typeof d.configured!==\"boolean\")throw Error(\"応答形式不正\");\n  const values={\"kick-id-status\":d.clientIdConfigured?\"設定済み\":\"未設定\",\"kick-secret-status\":d.clientSecretConfigured?\"設定済み\":\"未設定\",\"kick-token-status\":d.tokenStatus,\"kick-live-status\":d.livestreamStatus,\"kick-sub-status\":d.giftApiStatus,\"kick-db-status\":d.giftDbStatus,\"kick-hook-status\":d.giftSubscriptionStatus||(d.giftSubscriptionsConfigured?\"手動ID設定済み・公式確認不可\":\"公式API自動照合・未確認\"),\"kick-receive-status\":d.giftReceiveStatus,\"kick-event-count\":Number.isSafeInteger(d.kicksEventCount)?String(d.kicksEventCount)+\"件\":\"未確認\",\"kick-sub-event-count\":Number.isSafeInteger(d.giftSubEventCount)?String(d.giftSubEventCount)+\"件\":\"未確認\",\"kick-chat-db\":d.chatDbStatus,\"kick-chat-count\":Number.isSafeInteger(d.chatReceiptCount)?String(d.chatReceiptCount)+\"件\":\"未確認\",\"kick-chat-last\":d.lastChatReceivedAt?new Date(d.lastChatReceivedAt).toLocaleString(\"ja-JP\",{timeZone:\"Asia/Tokyo\"}):\"記録なし\",\"kick-last-event\":d.lastGiftReceivedAt?new Date(d.lastGiftReceivedAt).toLocaleString(\"ja-JP\",{timeZone:\"Asia/Tokyo\"}):\"記録なし\"};\n  for(const [id,value] of Object.entries(values))document.getElementById(id).textContent=typeof value===\"string\"?value:\"未確認\";\n  status.textContent=(d.livestreamStatus===\"接続成功\"?\"公式API接続確認成功\":d.configured?\"接続結果を確認してください\":\"管理者のAPI認証設定が必要です\")+\" ／ 確認時刻 \"+new Date(d.checkedAt).toLocaleTimeString(\"ja-JP\",{timeZone:\"Asia/Tokyo\"});\n }catch{status.textContent=\"接続確認APIに通信できませんでした。再試行してください。\";}finally{button.disabled=false;}\n}\ndocument.getElementById(\"kick-api-check\").addEventListener(\"click\",checkKickApi);\nconst hookUrl=document.getElementById(\"kick-hook-url\");if(hookUrl)hookUrl.textContent=location.origin+\"/api/kick-gift-events\";\nfunction initKickRegisteredList(){\n const button=document.getElementById(\"kick-registered-refresh\"),status=document.getElementById(\"kick-registered-status\"),body=document.getElementById(\"kick-registered-rows\");if(!button||!status||!body)return;\n const keys=[\"chat.message.sent\",\"kicks.gifted\",\"channel.subscription.gifts\"];let busy=false,last=0;\n const removalStatus=document.getElementById(\"kick-removal-status\"),labels={\"chat.message.sent\":\"チャット\",\"kicks.gifted\":\"KICKsギフト\",\"channel.subscription.gifts\":\"ギフトサブスク\",all:\"3種類すべて\"};\n function removalButton(group,kind,count){const el=document.createElement(\"button\");el.type=\"button\";el.className=\"kick-remove\";el.textContent=kind===\"all\"?\"一括解除\":\"解除\";el.disabled=count>30;el.title=\"公式購読を解除（\"+labels[kind]+\" \"+count+\"件）\";el.addEventListener(\"click\",async()=>{\n  if(busy||!window.confirm((group.slug||\"ID \"+group.id)+\" の \"+labels[kind]+\" \"+count+\"件を解除しますか？\\n同じKickアプリを使用する自宅サーバーにも影響します。ランキング対象は自動再登録される場合があります。\"))return;\n  busy=true;button.disabled=true;for(const b of body.querySelectorAll(\"button\"))b.disabled=true;removalStatus.textContent=\"公式購読を解除中…\";\n  try{const res=await fetch(\"/admin/unsubscribe\",{method:\"POST\",body:new URLSearchParams({broadcaster:String(group.id),kind,count:String(count),confirm:\"yes\"}),cache:\"no-store\",signal:AbortSignal.timeout(35000)});const d=await res.json();removalStatus.textContent=String(d.message||\"解除結果を確認できません。\").slice(0,300);}\n  catch{removalStatus.textContent=\"解除の結果を確認できません。最新の一覧を確認してください。\";}\n  finally{busy=false;button.disabled=false;for(const b of body.querySelectorAll(\"button\"))b.disabled=false;await load(true);}\n });return el;}\n async function load(force=false){\n  if(busy||(!force&&Date.now()-last<5000))return;busy=true;last=Date.now();button.disabled=true;status.textContent=\"公式購読一覧を確認中…\";\n  try{\n   const res=await fetch(\"/admin/subscriptions\",{cache:\"no-store\",signal:AbortSignal.timeout(70000)});let d;try{d=await res.json();}catch{throw Error(res.status===401?\"管理者ログインし直してください。\":\"一覧の応答を確認できません。\");}\n   if(!res.ok||d.status!==\"ok\"||!Array.isArray(d.channels))throw Error(d.message||\"公式購読一覧を取得できません。\");\n   const fragment=document.createDocumentFragment();\n   for(const group of d.channels){\n    if(!Number.isSafeInteger(group.id)||group.id<=0)continue;\n    const tr=document.createElement(\"tr\"),name=document.createElement(\"th\");name.scope=\"row\";\n    if(typeof group.slug===\"string\"&&/^[a-z0-9_-]{1,40}$/i.test(group.slug)){const a=document.createElement(\"a\");a.href=\"https://kick.com/\"+encodeURIComponent(group.slug);a.target=\"_blank\";a.rel=\"noopener noreferrer\";a.textContent=group.slug;name.append(a);}else{name.textContent=\"配信者名未取得\";}\n    const id=document.createElement(\"small\");id.textContent=\"ID: \"+group.id;name.append(id);tr.append(name);\n    for(const key of keys){const td=document.createElement(\"td\"),e=group.events?.[key];if(!e?.count){td.textContent=\"未登録\";td.className=\"kick-sub-none\";}else if(e.allowed===e.count){td.textContent=\"登録済み\"+(e.count>1?\"（\"+e.count+\"件）\":\"\");td.className=\"kick-sub-ok\";}else{td.textContent=e.allowed?\"一部制限対象\":\"制限対象\";td.className=\"kick-sub-limit\";td.title=\"公式購読 \"+e.count+\"件／受信許可 \"+e.allowed+\"件\";}if(!d.readOnly&&Number.isSafeInteger(e?.count)&&e.count>0)td.append(removalButton(group,key,e.count));tr.append(td);}\n    const actions=document.createElement(\"td\"),count=keys.reduce((sum,key)=>sum+(Number.isSafeInteger(group.events?.[key]?.count)?group.events[key].count:0),0);if(d.readOnly)actions.textContent=\"閲覧のみ\";else if(count>0)actions.append(removalButton(group,\"all\",count));tr.append(actions);\n    fragment.append(tr);\n   }\n   body.replaceChildren(fragment);\n   status.textContent=d.channelCount+\"配信者 ／ \"+d.eventCount+\"購読\"+(d.nameLookupIncomplete?\" ／ 一部の配信者名は未取得\":\"\")+\" ／ 確認 \"+new Date(d.checkedAt).toLocaleString(\"ja-JP\",{timeZone:\"Asia/Tokyo\"})+(d.channelCount===0?\" ／ 登録済み配信者なし\":\"\");\n  }catch(e){status.textContent=\"一覧更新失敗：\"+String(e?.message||\"通信失敗\").slice(0,200)+(body.childElementCount?\" ／ 前回表示を保持しています\":\"\");}\n  finally{busy=false;button.disabled=false;}\n }\n button.addEventListener(\"click\",()=>void load());if(body.dataset.readonly!==\"1\")void load();\n}\ndocument.addEventListener(\"DOMContentLoaded\",initKickRegisteredList);\nfunction initRankingBudget(){\n const button=document.getElementById(\"budget-refresh\"),state=document.getElementById(\"budget-state\"),homeState=document.getElementById(\"budget-home-state\");if(!button||!state||!homeState)return;\n let busy=false,last=0,hasHome=false,hasCloud=false;\n const fmt=n=>Number(n).toLocaleString(\"ja-JP\"),sec=n=>fmt(Math.floor(n/1000))+\"秒\",good=n=>typeof n===\"number\"&&Number.isFinite(n)&&n>=0;\n const date=n=>good(n)&&n>0?new Date(n).toLocaleString(\"ja-JP\",{timeZone:\"Asia/Tokyo\"}):\"未取得\";\n const set=(id,v)=>document.getElementById(id).textContent=v;\n function homeAcquisition(d){\n  const state=document.getElementById(\"budget-acquisition-state325\");\n  if(d?.status!==\"ok\"||!Array.isArray(d.jobs)){state.textContent=\"自宅の実測台帳は未取得です。対応版の起動後から計測します。前回表示がある場合は保持しています。\";return;}\n  const sum=k=>d.jobs.reduce((n,j)=>n+j[k],0),duration=n=>n<1000?fmt(n)+\"ms\":(n/1000).toLocaleString(\"ja-JP\",{maximumFractionDigits:1})+\"秒\";\n  set(\"budget-home-started325\",fmt(sum(\"started\"))+\"回（完了 \"+fmt(sum(\"completed\"))+\"回）\");set(\"budget-home-work325\",duration(sum(\"workMs\")));\n  set(\"budget-home-running325\",fmt(d.jobs.filter(j=>j.running).length)+\"件\");set(\"budget-home-ongoing325\",duration(sum(\"ongoingMs\")));set(\"budget-home-interrupted325\",fmt(sum(\"interrupted\"))+\"回\");\n  for(const [key,name] of [[\"nicoruns\",\"niconico\"],[\"kickruns\",\"kick\"],[\"bridgeruns\",\"bridge\"]]){const j=d.jobs.find(r=>r.name===name);if(j)set(\"budget-home-\"+key+\"325\",fmt(j.started)+\"回 ／ 完了 \"+fmt(j.completed)+\"回 ／ \"+duration(j.workMs)+(j.running?\" ／ 実行中\":\"\"));}\n  state.textContent=\"計測開始 \"+date(d.observedSince)+\" ／ 確認 \"+date(d.checkedAt)+\" ／ 次の集計区切り \"+date(d.resetAt)+\" ／ \"+(d.persistence===\"saved\"?\"自宅台帳に保存済み\":d.persistence===\"memory-only\"?\"自宅台帳保存失敗・現在の実測（再起動すると未保存分は失われます）\":\"取得処理の開始待ち\")+\"。実行中の時間は完了処理の実測に未加算です。\";\n }\n function compressionMeter(d){\n  const state=document.getElementById(\"budget-compress-state325\"),size=n=>good(n)?(n/1048576).toLocaleString(\"ja-JP\",{maximumFractionDigits:2})+\" MiB\":\"未取得\";\n  if(!d){state.textContent=\"自宅の圧縮状況は未取得です。前回表示がある場合は保持しています。\";return;}\n  set(\"budget-compress-saved325\",good(d.bytesSaved)?size(d.bytesSaved):\"実測削減未確認\");set(\"budget-compress-files325\",good(d.filesCompressed)?fmt(d.filesCompressed)+\"件\":\"実測未確認\");set(\"budget-compress-db325\",size(d.dbBytes));set(\"budget-compress-wal325\",size(d.walBytes));\n  const labels={\"disabled\":\"圧縮停止\",\"unsupported-platform\":\"非対応OS\",\"unsupported\":\"非対応\",\"waiting-load\":\"軽負荷待ち\",\"scanning\":\"確認中\",\"scan-complete\":\"確認済み\",\"compressed\":\"圧縮済み\",\"directory-marked\":\"新規ファイル用圧縮設定済み\",\"already\":\"圧縮済み\",\"skipped\":\"対象外／見送り\",\"changed\":\"更新中のため見送り\",\"locked\":\"使用中のため見送り\",\"timeout\":\"時間切れ\",\"unverified\":\"実測未確認\"};\n  state.textContent=(labels[d.status]||\"確認中\")+\" ／ 専用ギフト履歴JSON・起動後確認分\"+(good(d.filesChecked)?\" ／ 確認 \"+fmt(d.filesChecked)+\"件\":\"\")+\" ／ 確認時刻 \"+date(d.checkedAt)+(good(d.walLimitBytes)?\" ／ WAL再利用時上限目安 \"+size(d.walLimitBytes):\"\");\n }\n function homeMeter(d){\n  homeAcquisition(d?.rankingAcquisition325);compressionMeter(d?.compression325);\n  if(d?.status!==\"ok\"){homeState.textContent=\"自宅の共有スナップショットを取得できません\"+(hasHome?\"（前回表示を保持）\":\"\")+\"。接続状態をご確認ください。\";return;}\n  hasHome=true;\n  const platform=(id,v)=>set(id,good(v?.count)?fmt(v.count)+\"番組 ／ \"+(v.stale===true?\"前回取得・\":v.stale===false?\"取得済み・\":\"鮮度未確認・\")+date(v.fetchedAt):\"未取得\");\n  platform(\"budget-home-nico\",d.nico);platform(\"budget-home-kick\",d.kick);\n  const percent=n=>good(n)&&n<=100?fmt(n)+\"%\":\"未取得\";\n  set(\"budget-home-cpu\",percent(d.load?.cpu));set(\"budget-home-memory\",percent(d.load?.memory));set(\"budget-home-load-at\",d.load?date(d.load.at):d.loadStatus===\"stale\"?\"前回観測が古いため未表示\":\"未取得\");\n  homeState.textContent=\"自宅サーバー \"+(d.version||\"バージョン未取得\")+\" ／ 集計 \"+date(d.updatedAt)+\"（日本時間）\";\n }\n function meter(key,used,limit,remaining,format){const bar=document.getElementById(\"budget-\"+key+\"-bar\"),value=document.getElementById(\"budget-\"+key+\"-value\");\n  if(![used,limit,remaining].every(good)||!limit){bar.hidden=true;bar.removeAttribute(\"value\");value.textContent=\"未取得\"+(good(limit)&&limit>0?\" ／ 設定上限 \"+format(limit):\"\");return;}\n  bar.hidden=false;bar.value=Math.max(0,Math.min(100,used/limit*100));bar.setAttribute(\"aria-label\",key+\" 使用率 \"+Math.round(bar.value)+\"%\");value.textContent=format(used)+\" / \"+format(limit)+\"（残り \"+format(remaining)+\"）\";\n }\n function cloudMeter(d,homePrimary){\n  const valid=d?.status===\"ok\"&&[\"cycles\",\"cycleLimit\",\"remainingCycles\",\"workMs\",\"workLimitMs\",\"idleLimitMs\",\"remainingWorkMs\",\"remainingIdleMs\",\"reserveMs\",\"checkedAt\",\"resetAt\",\"activeIntervalMs\",\"idleIntervalMs\"].every(k=>good(d[k]))&&d.cycleLimit>0&&d.workLimitMs>0&&d.idleLimitMs>0;\n  meter(\"cycle\",valid?d.cycles:null,d?.cycleLimit,valid?d.remainingCycles:null,n=>fmt(n)+\"回\");meter(\"work\",valid?d.workMs:null,d?.workLimitMs,valid?d.remainingWorkMs:null,sec);meter(\"idle\",valid?d.workMs:null,d?.idleLimitMs,valid?d.remainingIdleMs:null,sec);\n  if(!valid){hasCloud=false;state.textContent=(homePrimary?\"自宅優先運用中・旧Cloudflare待機取得は現在の主運用ではありません。\":\"\")+\"旧Cloudflare取得枠：\"+(d?.reason===\"not-recorded\"?\"当日の実測記録なし\":d?.reason===\"invalid-record\"?\"記録の形式が不正\":\"現在取得できません\")+\"。未取得は0回・0秒を意味しません。自宅サーバーの稼働やCloudflare公式使用量とは別です。\";return;}\n  hasCloud=true;state.textContent=(homePrimary?\"自宅優先運用中／旧Cloudflare取得枠：\":\"旧Cloudflare取得枠：\")+(!d.allowed?\"取得休止中（全体上限）\":d.idle&&!d.idleAllowed?\"閲覧前取得休止中\":d.running?\"取得中（予約分込み）\":\"取得可能（設定値）\")+\" ／ 取得1回の事前予約 \"+sec(d.reserveMs)+\" ／ 閲覧中 \"+sec(d.activeIntervalMs)+\"・閲覧前 \"+sec(d.idleIntervalMs)+\"間隔 ／ リセット \"+date(d.resetAt)+\" ／ 確認 \"+date(d.checkedAt);\n }\n async function load(){\n  if(busy||Date.now()-last<5000)return;busy=true;last=Date.now();button.disabled=true;\n  let timer;try{const controller=new AbortController();timer=setTimeout(()=>controller.abort(),12000);const res=await fetch(\"/admin/budget\",{cache:\"no-store\",signal:controller.signal});if(res.status===401)throw Error(\"auth\");if(!res.ok)throw Error(\"http\");const d=await res.json();if(d.status!==\"ok\")throw Error(\"invalid\");homeMeter(d.home);cloudMeter(d.cloudflare||d,d.homePrimary===true);\n  }catch(e){const msg=e.message===\"auth\"?\"管理者ログインの有効期限をご確認ください。\":\"接続状況をご確認ください。\";state.textContent=\"旧Cloudflare取得枠の使用状況を取得できません\"+(hasCloud?\"（前回表示を保持）\":\"\")+\"。\"+msg;homeState.textContent=\"自宅サーバーの取得状況を確認できません\"+(hasHome?\"（前回表示を保持）\":\"\")+\"。\"+msg;homeAcquisition(null);compressionMeter(null);}finally{clearTimeout(timer);busy=false;button.disabled=false;}\n }\n button.addEventListener(\"click\",load);void load();setInterval(()=>{if(!document.hidden)void load();},60000);\n}\ndocument.addEventListener(\"DOMContentLoaded\",initRankingBudget);\n</script></body></html>";

const ADMIN_CSP="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
function adminLoginPage(message="",disabled=false,status=200){
 const body='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>管理者ログイン</title><style>*{box-sizing:border-box}body{background:#f1f5fa;color:#182236;font:15px/1.6 system-ui,Meiryo,sans-serif;margin:0}main{width:min(460px,calc(100% - 32px));margin:64px auto;padding:26px;background:white;border:1px solid #dce4ee;border-radius:14px}h1{font-size:24px;margin:0 0 14px}label{display:block;margin:12px 0 5px;font-weight:bold}input,button{font:inherit;width:100%;padding:12px;border:1px solid #b7c5d6;border-radius:8px}button{background:#1859b8;color:white;border:0;margin-top:18px;font-weight:bold;cursor:pointer}button:disabled{opacity:.5;cursor:default}.note{color:#53657a;font-size:13px}.error{color:#a02727}a{color:#1859b8}</style></head><body><main><p class="note">管理者専用 / 更新番号 '+SITE_REVISION+'</p><h1>管理者ログイン</h1><p class="note">ランキング運営・Kick API接続・配信取材室を管理するための共通認証です。</p><p class="error" role="status">'+message+'</p><form method="post" action="/admin/login"><label for="username">ユーザー名</label><input id="username" name="username" value="admin" autocomplete="username" required><label for="password">管理者パスワード</label><input type="password" id="password" name="password" autocomplete="current-password" required minlength="12" maxlength="256"><button type="submit"'+(disabled?' disabled':'')+'>ログイン</button></form><p class="note">Cloudflareに登録した KICK_ADMIN_PASSWORD を入力してください。</p><a href="/">ホームページに戻る</a></main></body></html>';
 return adminResponse(body,status,{"content-type":"text/html; charset=utf-8","content-security-policy":ADMIN_CSP});
}
function adminSameOriginPost(origin,site,mode,dest,expected){
 if(origin===expected)return true;
 // Legacy r66 used no-referrer on the form: browsers can serialize Origin as null.
 // Only accept legacy form navigations positively identified by Fetch Metadata as same-origin.
 return (origin===null||origin==="null")&&site==="same-origin"&&mode==="navigate"&&dest==="document";
}
async function kickAdminRoute(request,env,path,ctx){
 const url=new URL(request.url),isList=path==="/admin/subscriptions",isBudget=path==="/admin/budget",isErrorLog=path==="/admin/error-log",isHomeHealth=path==="/admin/ranking-health",isStatus=isHomeHealth||isErrorLog||path==="/admin/status"||path==="/api/kick-connection"||isList||isBudget;
 if(url.protocol!=="https:")return adminResponse("HTTPS required",403);
 if(!adminSecretReady(env.KICK_ADMIN_PASSWORD))return isStatus?adminResponse("管理者認証未設定",503):adminLoginPage("管理者認証の設定が無効です。Cloudflareのランタイム変数 KICK_ADMIN_PASSWORD に半角12〜256文字（空白なし）のパスワードを設定してください。",true,503);
 if(path==="/admin/login"||path==="/admin/logout"){
  if(request.method!=="POST")return adminResponse("Method not allowed",405,{"allow":"POST"});
  if(!adminSameOriginPost(request.headers.get("origin"),request.headers.get("sec-fetch-site"),request.headers.get("sec-fetch-mode"),request.headers.get("sec-fetch-dest"),url.origin))return adminLoginPage("ログイン画面を開き直してください。安全確認に失敗したため送信を拒否しました。",false,403);
  if(path.endsWith("/logout"))return adminResponse(null,303,{"location":"/admin","set-cookie":ADMIN_COOKIE+"="+ADMIN_COOKIE_FLAGS+"; Max-Age=0"});
  let key,failures=0;
  try{
   const ip=request.headers.get("CF-Connecting-IP");
   if(ip){const hash=await adminSign("login-limit:"+ip,env.KICK_ADMIN_PASSWORD);key=new Request(url.origin+"/__cache/admin-login-r66/"+hash);const hit=await caches.default.match(key);if(hit)failures=Number(await hit.text())||0;}
  }catch{}
  if(failures>=8)return adminLoginPage("試行回数が多すぎます。15分後に再試行してください。",true,429);
  const password=await adminReadForm(request);
  if(!await adminPasswordMatches(password,env.KICK_ADMIN_PASSWORD)){
   if(key)try{await caches.default.put(key,new Response(String(failures+1),{headers:{"cache-control":"public, max-age=900"}}));}catch{}
   return adminLoginPage("ユーザー名またはパスワードが違います。",false,401);
  }
  if(key)try{await caches.default.delete(key);}catch{}
  const expiry=Math.floor(Date.now()/1000)+3600,nonce=adminHex(crypto.getRandomValues(new Uint8Array(16))),message=expiry+"."+nonce;
  const value=message+"."+await adminSign(message,env.KICK_ADMIN_PASSWORD);
  return adminResponse(null,303,{"location":"/admin","set-cookie":ADMIN_COOKIE+"="+value+ADMIN_COOKIE_FLAGS+"; Max-Age=3600"});
 }
 if(path==="/admin/unsubscribe"){
  if(request.method!=="POST")return adminResponse("Method not allowed",405,{"allow":"POST"});
  if(!await kickAdminAuthorized(request,env)||!adminSameOriginPost(request.headers.get("origin"),request.headers.get("sec-fetch-site"),request.headers.get("sec-fetch-mode"),request.headers.get("sec-fetch-dest"),url.origin))return json({status:"error",message:"管理者認証または安全確認に失敗"},403,"no-store");
  try{return await kickRemoveSubscriptions(request,env,url.origin);}catch(e){return json({status:"error",message:"公式APIの解除・照合に失敗しました: "+connectionError(e)+" ／ 一覧を更新して状態をご確認ください。"},502,"no-store");}
 }
 if(path==="/admin/subscribe"){
  if(request.method!=="POST"||!await kickAdminAuthorized(request,env)||!adminSameOriginPost(request.headers.get("origin"),request.headers.get("sec-fetch-site"),request.headers.get("sec-fetch-mode"),request.headers.get("sec-fetch-dest"),url.origin))return adminResponse("管理者認証または安全確認に失敗",403);
  try{const result=await registerKickRankingEvents(request,env,url.origin);return adminResponse('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>購読登録結果</title><h1>購読登録結果</h1><p>'+String(result.message).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))+'</p><p><a href="/admin">登録済み一覧に戻る</a></p></html>',200,{"content-type":"text/html; charset=utf-8","content-security-policy":ADMIN_CSP});}catch(e){return adminResponse("登録確認失敗: "+diagnostic(e),502,{"content-type":"text/plain; charset=utf-8"});}
 }
 if(request.method!=="GET")return adminResponse("Method not allowed",405,{"allow":"GET"});
 if(!await kickAdminAuthorized(request,env))return isStatus?adminResponse("管理者ログインが必要です。",401):adminLoginPage();
 if(isHomeHealth)return adminResponse(rankingHealthPage234(await homeRankingStatus(request,true)),200,{"content-type":"text/html; charset=utf-8","content-security-policy":ADMIN_CSP});
 if(isErrorLog){try{const ns=ctx.exports.RankingLiveHub;return await ns.get(ns.idFromName("shared-rankings-v1")).fetch("https://internal/ranking-error-log");}catch{return json({status:"error",message:"診断記録を取得できません。"},503,"no-store");}}
 if(isBudget)return adminRankingBudgetResponse314(request,env,ctx);
 if(isList)return kickRegisteredChannelsResponse(env);
 if(isStatus)return kickConnectionStatus(request,env);
 let page=KICK_ADMIN_PAGE.replace("</main>",'<section class="kick-api-settings"><h2>KANACHINTV共有コメント</h2><p><a href="/admin/tv-shared-chat">共有コメント管理・通報</a></p></section><section class="kick-api-settings"'+(EDITORIAL_PAUSED803?' hidden':'')+'><h2>配信取材室</h2><p><a href="/admin/live-reporter">映像・音声・コメントからAIニュースとAI新聞を作る</a></p></section><section class="kick-api-settings"><h2>ランキング運営統計</h2><p><a href="/rankings/admin">ランキング管理・アクセス統計を開く</a></p></section></main>').replace("共有端末では利用後にブラウザーを閉じてください。ブラウザーのHTTP認証情報が保持される場合があります。","セッションの有効期限は1時間です。利用後はログアウトしてください。").replace("</main>","<section class=\"kick-api-settings\"><h2>対象配信者の公式イベント購読</h2><p>KickのDeveloper設定でWebhookを有効にしてから登録してください。1配信者ずつ登録します。チャットは通信量・D1無料枠の消費が増えるため必要な配信者だけ選択してください。受信したコメント本文や名前は保存しません。</p><form method=\"post\" action=\"/admin/subscribe\"><label>Kickユーザー名 <input name=\"slug\" required pattern=\"[A-Za-z0-9_-]{1,40}\" maxlength=\"40\" placeholder=\"配信者のユーザー名\"></label> <label><input type=\"checkbox\" name=\"chat\" value=\"yes\"> チャット受信も登録する</label> <button class=\"kick-check\" type=\"submit\">公式購読を登録・確認</button></form><p class=\"hint\">既存購読は再登録しません。登録結果画面からブラウザーの戻るボタンで戻れます。チャットの記録はランキング取得時に10分を過ぎた分を削除します。</p><div class=\"kick-registered\"><div class=\"heading\"><h3>登録済み配信者一覧</h3><button type=\"button\" class=\"kick-check\" id=\"kick-registered-refresh\">一覧更新</button></div><p id=\"kick-registered-status\" role=\"status\" aria-live=\"polite\" class=\"hint\">公式購読一覧を確認中…</p><div class=\"kick-registered-scroll\"><table><thead><tr><th scope=\"col\">配信者</th><th scope=\"col\">チャット</th><th scope=\"col\">KICKs</th><th scope=\"col\">ギフトサブ</th><th scope=\"col\">操作</th></tr></thead><tbody id=\"kick-registered-rows\"></tbody></table></div><p id=\"kick-removal-status\" class=\"hint\" role=\"status\" aria-live=\"polite\"></p><p class=\"hint\">解除はKick公式アプリ共通の購読を解除します。自宅サーバーにも影響し、ランクイン中は自動で再登録される場合があります。過去の受信履歴は削除しません。</p><p class=\"hint\">登録済みは公式APIで購読を確認した状態です。実際の受信成功とは異なります。制限対象は手動購読ID設定で受信対象外の購読です。</p></div></section>"+'<form method="post" action="/admin/logout"><button class="kick-check" type="submit">ログアウト</button></form></main>');
 if(!cloudflareOwnsKickWebhook(env)){
  page=page.replace(/<p>KickのDeveloper設定でWebhookを有効にしてから登録してください。[^]*?<div class="kick-registered">/,'<p><strong>自宅サーバー管理モード（無料枠節約）</strong></p><p>公式購読の登録・解除、Webhook受信、D1集計はCloudflare側で停止しています。自宅サーバーの購読は変更しません。</p><div class="kick-registered">').replace('id="kick-registered-rows"','id="kick-registered-rows" data-readonly="1"').replace('公式購読一覧を確認中…</p><div class="kick-registered-scroll">','一覧更新を押すと共通の公式購読を確認できます。</p><div class="kick-registered-scroll">').replace('解除はKick公式アプリ共通の購読を解除します。自宅サーバーにも影響し、ランクイン中は自動で再登録される場合があります。過去の受信履歴は削除しません。','Cloudflare側では閲覧専用です。共通の公式購読と既存の受信履歴を保持します。').replace('制限対象は手動購読ID設定で受信対象外の購読です。','実際の受信・自動購読の状況は自宅サーバーのhealthで確認してください。');
  page=page.replace(/<details><summary>接続設定方法（管理者用）<\/summary>[^]*?<\/details>/,'<details><summary>接続設定方法（管理者用）</summary><p>既存KickアプリのWebhook URLは自宅サーバーのURLのままにしてください。Cloudflare側の登録・解除や受信は停止しています。</p><p>自宅Webhook URL：<code>https://kane-nao.tail7d733c.ts.net/api/kick-webhook</code></p></details>');
 }
 page=page.replace("</main>",'<section class="kick-api-settings"><h2>かなちん掲示板｜接続診断</h2><p>掲示板が準備中の場合、設定と自宅署名接続を1回確認します。投稿・設定変更はありません。</p><a class="kick-check" href="/admin/board-check">掲示板の接続を診断する</a></section></main>');
 page=page.replace("</main>",'<section class="kick-api-settings"><h2>自宅サーバー取得状況</h2><p>ニコニコのリアルタイム取得件数・Kickのチャット受信件数・最終集計時刻を確認できます。既存の状態確認キャッシュを共有し、自動巡回は追加しません。</p><a href="/admin/ranking-health">取得状況を確認</a></section></main>');
 page=page.replace("</main>",'<section class="kick-api-settings"><h2>ランキング障害記録</h2><p>直近7日・最大200件（同一エラーは5分間隔）。認証情報・コメント本文・IPは記録しません。</p><a href="/admin/error-log" target="_blank" rel="noopener">Cloudflareエラー記録（JSON）を確認</a><p>自宅サーバーの記録は data/ranking-error-log-v1.json、ブラウザの記録はギフト速報の「エラー記録」ボタンから保存できます。</p></section></main>');
 return adminResponse(unifiedAdminPage322(page,rankingAdminHtml,(await rankingAnalyticsEnv(env)).RANKING_ADMIN_ENABLED==="1"),200,{"content-type":"text/html; charset=utf-8","content-security-policy":ADMIN_CSP,"x-robots-tag":"noindex, nofollow"});
}
async function kickConnectionStatus(request,env){
 if(request.method!=="GET")return json({status:"error",message:"GETのみ対応"},405,"no-store");
 const origin=new URL(request.url).origin;
 const key=new Request(origin+"/__cache/kick-connection-r115");
 const flags=[cloudflareOwnsKickWebhook(env),!!env.KICK_CLIENT_ID,!!env.KICK_CLIENT_SECRET,!!env.KICK_GIFT_DB,!!env.KICK_GIFT_SUBSCRIPTION_IDS].join(",");
 try{const hit=await caches.default.match(key);if(hit){const saved=await hit.json();if(saved.flags===flags)return json(saved.result,200,"no-store");}}catch{}
 // Per-edge short cache reduces repeated public probe requests. Never expose secrets or upstream payloads.
 const result=await kickConnectionProbe(env,kickToken,async(url,token)=>JSON.parse(await fetchBounded(url,{headers:{authorization:"Bearer "+token,accept:"application/json"}},1024*1024)),Date.now);
 try{await caches.default.put(key,json({flags,result},200,"public, max-age=60"));}catch{}
 return json(result,200,"no-store");
}
function isRankingPagePath(path){
 return ["/rankings","/rankings/","/rankings/index.html","/rankings.html","/embed/rankings","/embed/rankings/","/live-ranking","/live-ranking/","/api/ranking-page"].includes(path);
}
const sharedDashboardShell127="<!doctype html><html lang=\"ja\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>LIVE配信ランキング | かなちんの作成アプリ集</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#f4f7fb;color:#182338;font-family:system-ui,sans-serif}#screen{position:fixed;inset:0}iframe{position:absolute;inset:0;border:0;width:100%;height:100%;background:#f4f7fb}iframe[hidden],#status[hidden]{display:none}#status{position:relative;z-index:2;padding:16px;background:#fff;border-bottom:1px solid #ccd5e2;line-height:1.7}#status a{color:#245fa9}#status p{margin:0 0 6px}#status.standby{position:fixed;right:12px;bottom:12px;border:1px solid #ccd5e2;border-radius:8px;max-width:calc(100% - 56px);font-size:12px;box-shadow:0 2px 10px #0002}</style></head><body><main id=\"screen\"></main><div id=\"status\" role=\"status\"><p id=\"message\">自宅サーバーのランキング画面に接続中…</p><a href=\"https://kane-nao.tail7d733c.ts.net/dashboard\" target=\"_blank\" rel=\"noopener noreferrer\">自宅版を直接開く</a> ／ <a href=\"/api/ranking-page?view=standby\">予備版を開く</a></div><noscript><a href=\"/api/ranking-page?view=standby\">ランキングを開く</a></noscript><script>\n(()=>{const HOME=\"https://kane-nao.tail7d733c.ts.net\",screen=document.getElementById(\"screen\"),status=document.getElementById(\"status\"),message=document.getElementById(\"message\");let home=null,backup=null,ready=false,lastSeen=0,deadline=0,nextProbe=0,busy=false;\nconst mobileLight=window.matchMedia?.('(max-width: 767px), (pointer: coarse) and (max-width: 1024px)')?.matches===true;const ownOrigin=window.location.origin,validView=v=>['all','nico','kick','events'].includes(v);let selectedView=null;try{const v=localStorage.getItem('kanachin-ranking-view');if(validView(v))selectedView=v;}catch{}\nfunction sendView(frame,origin){if(frame&&validView(selectedView))frame.contentWindow?.postMessage({type:'kanachin-rank-view-set',view:selectedView},origin);}\nfunction ensureBackup(){if(!backup){backup=document.createElement(\"iframe\");backup.title=\"予備ランキング\";backup.src=\"/api/ranking-page?view=standby\"+(selectedView?\"&rankView=\"+selectedView:\"\");screen.append(backup);}backup.hidden=false;}\nfunction standby(reason){ready=false;if(home){home.remove();home=null;}ensureBackup();status.hidden=false;status.className=\"standby\";message.textContent=reason+\" ／ 自動復旧確認中\";nextProbe=Date.now()+60000;}\nfunction openHome(){if(home)return;home=document.createElement(\"iframe\");home.title=\"自宅サーバー共通ランキング\";home.setAttribute(\"sandbox\",\"allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation\");home.referrerPolicy=\"no-referrer\";home.src=HOME+\"/dashboard?embed=1\"+(selectedView?\"&rankView=\"+selectedView:\"\");home.style.visibility=\"hidden\";screen.append(home);deadline=Date.now()+18000;lastSeen=0;}\nwindow.addEventListener(\"message\",e=>{\n const fromHome=!!home&&e.origin===HOME&&e.source===home.contentWindow,fromBackup=!!backup&&e.origin===ownOrigin&&e.source===backup.contentWindow;\n if(!fromHome&&!fromBackup)return;\n if(e.data?.type==='kanachin-rank-view-request'){sendView(fromHome?home:backup,e.origin);return;}\n if(e.data?.type==='kanachin-rank-view-changed'){if(!validView(e.data.view)||(fromHome&&!ready)||(fromBackup&&ready))return;selectedView=e.data.view;try{localStorage.setItem('kanachin-ranking-view',selectedView);}catch{}sendView(fromHome?backup:home,fromHome?ownOrigin:HOME);return;}\n if(!fromHome||e.data?.type!==\"kanachin-ranking-ready\")return;if(e.data.kickExtras!==true)return;lastSeen=Date.now();if(!ready){sendView(home,HOME);ready=true;home.style.visibility=\"visible\";if(backup){backup.remove();backup=null;}status.hidden=true;status.className=\"\";}});\nasync function check(){if(document.hidden||busy)return;const now=Date.now();if(home&&((!ready&&now>=deadline)||(ready&&now-lastSeen>35000))){standby(\"自宅画面との接続待ち\");return;}if(home||now<nextProbe)return;busy=true;try{const r=await fetch(\"/api/home-ranking-status\",{cache:\"no-store\",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();const d=await r.json();if(d.status===\"online\"&&(!mobileLight||d.rankingReady===true)){if(mobileLight&&backup){backup.remove();backup=null;message.textContent='自宅サーバーへ再接続中…';}openHome();}else nextProbe=Date.now()+30000;}catch{nextProbe=Date.now()+30000;}finally{busy=false;}}\nif(!mobileLight){ensureBackup();status.className=\"standby\";message.textContent=\"ランキングを先に表示・自宅版を確認中\";}else message.textContent='スマホ軽量モード・自宅版へ接続中…';openHome();setInterval(check,2000);document.addEventListener(\"visibilitychange\",()=>{if(!document.hidden){if(home&&ready)lastSeen=Date.now();void check();}});\n})();\n</script></body></html>";
// Single source of truth for all public site revision labels. Update this once per release.
const SITE_REVISION="2026.12.03-r177";
function withSiteRevision(html){return html.replaceAll("__SITE_REVISION__",SITE_REVISION);}
function withRankingFailover907(html){return html.includes('/assets/ranking-failover-907.js')?html:html.replace(/<\/head>/i,'<script src="/assets/ranking-failover-907.js"></script></head>');}
function homePageResponse(request){
 if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{allow:"GET, HEAD","cache-control":"no-store"}});
 return new Response(request.method==="HEAD"?null:(homePageHtml.includes('data-static-portal-907="true"')?homePageHtml:legacyNotice622(withSiteRevision(homePageHtml),{mode:"top",url:new URL(request.url)})),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store, max-age=0","x-content-type-options":"nosniff","x-site-revision":SITE_REVISION}});
}
async function rankingAnalyticsEnv(env){
 if(!adminSecretReady(env.KICK_ADMIN_PASSWORD)||!env.KICK_GIFT_DB||env.RANKING_ADMIN_ENABLED==="0")return {...env,RANKING_ADMIN_ENABLED:"0",RANKING_AUDIENCE_ENABLED:"0"};
 try{return {...env,RANKING_ADMIN_ENABLED:"1",RANKING_AUDIENCE_ENABLED:env.RANKING_AUDIENCE_ENABLED==="0"?"0":"1",RANKING_ADMIN_TOKEN:await adminSign("ranking-audience-secret-v1",env.KICK_ADMIN_PASSWORD)};}catch{return {...env,RANKING_ADMIN_ENABLED:"0",RANKING_AUDIENCE_ENABLED:"0"};}
}
function rankingPageResponse(request,transform=html=>html){
 const headers={"content-type":"text/html; charset=utf-8","cache-control":"no-store, max-age=0","x-content-type-options":"nosniff","x-ranking-page-revision":SITE_REVISION,"x-site-revision":SITE_REVISION};
 if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{allow:"GET, HEAD","cache-control":"no-store"}});
 const u=new URL(request.url),shared=u.pathname==="/api/ranking-page"&&u.searchParams.get("view")!=="standby";
 if(shared)headers["content-security-policy"]="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-src 'self' https://kane-nao.tail7d733c.ts.net; base-uri 'none'; form-action 'none'";
 return new Response(request.method==="HEAD"?null:legacyNotice622(transform(withSiteRevision(shared?sharedDashboardShell127:rankingPageHtml)),{mode:"old",url:u,shared}),{status:200,headers});
}
function adminRouteTarget(path,method){
 if(path==="/admin/kick-api"||path==="/admin/kick-api/")return {redirect:method==="GET"||method==="HEAD"?"/admin":null,legacy:true};
 if(path.startsWith("/admin/kick-api/"))return {legacy:true};
 if(path==="/admin/")return method==="GET"||method==="HEAD"?{redirect:"/admin"}:{path:"/admin"};
 if(["/admin","/admin/status","/admin/login","/admin/logout","/admin/subscribe","/admin/unsubscribe","/admin/subscriptions","/admin/budget","/admin/error-log","/admin/ranking-health","/api/kick-connection"].includes(path))return {path};
 return null;
}

const HOME_RANKING_ORIGIN="https://kane-nao.tail7d733c.ts.net";
function homeRankingPayload(d){
 return d?.server==="LIVE Ranking Server"&&typeof d.mode==="string"&&/^(?:hybrid-v\d+\.\d+\.\d+|live-bridge)$/.test(d.mode)&&["OK","partial","pending"].includes(d.status)?"online":"offline";
}
function homeRankingReady(d,now=Date.now()){
 if(homeRankingPayload(d)!=="online"||!["OK","partial"].includes(d.status)||d.niconicoSource!=="ニコニコ生放送・公式直接取得")return false;
 const fresh=(v,max)=>{const age=now-Date.parse(v);return Number.isFinite(age)&&age>=-30000&&age<=max;};
 return fresh(d.updatedAt,45000)&&["niconico","kick"].every((kind)=>d[kind+"Stale"]===false&&Number.isSafeInteger(d[kind])&&d[kind]>0&&d[kind]<=(kind==="niconico"?100:50)&&fresh(d[kind+"FetchedAt"],240000));
}
function rankingHealthSummary234(d,now=Date.now()){
 if(homeRankingPayload(d)!=="online")return null;
 const count=v=>Number.isSafeInteger(v)&&v>=0&&v<=10000?v:null;
 const age=v=>{const t=Date.parse(v);return Number.isFinite(t)&&t<=now?Math.floor((now-t)/1000):null;};
 const coverage=(value,keys)=>{const total=count(value?.total);return {total,...Object.fromEntries(keys.map(k=>{const n=count(value?.[k]);return [k,total!==null&&n!==null&&n<=total?n:null];}))};};
 return {version:d.mode,snapshotAge:age(d.updatedAt),nicoAge:age(d.niconicoFetchedAt),kickAge:age(d.kickFetchedAt),nicoStale:typeof d.niconicoStale==="boolean"?d.niconicoStale:null,kickStale:typeof d.kickStale==="boolean"?d.kickStale:null,nico:coverage(d.nicoRealtimeCoverage,["visitors","comments","gift","advertising","allFresh"]),kick:coverage(d.kickChatCoverage,["subscribed","received","observed10m","publicHistory10m"])};
}
function rankingHealthPage234(data){
 const d=data.diagnostics||{},num=v=>Number.isSafeInteger(v)&&v>=0?String(v):"未取得",age=v=>Number.isSafeInteger(v)&&v>=0?num(v)+" 秒前":"未取得",state=v=>v===true?"更新待ち":v===false?"正常":"未取得";
 const group=(c,rows)=>rows.map(([label,key])=>"<tr><th>"+label+"</th><td>"+num(c?.[key])+" / "+num(c?.total)+"</td></tr>").join("");
 const version=/^(?:hybrid-v\d+\.\d+\.\d+|live-bridge)$/.test(d.version||"")?d.version:"未取得";
 const checked=Number.isFinite(data.checkedAt)?new Date(data.checkedAt).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"}):"未取得";
 return '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>自宅サーバー取得状況</title><main><h1>自宅サーバー取得状況</h1><p>接続：'+(data.status==="online"?"オンライン":"接続未確認")+' ／ 強化ランキング：'+(data.rankingReady?"利用可能":"準備中・取得異常")+'</p><p>バージョン：'+version+' ／ 確認時刻：'+checked+'（JST）</p><p>集計：'+age(d.snapshotAge)+' ／ ニコニコ：'+age(d.nicoAge)+'（'+state(d.nicoStale)+'） ／ Kick：'+age(d.kickAge)+'（'+state(d.kickStale)+'）</p><h2>ニコニコ生放送｜取得番組数</h2><table>'+group(d.nico,[["来場者","visitors"],["コメント","comments"],["ギフト","gift"],["広告","advertising"],["全項目が新鮮またはOFF","allFresh"]])+'</table><h2>Kick｜取得番組数</h2><table>'+group(d.kick,[["公式チャット購読確認","subscribed"],["チャット受信","received"],["10分間受信観測","observed10m"],["公開履歴10分","publicHistory10m"]])+'</table><p>未取得は0件と区別しています。受信観測は全件取得の保証ではありません。集計時点の経過秒数を表示します。CPU・メモリ使用量は現行APIから取得できません。</p><p><a href="/admin/ranking-health">再確認（20秒共有キャッシュ）</a> ／ <a href="/admin">管理画面へ戻る</a></p></main></html>';
}
const homeHealthGate780=makeSnapshotGate780({leaseMs:14000,waitSteps:[100,200,400,800,1200,1800,2500,2500]});
async function homeRankingStatus(request,details=false){
 const key=new Request(new URL("/__cache/home-ranking-health-r241",request.url));
 const present=r=>details?r:{status:r.status,rankingReady:r.rankingReady,checkedAt:r.checkedAt,publicHealth680:r.publicHealth680||null};
 try{const hit=await caches.default.match(key);if(hit){const saved=await hit.json();if(["online","offline"].includes(saved.status)&&typeof saved.rankingReady==="boolean"&&Number.isFinite(saved.checkedAt)&&Date.now()-saved.checkedAt>=0&&Date.now()-saved.checkedAt<20000)return present(saved);}}catch{}
 const result=await homeHealthGate780({usable:s=>["online","offline"].includes(s?.status)&&typeof s.rankingReady==="boolean"&&Number.isFinite(s.checkedAt)&&Date.now()-s.checkedAt>=0&&Date.now()-s.checkedAt<20000, fallback:()=>({status:"offline",rankingReady:false,checkedAt:Date.now(),diagnostics:null,publicHealth680:null}),refresh:async()=>{
 let status="offline",rankingReady=false,diagnostics=null,publicHealth680=null;
 // Older home servers include full event standings in /health. Keep a hard bound,
 // but allow the legacy payload until the lightweight home endpoint is deployed.
 const healthMax=2*1024*1024;
 try{
  const response=await fetch(HOME_RANKING_ORIGIN+"/health?summary=1",{method:"GET",headers:{accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(8000)});
  if(response.ok&&response.body&&/application\/json/i.test(response.headers.get("content-type")||"")&&Number(response.headers.get("content-length")||0)<=healthMax){
   const reader=response.body.getReader(),decoder=new TextDecoder();let total=0,raw="";
   try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>healthMax){await reader.cancel();throw Error("health size");}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();const health=JSON.parse(raw);status=homeRankingPayload(health);rankingReady=homeRankingReady(health);diagnostics=rankingHealthSummary234(health);publicHealth680=publicHomeHealth680(health);}finally{reader.releaseLock();}
  }else await response.body?.cancel();
 }catch{}
 const result={status,rankingReady,checkedAt:Date.now(),diagnostics,publicHealth680};
 try{await caches.default.put(key,json(result,200,"public, max-age=20"));}catch{}
 return result;}});
 return present(result);
}

function directHomeWebhook(d,now=Date.now()){
 const age=now-Date.parse(d?.updatedAt);
 return d?.server==="LIVE Ranking Server"&&/^hybrid-v\d+\.\d+\.\d+$/.test(d.mode||"")&&Number.isFinite(age)&&age>=-30000&&age<=45000&&d.kickHomeWebhook?.enabled===true&&d.kickHomeWebhook?.configured===true;
}

function enhancedHomeFrames(d,now=Date.now(),allowPartial691=false){
 if(d?.server!=="LIVE Ranking Server"||!/^hybrid-v\d+\.\d+\.\d+$/.test(d.mode||"")||!["OK","partial"].includes(d.status))return null;
 const age=now-Date.parse(d.updatedAt);if(!Number.isFinite(age)||age< -30000||age>45000)return null;
 const frames={};const counts={nico:100,kick:50};
 const num=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 const text=(v,n=250)=>typeof v==="string"?v.slice(0,n):"";
 for(const [type,kind] of [["nico","niconico"],["kick","kick"]]){
  if(type==="nico"&&d.niconicoSource!=="ニコニコ生放送・公式直接取得")continue;
  const at=Date.parse(d[kind+"FetchedAt"]);if(!Number.isFinite(at)||at>now+30000||!Array.isArray(d[kind]))continue;
  const used=Array.isArray(d[kind+"ScoreMetrics"])?d[kind+"ScoreMetrics"].filter(k=>["momentum","active10m","visitors","comments","advertising","gift","viewers","activeUsers","receivedComments"].includes(k)):[];const total=type==="nico"?(String(d.scoreMethod||"").startsWith("Nico adaptive")?5:6):Math.max(1,...d[kind].map(r=>Number.isSafeInteger(r?.scoreTotal)&&r.scoreTotal<=12?r.scoreTotal:3));
  const seen=new Set();const entries=[];
  for(const r of d[kind].slice(0,counts[type])){
   if(!r||typeof r.id!=="string"||!(type==="nico"?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(r.id)||seen.has(r.id))continue;seen.add(r.id);
   const row={id:r.id,name:text(r.name,100),title:text(r.title),startedAt:text(r.startedAt,50),duration:text(r.duration,40),home:true,rank:entries.length+1,overallUsed:new Set(used).size,overallTotal:total,scoreModel:text(r.scoreModel,50),overallScore:typeof r.momentumScore==="number"&&Number.isFinite(r.momentumScore)&&r.momentumScore>=0?r.momentumScore:null,thumbnail:text(r.thumbnail,2048),thumbnailCandidates:[...(Array.isArray(r.thumbnailCandidates)?r.thumbnailCandidates:[]),...(Array.isArray(r.programThumbnails)?r.programThumbnails:[])].filter(x=>typeof x==="string"&&x.length<=2048).slice(0,8),profileUrl:text(r.profileUrl,300),providerKind:text(r.providerKind,20),channelId:typeof r.channelId==="number"&&Number.isSafeInteger(r.channelId)&&r.channelId>0?String(r.channelId):text(r.channelId,20),userId:typeof r.userId==="number"&&Number.isSafeInteger(r.userId)&&r.userId>0?String(r.userId):text(r.userId,20),previousRank:Number.isInteger(r.previousRank)&&r.previousRank>=1&&r.previousRank<=counts[type]?r.previousRank:null};
   if(type==='nico'){
    if(['user','official','channel','unknown'].includes(r.programKind))row.programKind=r.programKind;
    // Official per-program gift-event observations: no titles, guesses or unrelated cumulative scores.
    if(!r.stale&&!r.held&&r.live!==false&&row.providerKind==='user'&&!row.channelId&&/^[1-9]\d{0,14}$/.test(row.userId||'')){
     const observed=(Array.isArray(r.officialCampaigns142)?r.officialCampaigns142:[]).slice(0,40).filter(e=>e?.metric==='gift'&&e.scoreScope==='event'&&/^20\d{2}(?:0[1-9]|1[0-2])-giftevent-[a-z0-9_-]{1,100}$/i.test(e.key||'')&&e.final!==true&&e.stale!==true&&!['ended','upcoming','entry'].includes(e.period)&&Number.isSafeInteger(e.rank)&&e.rank>0&&Number.isSafeInteger(e.points)&&e.points>=0).map(e=>({key:e.key,at:typeof e.checkedAt==='number'?e.checkedAt:Date.parse(e.checkedAt)})).filter(e=>Number.isFinite(e.at)&&e.at<=now&&now-e.at<=180000);
     if(observed.length)row.giftEventMembership362=observed;
    }
   }
   row.creatorRecordEligible292=!r.stale&&!r.held&&r.live!==false;
   if(r.editorialThumb551&&row.creatorRecordEligible292&&d[kind+'Stale']===false){const thumb=safeEditorialThumb551(r.editorialThumb551,Date.parse(row.startedAt),now);if(thumb)row.editorialThumb551=thumb;}
   if(type==='kick'&&r.editorialWebhook552&&row.creatorRecordEligible292&&d.kickStale===false){const sample=validateEditorialComment551(r.editorialWebhook552,now);if(sample?.source==='official-kick-webhook-expression-v1'&&sample.id===row.id&&sample.start===Date.parse(row.startedAt)&&sample.to<=at)row.editorialWebhook552=sample;}
   if(type==='kick'&&!r.stale&&!r.held&&r.live!==false&&d.kickStale===false&&now-at<=180000){
    const matches=[...(Array.isArray(r.kickEventMatches155)?r.kickEventMatches155:[]),...(Array.isArray(r.kickLiveEvents)?r.kickLiveEvents:[])].slice(0,10);
    const event=matches.find(e=>typeof e?.title==='string'&&/^https:\/\/kick\.com\/events\/[a-z0-9_-]{1,180}$/i.test(e.url||'')&&Number.isFinite(e.expiresAt)&&e.expiresAt>now&&e.expiresAt<=now+180000);
    if(event){
     row.kickEvent192={title:text(event.title,120),expiresAt:Math.min(at+180000,event.expiresAt)};
     const id=String(r.kickBroadcasterId||r.kickOfficialId||'');const photo=kickAvatar285(r.profilePicture,id);if(photo)row.kickEvent192.photo=photo;
    }
   }
   if(type==='kick'){
    const id=String(r.kickBroadcasterId||r.kickOfficialId||'');const photo=kickAvatar285(r.profilePicture,id);if(photo)row.profilePicture=photo;
   }
   const profile=type==='nico'?r.nicoProfile157:null;
   const followerCount=profile?.followers;
   if(type==='nico'&&Number.isSafeInteger(followerCount)&&followerCount>=0&&Number.isSafeInteger(profile?.checkedAt)&&profile.checkedAt<=now&&now-profile.checkedAt<=86400000&&
      profile.id===row.userId&&!!row.userId&&!row.channelId){row.followers=followerCount;row.followersAt=profile.checkedAt;}
   const validLedgerTime=t=>Number.isSafeInteger(t)&&t>0&&t<=now+60000;
   if(type==="nico"){
    const p=r.nicoProfile157,at=p?.achievementAt159??p?.checkedAt;
    const uid=nicoPublicIdentity265(row),publicProfile=nicoPublicProof265(p,uid,now);if(publicProfile){row.userId=uid;row.publicProfile=publicProfile;}
    if(p&&p.id===row.userId&&/^[1-9]\d{0,14}$/.test(p.id)&&!row.channelId&&!['official','channel'].includes(row.providerKind)&&validLedgerTime(at)&&now-at<=86400000&&typeof p.achievement==='string'&&p.achievement.trim())row.nicoProfile157={id:p.id,achievement:text(p.achievement,180),achievementAt159:at,legend159:p.legend159===true,achievementStatus:p.achievementStatus==='stale'?'stale':'verified'};
    const g=r.nicoGiftLifetime;if(g?.schema===1&&g.complete===false&&num(g.points)!==null&&num(g.programs)>0&&validLedgerTime(g.since)&&validLedgerTime(g.checkedAt))row.nicoGiftLifetime={schema:1,points:g.points,programs:g.programs,since:g.since,checkedAt:g.checkedAt,complete:false};}
   else{const g=r.kickGiftLifetime;if(g?.schema===1&&g.complete===false){const out={schema:1,complete:false};for(const k of ["kicks","subscriptions"]){const v=g[k];if(v&&["total","today","week","month"].every(x=>num(v[x])!==null&&v[x]<=v.total)&&validLedgerTime(v.since)&&validLedgerTime(v.checkedAt))out[k]={total:v.total,today:v.today,week:v.week,month:v.month,since:v.since,checkedAt:v.checkedAt};}if(out.kicks||out.subscriptions)row.kickGiftLifetime=out;}}
   row.rankChange=row.previousRank===null?null:row.previousRank-row.rank;
   for(const k of ["momentumDelta","visitorDelta","commentDelta","viewerDelta","rankDelta"])row[k]=Number.isSafeInteger(r[k])?r[k]:null;
   for(const k of ["visitorsSource","commentsSource","advertisingSource","giftSource"])row[k]=text(r[k],100);
   row.visitorChange=row.visitorDelta;row.commentChange=row.commentDelta;
   row.scoreProvisional=r.scoreProvisional===true;row.thumbnailFallback=r.thumbnailFallback===true;
   if(Number.isInteger(r.scoreTotal)&&r.scoreTotal>0&&r.scoreTotal<=12)row.overallTotal=r.scoreTotal;
   if(Number.isInteger(r.scoreUsed))row.overallUsed=Math.max(0,Math.min(row.overallTotal,r.scoreUsed));
   row.overallConfidence=Number.isInteger(r.scoreConfidence)?Math.max(0,Math.min(100,r.scoreConfidence)):null;
   for(const key of ["momentum","visitors","comments","advertising","gift","active10m","active60s","activeRecent","activityRecentSeconds","activityRecentEnd","activitySampleEnd","lastActive10m","lastActiveAt","advertisingAt","giftAt","viewers","giftedSubscriptions","kicksGift","giftedSubscriptionsReceived","webhookChatReceived","webhookActiveReceived","webhookActiveSeconds","activeRecentUsers","activeRecentSeconds","activeWindowSeconds"])row[key]=num(r[key]);if(type==="nico"){for(const k of ["visitorsAt","commentsAt"]){const t=typeof r[k]==="number"?r[k]:Date.parse(r[k]||"");if(Number.isSafeInteger(t)&&t>0&&t<=now+30000)row[k]=t;}}
   for(const key of ["chatStage","activeStage","statisticsStage","giftedSubscriptionsStage","kicksGiftStage"])row[key]=text(r[key],160);
   if(type==="nico"&&d.niconicoStale===false){
    const fresh=t=>Number.isFinite(t)&&t<=now+30000&&now-t<=180000;
    if(row.active10m===null&&num(r.activeEstimate)!==null&&fresh(r.activeEstimateAt)){row.activeEstimate=r.activeEstimate;row.activeEstimateAt=r.activeEstimateAt;row.activeEstimateMethod=text(r.activeEstimateMethod,160);row.activeEstimateSeconds=num(r.activeEstimateSeconds);row.activeEstimateConfidence=r.activeEstimateConfidence==="medium"?"medium":"low";}
    // Home updates rename the model. Check the value as the home dashboard does, not the name.
    const cv=r.nicoConcurrentEstimate;if(fresh(cv?.at)&&[cv.low,cv.value,cv.high].every(v=>num(v)!==null)&&cv.low<=cv.value&&cv.value<=cv.high)row.nicoConcurrentEstimate={low:cv.low,value:cv.value,high:cv.high,at:cv.at,model:text(cv.model,100),seconds:num(cv.seconds),samples:num(cv.samples),coverage:num(cv.coverage),initial:cv.initial===true,confidence:["medium","high"].includes(cv.confidence)?cv.confidence:"low",method:text(cv.method,160)};
    const trail=r.nicoAudienceTrail621,cv621=row.nicoConcurrentEstimate,start621=Date.parse(row.startedAt);
    if(d.niconicoSource==='ニコニコ生放送・公式直接取得'&&!r.held&&!r.stale&&!r.rankObservationHeld?.visitors&&cv?.initial===false&&['medium','high'].includes(cv621?.confidence)&&Number.isSafeInteger(start621)&&trail?.start===start621&&trail.model===cv621.model&&/^[a-z0-9-]{1,64}$/.test(trail.model)&&Array.isArray(trail.points)&&trail.points.length>=1&&trail.points.length<=13){
     let last=0,valid=true;for(const p of trail.points){if(!Array.isArray(p)||p.length!==3||!Number.isSafeInteger(p[0])||p[0]<=last||p[0]<start621||p[0]<cv621.at-720000||p[0]>cv621.at||num(p[1])===null||p[1]>1000000000||!['medium','high'].includes(p[2])){valid=false;break;}last=p[0];}
     const end=trail.points.at(-1);if(valid&&end[0]===cv621.at&&end[1]===cv621.value)row.nicoAudienceTrail621={start:start621,model:trail.model,points:trail.points};
    }
    const gy=r.nicoGiftIncomeEstimate;if(gy?.model==="hypothetical-40pct-v1"&&fresh(gy.at)&&num(gy.points)!==null)row.nicoGiftIncomeEstimate={points:gy.points,jpy:Math.round(gy.points*.4),at:gy.at,model:gy.model};
   }
   if(type==="kick"){
    row.kickOriginalName=text(r.kickOriginalName,100);
    row.kickVerified=typeof r.kickVerified==="boolean"&&Number.isFinite(r.kickVerifiedAt)&&r.kickVerifiedAt<=now+60000&&now-r.kickVerifiedAt<=86400000?r.kickVerified:null;row.kickVerifiedAt=row.kickVerified===null?null:r.kickVerifiedAt;const rev=r.kickRevenueEstimate;if(d.kickStale===false&&rev?.windowHours===24){const rate=rev.rate,day=Date.parse(rev.rateDate+'T00:00:00Z'),validFx=typeof rate==='number'&&Number.isFinite(rate)&&rate>=10&&rate<=1000&&/^\d{4}-\d{2}-\d{2}$/.test(rev.rateDate||'')&&Number.isFinite(day)&&day<=now&&now-day<=7*86400000;if(validFx){const subJpy=num(rev.subJpy),kicksJpy=num(rev.kicksJpy),sum=(subJpy??0)+(kicksJpy??0);row.kickRevenueEstimate={windowHours:24,subJpy,kicksJpy,totalJpy:(subJpy!==null||kicksJpy!==null)&&Number.isSafeInteger(sum)?sum:null,partial:rev.partial===true||subJpy===null||kicksJpy===null,rate,rateDate:rev.rateDate};}}const kpp=r.kickKppEstimate;if(kpp&&["estimated","waiting","unconfirmed"].includes(kpp.status)){const amount=num(kpp.jpy),seconds=num(kpp.observedSeconds),checked=kpp.participationCheckedAt,valid=["confirmed","verified-only","legacy-review","identity-review","expired","revoked","reference","unconfirmed"],p=valid.includes(kpp.participation)?kpp.participation:"unconfirmed",confirmed=p==="confirmed"&&Number.isFinite(checked)&&checked<=now&&now-checked<=30*86400000;row.kickKppEstimate={status:confirmed?(kpp.status==="estimated"&&amount!==null&&seconds>0?"estimated":"waiting"):"unconfirmed",jpy:confirmed&&kpp.status==="estimated"&&seconds>0?amount:null,observedSeconds:confirmed?seconds??0:0,participation:p==="confirmed"&&!confirmed?"expired":p,participationCheckedAt:Number.isFinite(checked)&&checked<=now?checked:null};}row.kicksGiftSubscriptionVerified=r.kicksGiftSubscriptionVerified===true;row.kicksGiftRecordCount=num(r.kicksGiftRecordCount);row.giftSubSubscriptionVerified=r.giftSubSubscriptionVerified===true;row.chatSubscriptionVerified=r.chatSubscriptionVerified===true;row.webhookChatStage=text(r.webhookChatStage,160);row.webhookChatSampledAt=text(r.webhookChatSampledAt,50);
    if(d.kickStale===false&&!r.held&&!r.stale&&r.live!==false&&row.chatSubscriptionVerified){const ct=validKickChatPattern567(r.kickChatPattern567,Date.parse(row.startedAt),now);if(ct)row.kickChatPattern567=ct;const coverage588=validKickChatCoverage588(r.kickChatCoverage588,Date.parse(row.startedAt),now);if(coverage588)row.kickChatCoverage588=coverage588;}
    const webhookAge=now-Date.parse(row.webhookChatSampledAt);// The home server already chooses the active measurement. Preserve it.
    const wm=r.kickRealtime217?.metrics?.receivedComments,wa=r.kickRealtime217?.metrics?.activeUsers;
    const obs=Date.parse(row.webhookChatSampledAt),begin=Date.parse(row.startedAt),validWebhook=d.kickStale===false&&!r.stale&&!r.held&&r.live!==false&&row.chatSubscriptionVerified&&webhookAge>=0&&webhookAge<=45000&&Number.isFinite(begin)&&obs>=begin;
    if(validWebhook&&wm?.receivedOnly===true&&wm.source==='公式Webhook受信分'&&wm.status==='fresh'&&wm.at===obs&&wm.seconds===30&&obs-begin>=30000&&num(wm.value)!==null&&wm.value===row.webhookChatReceived)row.webhookChatWindowSeconds=30;
    if(validWebhook&&wa?.receivedOnly===true&&wa.source==='公式Webhook受信分'&&wa.status==='fresh'&&wa.at===obs&&wa.seconds===600&&obs-begin>=600000&&num(wa.value)!==null&&wa.value===row.webhookActiveReceived)row.webhookActiveWindowSeconds=600;
    row.viewerChange=Number.isSafeInteger(r.viewerDelta)?r.viewerDelta:null;
    row.viewerObservationVerified287=false;const broadcaster288=Number(r.kickBroadcasterId??r.kickOfficialId);if(Number.isSafeInteger(broadcaster288)&&broadcaster288>0)row.viewerBroadcasterId288=broadcaster288;if(d.kickSource==='Kick公式API'&&d.kickStale===false&&Array.isArray(r.kickTeams)&&r.kickTeams.length){const ref=legacyTeamReference538(r,at,now);if(ref&&ref.slug===row.id&&ref.accountId===String(row.viewerBroadcasterId288))row.kickTeamReference538=ref;}const viewAt=r.rankViewerObservedAt,viewStart=Date.parse(row.startedAt);
    if(d.kickSource==='Kick公式API'&&d.kickStale===false&&!r.held&&!r.stale&&r.live!==false&&!r.rankObservationHeld?.viewers&&Number.isSafeInteger(viewAt)&&viewAt<=now&&now-viewAt<=90000&&Number.isFinite(viewStart)&&viewAt>=viewStart&&num(r.viewers)!==null){row.viewerObservedAt287=viewAt;row.viewerObservationVerified287=true;}
    row.sampledAt=text(r.chatSampledAt??r.sampledAt,50);row.activeSampledAt=text(r.activeSampledAt,50);
    const sec=r.chatWindowSeconds;const ca=now-Date.parse(row.sampledAt),aa=now-Date.parse(row.activeSampledAt);
    row.chatWindowSeconds=Number.isSafeInteger(sec)&&sec>0&&sec<=600?sec:null;
    row.chatPartial=!(row.chatWindowSeconds&&num(r.receivedComments)!==null);
    row.chatCounts=row.chatPartial?{}:{[sec]:r.receivedComments};
    row.activePartial=!(r.activeWindowSeconds===600&&num(r.activeUsers)!==null);
    row.activeUsers=row.activePartial?null:r.activeUsers;
   }
   // Active10m is already freshness-checked by the home server; do not independently expire it in the adapter.
   // Preserve the server's own ranking/score; supplemental or reference-only metrics are not merged into it.
   row.recentRankHistory=(Array.isArray(r.recentRankHistory)?r.recentRankHistory:[]).slice(-61).filter(p=>Number.isFinite(p?.at)&&p.at>=now-600000&&p.at<=now+30000&&Number.isInteger(p.rank)&&p.rank>=1&&p.rank<=counts[type]).map(p=>({at:p.at,rank:p.rank,break:p.break===true}));
   entries.push(row);
  }
  frames[type]={home:true,status:"ok",stale:d[kind+"Stale"]!==false,source:"自宅サーバー / "+text(d[kind+"Source"],100),metric:"自宅サーバー総合勢い",fetchedAt:new Date(at).toISOString(),snapshotAt:text(d.updatedAt,50),overallUsed:new Set(used).size,overallTotal:total,entries};
  if(type==='nico'){const data=publicIndependentEvents625(d,entries,now);if(data)frames[type].independentEvents625=data;}
  if(type==='nico'&&Array.isArray(d.niconicoDiscovery?.diagnostics)&&d.niconicoDiscovery.diagnostics.some(x=>x?.source==='公式放送中一覧（予備）'&&Number.isSafeInteger(x.count)&&x.count>0))frames[type].nicoRecentFallback221=true;
 }
 return Object.keys(frames).length===2?{status:"ok",frames,checkedAt:now,snapshotAt:text(d.updatedAt,50)}:allowPartial691&&Object.keys(frames).length?{status:"partial",frames,checkedAt:now,snapshotAt:text(d.updatedAt,50)}:null;
}

function nicoPublicSns265(type,raw){
 if(typeof raw!=="string"||raw.length>400)return "";
 try{const u=new URL(raw);if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
 const h=u.hostname.toLowerCase(),p=u.pathname;
 if(type==="twitter"&&["x.com","www.x.com","twitter.com","www.twitter.com"].includes(h)&&/^\/[a-zA-Z0-9_]{1,15}\/?$/.test(p)&&!/^\/(?:home|search|explore|intent|share|settings|messages)\/?$/i.test(p))return "https://x.com"+p.replace(/\/$/,"");
 if(type==="youtube"&&["youtube.com","www.youtube.com","m.youtube.com"].includes(h)&&/^\/(?:channel\/[a-zA-Z0-9_-]+|(?:c|user)\/[a-zA-Z0-9_.-]+|@[a-zA-Z0-9_.-]+)\/?$/.test(p))return "https://www.youtube.com"+p.replace(/\/$/,"");
 if(type==="instagram"&&["instagram.com","www.instagram.com"].includes(h)&&/^\/[a-zA-Z0-9_.]{1,30}\/?$/.test(p)&&!/^\/(?:accounts|explore|reels|direct|p|stories)\/?$/i.test(p))return "https://www.instagram.com"+p.replace(/\/$/,"");
 }catch{}return "";
}
function nicoPublicChannel265(value){
 if(!value||typeof value!=="object"||Array.isArray(value)||value.status==="none")return null;
 let url="";try{const u=new URL(value.url??value.channelUrl??value.pageUrl);if(u.origin==="https://ch.nicovideo.jp"&&!u.username&&!u.password&&!u.port&&/^\/(?:channel\/)?[a-zA-Z0-9_-]{1,100}\/?$/.test(u.pathname)&&!/^\/(?:channel|static|search|ranking|login|my|help|terms)\/?$/i.test(u.pathname))url=u.origin+u.pathname.replace(/\/$/,"");}catch{}
 const id=String(value.id??value.channelId??"");if(!url&&/^(?:ch)?[1-9]\d{0,14}$/.test(id))url="https://ch.nicovideo.jp/ch"+id.replace(/^ch/,"");
 if(!url)return null;const name=typeof(value.name??value.title)==="string"?(value.name??value.title).replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,100):"";
 return {url,...(name?{name}:{})};
}
function nicoPublicIdentity265(row){
 const uid=String(row?.userId??""),p=String(row?.profileUrl??"");
 if(row?.channelId||["channel","official"].includes(String(row?.providerKind??"").toLowerCase())||/^https:\/\/ch\.nicovideo\.jp\//.test(p))return "";
 const url=/^https:\/\/(?:www\.)?nicovideo\.jp\/user\/([1-9]\d{0,14})(?:\/live_programs)?\/?$/.exec(p)?.[1]||"";
 if(uid&&url&&uid!==url)return "";const id=uid||url;return /^[1-9]\d{0,14}$/.test(id)?id:"";
}
function nicoPublicProof265(raw,id,now=Date.now()){
 if(!/^[1-9]\d{0,14}$/.test(id)||String(raw?.id)!==id||raw?.partial168===true||!Number.isSafeInteger(raw?.checkedAt)||raw.checkedAt>now||now-raw.checkedAt>=86400000)return null;
 const socials={};for(const kind of ["twitter","youtube","instagram"]){const url=nicoPublicSns265(kind,raw.socialLinks?.[kind]);if(url)socials[kind]=url;}
 const channel=nicoPublicChannel265(raw.userChannel159);
 return {id,url:"https://www.nicovideo.jp/user/"+id,source:"ニコニコ公式プロフィール",profileCheckedAt:raw.checkedAt,checkedAt:raw.checkedAt,premium:typeof raw.premium==="boolean"?raw.premium:null,socials,channel,...(Number.isSafeInteger(raw.followers)&&raw.followers>=0&&raw.followers<=1e9?{followers:raw.followers}:{})};
}
function parseNicoPublic265(html,id,now=Date.now()){
 if(typeof html!=="string"||html.length>2500000||!/^[1-9]\d{0,14}$/.test(id))return null;
 const tags=[...html.matchAll(/<div\b[^>]*\bid\s*=\s*["']js-initial-userpage-data["'][^>]*>/gi)];
 if(tags.length!==1)return null;const raw=/\bdata-initial-data\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tags[0][0]);if(!raw)return null;
 const decode=s=>s.replace(/&(?:quot|amp|lt|gt|apos|#\d{1,7}|#x[0-9a-f]{1,6});/gi,x=>{const v=x.slice(1,-1).toLowerCase(),fixed={quot:'"',amp:'&',lt:'<',gt:'>',apos:"'"};if(Object.hasOwn(fixed,v))return fixed[v];const n=v.startsWith("0x")?parseInt(v.slice(2),16):v.startsWith("#x")?parseInt(v.slice(2),16):Number(v.slice(1));return Number.isInteger(n)&&n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):x;});
 let data;try{data=JSON.parse(decode(raw[1]??raw[2]));}catch{return null;}
 const details=data?.state?.userDetails?.userDetails,u=details?.user;if(details?.type!=="user"||String(u?.id)!==id)return null;
 const socialLinks={};for(const item of Array.isArray(u.sns)?u.sns:[]){const url=nicoPublicSns265(item?.type,item?.url);if(url&&!socialLinks[item.type])socialLinks[item.type]=url;}
 return nicoPublicProof265({id,checkedAt:now,premium:u.isPremium,socialLinks,userChannel159:u.userChannel,followers:u.followerCount},id,now);
}
async function nicoPublicProfiles265(request){
 if(request.method!=="GET")return json({status:"error"},405);
 const input=new URL(request.url).searchParams.get("ids")||"";
 if(!/^[1-9]\d{0,14}(,[1-9]\d{0,14}){0,5}$/.test(input))return json({status:"error",profiles:[]},400);
 const now=Date.now(),ids=[...new Set(input.split(","))];
 const profiles=await Promise.all(ids.map(async id=>{
  const key=new Request(new URL("/__cache/nico-public-profile-265/"+id,request.url));
  try{const cached=await caches.default.match(key);if(cached){const d=await cached.json();if(d.id===id&&Number.isFinite(d.at)&&d.at<=now&&now-d.at<(d.profile?1800000:120000))return d.profile;}}catch{}
  let profile=null;
  try{const html=await fetchBounded("https://www.nicovideo.jp/user/"+id,{headers:{accept:"text/html","accept-language":"ja"}},2500000);profile=parseNicoPublic265(html,id,Date.now());}catch{}
  try{await caches.default.put(key,json({id,at:Date.now(),profile},200,profile?"public, max-age=1800":"public, max-age=120"));}catch{}
  return profile;
 }));
 return json({status:"ok",profiles:profiles.filter(Boolean)},200,"no-store");
}

function kickAvatar285(raw,id){
 const uid=String(id??'');if(!/^[1-9]\d{0,14}$/.test(uid)||typeof raw!=='string'||raw.length>512)return '';
 try{const u=new URL(raw);if(u.origin!=='https://files.kick.com'||u.username||u.password||u.port||u.search||u.hash)return '';const m=u.pathname.match(/^\/images\/user\/([1-9]\d{0,14})\/profile_image\/(?:conversion\/)?[a-z0-9_-]{1,160}\.(?:webp|png|jpe?g)$/i);return m&&m[1]===uid?u.href:'';}catch{return '';}
}
function homeThumbnailTarget(service,id){
 if(typeof id!=="string"||!(service==="nico"?/^lv\d{5,15}$/.test(id):service==="kick"&&/^[a-z0-9_-]{1,40}$/.test(id)))return null;
 return "/api/thumbnail?platform="+(service==="nico"?"niconico":"kick")+"&id="+encodeURIComponent(id);
}
function homeImageType(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<12)return "";
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return "image/jpeg";
 if([137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b))return "image/png";
 if([82,73,70,70].every((b,i)=>bytes[i]===b)&&[87,69,66,80].every((b,i)=>bytes[i+8]===b))return "image/webp";
 return "";
}
async function readHomeImage(response,max=1048576){
 const type=(response.headers.get("content-type")||"").split(";")[0].trim().toLowerCase(),size=Number(response.headers.get("content-length")||0);
 if(!response.ok||!response.body||!["image/jpeg","image/png","image/webp"].includes(type)||!Number.isFinite(size)||size<0||size>max){try{await response.body?.cancel();}catch{}return null;}
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();return null;}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 return homeImageType(bytes)===type?{bytes,type}:null;
}

const AUTO_GIFT_KINDS=["kicks.gifted","channel.subscription.gifts","chat.message.sent"];
const AUTO_GIFT_SCHEMA="CREATE TABLE IF NOT EXISTS kick_auto_gift_subscriptions (id TEXT PRIMARY KEY,broadcaster_id INTEGER NOT NULL,kind TEXT NOT NULL,created INTEGER NOT NULL,last_seen INTEGER NOT NULL)";
function giftAutoPlan(target,existing,owned,allowed,attempts,now,chatLimit=10){
 const gifts=["kicks.gifted","channel.subscription.gifts"],chat="chat.message.sent",wanted=new Map(target.map((x,i)=>[x.id,i<chatLimit?[...gifts,chat]:gifts])),protectedIds=new Set(allowed),byKey=new Set(existing.map(x=>x.broadcaster_user_id+":"+x.event)),pending=new Set(owned.filter(x=>now-x.created<900000).map(x=>x.broadcaster_id+":"+x.kind));
 const remove=owned.filter(x=>!(wanted.get(x.broadcaster_id)||[]).includes(x.kind)&&now-x.last_seen>=900000&&!protectedIds.has(x.id)&&existing.some(e=>e.id.toUpperCase()===x.id&&Number(e.broadcaster_user_id)===x.broadcaster_id&&e.event===x.kind)).slice(0,12);
 const add=[];let capacity=Math.max(0,180-owned.length),chatCapacity=Math.max(0,chatLimit+10-owned.filter(x=>x.kind===chat).length);
 for(const t of target){if(add.length>=5||capacity<=0)break;const missing=(wanted.get(t.id)||[]).filter(e=>!byKey.has(t.id+":"+e)&&!pending.has(t.id+":"+e)&&now-(attempts[t.id+":"+e]||0)>=900000&&(e!==chat||chatCapacity>0)).slice(0,capacity);if(missing.length){add.push({id:t.id,events:missing});capacity-=missing.length;if(missing.includes(chat))chatCapacity--;}}
 return {add,remove};
}
function autoChatLimit(v){if(v==null||v==="")return 10;return /^\d{1,2}$/.test(String(v))?Math.min(50,Number(v)):10;}
async function autoGiftMatch(env,id,event){
 if(!env.KICK_GIFT_DB)return false;
 try{const row=await env.KICK_GIFT_DB.prepare("SELECT id FROM kick_auto_gift_subscriptions WHERE id=? AND broadcaster_id=? AND kind=?").bind(id.toUpperCase(),event.broadcaster,event.type).first();return !!row;}catch{return false;}
}
async function syncHomeGiftSubscriptions(hub){
 const env=hub.env,store=hub.ctx.storage,now=Date.now();
 if(!cloudflareOwnsKickWebhook(env)||hub.autoGiftRunning||!env.KICK_GIFT_DB||!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET||String(env.KICK_AUTO_RANK_GIFTS||"")==="0")return;
 hub.autoGiftRunning=true;
 try{
  const state=await store.get("homeGiftState")||{},attempts=state.attempts||{};
  if(now-(state.lastAttempt||0)<120000||now<(state.pauseUntil||0))return;
  await store.put("homeGiftState",{...state,lastAttempt:now});
  // Only the server's fixed snapshot, never viewer-supplied channel names.
  const raw=JSON.parse(await fetchBounded(HOME_RANKING_ORIGIN+"/api/rankings/compact",{headers:{accept:"application/json"}},2097152));
  if(directHomeWebhook(raw,now)){await store.put("homeGiftState",{...state,lastAttempt:now,status:"home direct"});hub.autoGiftCache=null;return;}
  const frame=enhancedHomeFrames(raw,now)?.frames?.kick;
  if(!frame?.entries?.length){await store.put("homeGiftState",{...state,lastAttempt:now,status:"home unavailable"});return;}
  const slugs=[...new Set(frame.entries.map(r=>r.id))].slice(0,50);
  const token=await kickToken(env),headers={authorization:"Bearer "+token,accept:"application/json"},base="https://api.kick.com/public/v1/events/subscriptions";
  const read=async u=>JSON.parse(await fetchBounded(u,{headers},2097152));
  const lookup=(await read("https://api.kick.com/public/v1/channels?"+slugs.map(s=>"slug="+encodeURIComponent(s)).join("&"))).data;
  if(!Array.isArray(lookup))throw Error("channel lookup");
  const target=slugs.map(slug=>{const hits=lookup.filter(c=>c.slug?.toLowerCase()===slug),c=hits.length===1?hits[0]:null,id=officialGiftCount(c?.broadcaster_user_id);return id?{slug,id,startedAt:frame.entries.find(r=>r.id===slug)?.startedAt||"",activeGift:officialGiftCount(c.active_gifted_subscribers_count)}:null;}).filter(Boolean);
  if(!target.length)throw Error("channel identity unavailable");
  await env.KICK_GIFT_DB.prepare(AUTO_GIFT_SCHEMA).run();
  const chatLimit=adminSecretReady(env.KICK_ADMIN_PASSWORD)?autoChatLimit(env.KICK_AUTO_RANK_CHAT_LIMIT):0;
  if(chatLimit>0){await env.KICK_GIFT_DB.batch([env.KICK_GIFT_DB.prepare(CHAT_SCHEMA),env.KICK_GIFT_DB.prepare(CHAT_INDEX),env.KICK_GIFT_DB.prepare(CHAT_TIME_INDEX),env.KICK_GIFT_DB.prepare("DELETE FROM kick_chat_receipts WHERE occurred_at < ?").bind(now-600000)]);}
  const existing=giftSubscriptionRows(await read(base));
  let owned=(await env.KICK_GIFT_DB.prepare("SELECT id,broadcaster_id,kind,created,last_seen FROM kick_auto_gift_subscriptions LIMIT 181").all()).results||[];
  // Remove abandoned registry entries only after one day without official confirmation. Never issue a DELETE against an unconfirmed ID.
  const listedIds=new Set(existing.map(x=>x.id.toUpperCase())),abandoned=owned.filter(x=>now-x.created>86400000&&!listedIds.has(x.id));
  if(abandoned.length){await env.KICK_GIFT_DB.batch(abandoned.map(o=>env.KICK_GIFT_DB.prepare("DELETE FROM kick_auto_gift_subscriptions WHERE id=?").bind(o.id)));const gone=new Set(abandoned.map(x=>x.id));owned=owned.filter(x=>!gone.has(x.id));}
  const allowed=giftAllowedIds(env);
  // Preserve manual subscriptions, and do not remove any entries on partial snapshots/identity lookup.
  const targetIds=new Set(target.map(t=>t.id));
  const chatIds=target.slice(0,chatLimit).map(t=>t.id),chatSet=new Set(chatIds),ids=[...targetIds];
  for(const o of owned)if(targetIds.has(o.broadcaster_id)&&(o.kind!=="chat.message.sent"||chatSet.has(o.broadcaster_id)))o.last_seen=now;
  if(ids.length)await env.KICK_GIFT_DB.prepare("UPDATE kick_auto_gift_subscriptions SET last_seen=? WHERE kind<>? AND broadcaster_id IN ("+ids.map(()=>"?").join(",")+")").bind(now,"chat.message.sent",...ids).run();
  if(chatIds.length)await env.KICK_GIFT_DB.prepare("UPDATE kick_auto_gift_subscriptions SET last_seen=? WHERE kind=? AND broadcaster_id IN ("+chatIds.map(()=>"?").join(",")+")").bind(now,"chat.message.sent",...chatIds).run();
  const plan=giftAutoPlan(target,existing,owned,allowed,attempts,now,chatLimit);
  if(target.length!==slugs.length||slugs.length<50)plan.remove=[];
  if(plan.remove.length){
   const deleted=await fetch(base+"?"+plan.remove.map(o=>"id="+encodeURIComponent(o.id)).join("&"),{method:"DELETE",headers,redirect:"manual",signal:AbortSignal.timeout(8000)});if(deleted.status!==204){await deleted.body?.cancel();throw Error("HTTP "+deleted.status);}
   await env.KICK_GIFT_DB.batch(plan.remove.map(o=>env.KICK_GIFT_DB.prepare("DELETE FROM kick_auto_gift_subscriptions WHERE id=?").bind(o.id)));
  }
  const confirmed=existing.slice(),ownedIds=new Set(owned.map(x=>x.id));let created=0;
  for(const job of plan.add){
   for(const kind of job.events)attempts[job.id+":"+kind]=now;await store.put("homeGiftState",{...state,lastAttempt:now,attempts});
   const posted=JSON.parse(await fetchBounded(base,{method:"POST",headers:{...headers,"content-type":"application/json"},body:JSON.stringify({broadcaster_user_id:job.id,method:"webhook",events:job.events.map(name=>({name,version:1}))})},65536));
   for(const p of posted.data||[]){
    const id=String(p.subscription_id||"").toUpperCase();
    if(p.error||!job.events.includes(p.name)||Number(p.version)!==1||!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id)||existing.some(x=>x.id.toUpperCase()===id))continue;
    await env.KICK_GIFT_DB.prepare("INSERT OR IGNORE INTO kick_auto_gift_subscriptions(id,broadcaster_id,kind,created,last_seen) VALUES(?,?,?,?,?)").bind(id,job.id,p.name,now,now).run();ownedIds.add(id);created++;
   }
  }
  // Only official GET-confirmed subscriptions are labelled active. Existing manual IDs are respected.
  const roster=target.map(t=>({...t,events:AUTO_GIFT_KINDS.filter(kind=>confirmed.some(x=>Number(x.broadcaster_user_id)===t.id&&x.event===kind&&(kind==="chat.message.sent"||!allowed.length||allowed.includes(x.id.toUpperCase())||ownedIds.has(x.id.toUpperCase()))))}));
  for(const k of Object.keys(attempts))if(now-attempts[k]>86400000)delete attempts[k];
  await store.put("homeGiftState",{lastAttempt:now,checkedAt:now,status:"ok",attempts,roster,chatLimit,created,removed:plan.remove.length});
  hub.autoGiftCache=null;
 }catch(e){
  const state=await store.get("homeGiftState")||{};
  await store.put("homeGiftState",{...state,lastAttempt:now,status:"paused",pauseUntil:now+300000,error:connectionError(e)});
 }finally{hub.autoGiftRunning=false;}
}
async function homeGiftData(hub){
 const now=Date.now(),env=hub.env;if(!cloudflareOwnsKickWebhook(env))return {status:"unavailable",checkedAt:now,entries:[],reason:"home managed"};
 const state=await hub.ctx.storage.get("homeGiftState")||{};
 if(state.status!=="ok"||!Array.isArray(state.roster)||!Number.isFinite(state.checkedAt)||now-state.checkedAt>600000)return {status:"unavailable",checkedAt:now,entries:[],reason:state.status||"pending"};
 if(hub.autoGiftCache&&now-hub.autoGiftCache.checkedAt<8000)return hub.autoGiftCache;
 const roster=state.roster.slice(0,50),ids=roster.map(x=>x.id);
 if(!ids.length)return {status:"unavailable",checkedAt:now,entries:[]};
 try{
  const result=await env.KICK_GIFT_DB.prepare("SELECT broadcaster_id,kind,SUM(amount) AS total FROM kick_gift_events WHERE occurred_at>=? AND occurred_at<=? AND broadcaster_id IN ("+ids.map(()=>"?").join(",")+") GROUP BY broadcaster_id,kind").bind(now-86400000,now,...ids).all();
  const rows=roster.map(t=>{const total=kind=>officialGiftCount((result.results||[]).find(r=>r.broadcaster_id===t.id&&r.kind===kind)?.total);
   return {id:t.slug,checkedAt:now,kicksGift:total("kicks.gifted"),giftedSubscriptionsReceived:total("channel.subscription.gifts"),giftedSubscriptions:t.activeGift,kicksGiftSubscriptionVerified:t.events.includes("kicks.gifted"),giftSubSubscriptionVerified:t.events.includes("channel.subscription.gifts"),kicksGiftStage:t.events.includes("kicks.gifted")?"公式購読確認済み・24時間受信分":"公式自動購読確認待ち",giftedSubscriptionsStage:t.activeGift===null?"公式API未取得":"公式API取得済み"};});
  // Aggregate only received chat events, not an assertion of complete chat coverage.
  const starts=roster.filter(t=>t.events.includes("chat.message.sent")&&Number.isFinite(Date.parse(t.startedAt))&&Date.parse(t.startedAt)<=now).map(t=>({id:t.id,slug:t.slug,startedAt:t.startedAt,at:Math.max(now-600000,Date.parse(t.startedAt))}));
  const bySlug=new Map(rows.map(r=>[r.id,r]));
  for(const t of roster){const row=bySlug.get(t.slug);row.chatSubscriptionVerified=t.events.includes("chat.message.sent");row.webhookChatStage=row.chatSubscriptionVerified?"公式購読確認済み・受信待ち":"公式チャット購読確認待ち";}
  try{for(let i=0;i<starts.length;i+=40){
   const batch=starts.slice(i,i+40),query="SELECT broadcaster_id,COUNT(CASE WHEN occurred_at > ? THEN 1 END) AS recent,COUNT(DISTINCT CASE WHEN sender_hash<>'' THEN sender_hash END) AS active,COUNT(*) AS total,MAX(occurred_at) AS latest FROM kick_chat_receipts WHERE occurred_at<=? AND ("+batch.map(()=>"(broadcaster_id=? AND occurred_at>?)").join(" OR ")+") GROUP BY broadcaster_id";
   const result=await env.KICK_GIFT_DB.prepare(query).bind(now-30000,now,...batch.flatMap(t=>[t.id,t.at])).all();
   for(const t of batch){const row=bySlug.get(t.slug),x=(result.results||[]).find(r=>Number(r.broadcaster_id)===t.id);row.webhookStartedAt=t.startedAt;if(!x||!officialGiftCount(x.total))continue;row.webhookChatReceived=officialGiftCount(x.recent);row.webhookActiveReceived=officialGiftCount(x.active);row.webhookActiveSeconds=Math.max(1,Math.min(600,Math.floor((now-Date.parse(t.startedAt))/1000)));row.webhookChatSampledAt=new Date(now).toISOString();row.webhookChatStage="公式Webhook受信分・全履歴ではありません";}
  }}catch{for(const row of rows)if(row.chatSubscriptionVerified)row.webhookChatStage="チャット受信DB集計失敗";}
  return hub.autoGiftCache={status:"ok",checkedAt:now,rosterCheckedAt:state.checkedAt,chatLimit:state.chatLimit??0,entries:rows};
 }catch{return {status:"unavailable",checkedAt:now,entries:[]};}
}

async function homeThumbnailResponse(request){
 const headers={"x-content-type-options":"nosniff","cross-origin-resource-policy":"same-origin"};
 if(request.method!=="GET")return new Response(null,{status:405,headers:{...headers,allow:"GET","cache-control":"no-store"}});
 const url=new URL(request.url),service=url.searchParams.get("service"),id=url.searchParams.get("id"),target=homeThumbnailTarget(service,id);
 if(!target)return new Response(null,{status:400,headers:{...headers,"cache-control":"no-store"}});
 // Fixed origin, validated public ranking ID, no user-provided upstream URL.
 // Ignore browser cache busters and never follow upstream redirects.
 const key=new Request(new URL("/__cache/home-image-r308/"+service+"/"+id,url.origin));
 try{const cached=await caches.default.match(key);if(cached)return cached;}catch{}
 let image=null;
 try{
  const upstream=await fetch(HOME_RANKING_ORIGIN+target,{method:"GET",headers:{accept:"image/webp,image/jpeg,image/png"},redirect:"manual",signal:AbortSignal.timeout(8000)});
  image=await readHomeImage(upstream,4194304);
 }catch{}
 const result=image?new Response(image.bytes,{status:200,headers:{...headers,"content-type":image.type,"cache-control":"public, max-age=60"}}):new Response(null,{status:404,headers:{...headers,"cache-control":"public, max-age=15"}});
 try{await caches.default.put(key,result.clone());}catch{}
 return result;
}


function officialEventUrl120(value){
 const campaign=campaignType124(value);if(campaign)return campaign.url;
 try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash)return "";if(u.hostname==="audition.nicovideo.jp"&&u.pathname==="/embedded/ranking"&&/^[a-z0-9_-]{2,101}$/i.test(u.searchParams.get("key")||"")&&!/^202611-kohaku-(?:aka|shiro)$/i.test(u.searchParams.get("key")||""))return u.href;if(u.hostname==="blog.nicovideo.jp"&&/^\/niconews\/\d{1,12}(?:\.html)?\/?$/.test(u.pathname))return u.href;if(u.hostname==="koken.nicovideo.jp"&&/^\/campaign\/event\/[a-z0-9_-]{2,101}\/?$/i.test(u.pathname))return u.href;}catch{}return "";
}
function safeHomeGiftEvents120(raw){
 const str=(v,n)=>typeof v==="string"?v.slice(0,n):"",time=v=>typeof v==="number"&&Number.isFinite(new Date(v).getTime())?new Date(v).toISOString():typeof v==="string"&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
 if(!raw||!Array.isArray(raw.events))return {status:"unavailable",events:[],checkedAt:null};
 const events=[];
 for(const e of raw.events.slice(0,8)){const url=officialEventUrl120(e?.url);if(!url)continue;
 const category=campaignType124(url)?.type||(url.startsWith("https://blog.nicovideo.jp/")?"article":"ranking");
 const rows=(Array.isArray(e.rows)&&e.status==="ok"&&category==="ranking"?e.rows:[]).slice(0,25).filter(r=>Number.isSafeInteger(r?.rank)&&r.rank>0&&r.rank<=100000&&Number.isSafeInteger(r.points)&&r.points>=0&&/^[1-9]\d{0,14}$/.test(String(r.userId||""))).map(r=>({rank:r.rank,points:r.points,userId:String(r.userId),name:str(r.name,100)}));
 events.push({bannerUrl:(e.thumbnailUrl||e.bannerUrl||e.imageUrl)?eventImage257(e.thumbnailUrl||e.bannerUrl||e.imageUrl):null,key:str(e.key,150)||url,title:str(e.title,180)||"公式イベント",url,category,period:["active","upcoming","entry","ended"].includes(e.period)?e.period:"unknown",start:time(e.start),end:time(e.end),metric:["advertising","gift"].includes(e.metric)?e.metric:undefined,final:e.final===true,status:e.status==="ok"&&rows.length?"ok":e.status==="link-only"||["ad-campaign","free-gift"].includes(category)?"link-only":"unparsed",fetchedAt:rows.length?time(e.fetchedAt):null,rows});
 }
 return {status:events.some(e=>e.status==="ok")?"ok":events.length?"partial":"pending",checkedAt:time(raw.checkedAt),events};
}



function giftTeamHints132(now){return giftHints129(now).length?[["https://koken.nicovideo.jp/campaign/event/202611-kohaku-aka","紅白歌枠合戦2026・紅組"],["https://koken.nicovideo.jp/campaign/event/202611-kohaku-shiro","紅白歌枠合戦2026・白組"],["https://koken.nicovideo.jp/campaign/event/202611-giftevent-demae31","出前イベント"],["https://koken.nicovideo.jp/campaign/event/202611-giftevent-ccvtuber","VTuberギフトイベント"]]:[];}
function officialKohaku134(now){return giftHints129(now).length?["https://blog.nicovideo.jp/niconews/15106","紅白歌枠合戦2026（イベント公式ランキング）"]:null;}

function officialComponentKeys137(raw){
 const keys=new Set();
 for(const m of decodeGiftLinks133(raw).matchAll(/https:\/\/audition\.nicovideo\.jp\/web-components\/entries\/ranking\.js\?[^"'<>\\\s]+/gi)){
  try{const u=new URL(m[0]),k=u.searchParams.get('key');if(u.searchParams.getAll('key').length===1&&/^[a-z0-9][a-z0-9_-]{1,100}$/i.test(k||'')&&!/nicoadevent/i.test(k))keys.add(k);}catch{}
 }
 return keys;
}
function officialAsset137(raw){
 for(const m of String(raw||'').matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)){
  try{const u=new URL(m[1],"https://koken.nicovideo.jp");if(u.origin==="https://koken.nicovideo.jp"&&/^\/campaign\/assets\/js\/index-[a-zA-Z0-9_-]+\.js$/.test(u.pathname)&&!u.search&&!u.hash)return u.href;}catch{}
 }
 return null;
}
function officialComponentCandidate137(x,keys,parse){
 if(x.type!=='campaign'||!keys.has(x.key)||/nicoadevent|^202611-kohaku-(?:aka|shiro)$/i.test(x.key))return null;
 const r=parse("https://audition.nicovideo.jp/embedded/ranking?key="+encodeURIComponent(x.key));
 return r?{...r,title:/kohaku-(aka|shiro)$/.test(x.key)?x.title+"・年間ランキング":x.title,componentKey:x.key}:null;
}

function annualKohaku138(now){return giftHints129(now).length?[{type:'article',key:'kohaku-annual-red',url:'https://blog.nicovideo.jp/niconews/15102',title:'紅白歌枠合戦2026・紅組・年間ランキング'},{type:'article',key:'kohaku-annual-white',url:'https://blog.nicovideo.jp/niconews/15104',title:'紅白歌枠合戦2026・白組・年間ランキング'}]:[];}
function giftHints129(now){return now>=Date.parse("2026-11-16T00:00:00+09:00")&&now<Date.parse("2026-12-03T00:00:00+09:00")?[["https://blog.nicovideo.jp/niconews/15111","紅白歌枠合戦2026（告知候補）"],["https://blog.nicovideo.jp/niconews/15399","出前館×ニコニコ（告知候補）"]]:[];}
function giftReference129(now){return giftHints129(now).length?[["https://koken.nicovideo.jp/campaign/event/202611-nicoadevent-christmasbanner?conductorId=29386&frameMasterId=54","クリスマスバナー（広告・参考）"],["https://koken.nicovideo.jp/campaign/event/202611-nicoadevent-osechi?conductorId=29220&frameMasterId=54","おせち（広告・参考）"],["https://koken.nicovideo.jp/campaign/play/free_202611-kohaku-shiro?conductorId=29124&frameMasterId=57","紅白・白組（無料ギフト配布・参考）"],["https://koken.nicovideo.jp/campaign/play/free_202611-giftevent-demae31?conductorId=29174&frameMasterId=57","出前イベント（無料ギフト配布・参考）"]]:[];}
function campaignQuery129(u){const out=new URL(u.origin+u.pathname);for(const k of ["conductorId","frameMasterId"]){const v=u.searchParams.get(k);if(/^[1-9]\d{0,11}$/.test(v||"")&&u.searchParams.getAll(k).length===1)out.searchParams.set(k,v);}return out.href;}
function decodeGiftLinks133(raw){
 let s=String(raw||"").slice(0,2097152);
 for(let i=0;i<2;i++)s=s.replace(/&amp;|&#0*38;|&#x0*26;|\\u0026/gi,"&").replace(/&quot;|&#0*34;|&#x0*22;/gi,'"').replace(/&apos;|&#0*39;|&#x0*27;/gi,"'").replace(/\\u003d/gi,"=").replace(/\\u003f/gi,"?").replace(/\\u002f|\\\//gi,"/").replace(/\\u003a/gi,":").replace(/(?:https%3a)?%2f%2faudition\.nicovideo\.jp%2fembedded%2franking%3f[a-z0-9%_=.~&-]+/gi,v=>{try{return decodeURIComponent(v)}catch{return v}});
 return s;
}
function giftHtmlRows133(raw,cleanText){
 const map=new Map(),bad=new Set();
 for(const m of String(raw||"").slice(0,2097152).matchAll(/<(tr|li)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)){
  const html=m[2],links=[...html.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])(?:https:\/\/(?:www\.)?nicovideo\.jp)?\/user\/([1-9]\d{0,14})(?:[/?#][^"']*)?\1[^>]*>([\s\S]*?)<\/a\s*>/gi)];
  if(!links.length||new Set(links.map(x=>x[2])).size!==1)continue;
  const name=links.map(x=>cleanText(x[3],100)).find(Boolean);if(!name)continue;
  const label=cleanText(html.replace(/<[^>]+>/g," "),2000);
  const ranks=[...label.matchAll(/(?:第\s*)?(\d{1,6})\s*位/g)],scores=[...label.matchAll(/(?:^|[^\d,])(\d[\d,]{0,15})\s*(?:pt\b|ポイント)/gi)];
  if(ranks.length!==1||scores.length!==1)continue;
  const rank=Number(ranks[0][1]),points=Number(scores[0][1].replace(/,/g,"")),userId=links[0][2];
  if(!Number.isSafeInteger(rank)||rank<1||rank>100000||!Number.isSafeInteger(points)||points<0)continue;
  const row={rank,points,userId,name},old=map.get(userId);
  if(old&&(old.rank!==rank||old.points!==points))bad.add(userId);else if(!old)map.set(userId,row);
 }
 return [...map.values()].filter(r=>!bad.has(r.userId)).sort((a,b)=>a.rank-b.rank).slice(0,25);
}
function extraRankingLinks129(raw,parse,base){const out=new Map();const s=decodeGiftLinks133(raw);for(const m of s.matchAll(/(?:https:)?\/\/audition\.nicovideo\.jp\/embedded\/ranking\?[^"'<>\\\s]+/gi)){const x=parse(m[0],base);if(x?.type==="ranking")out.set(x.url,x);}return [...out.values()].slice(0,8);}

function campaignType124(raw){
 try{const u=new URL(raw);if(u.protocol!=="https:"||u.hostname!=="koken.nicovideo.jp"||u.username||u.password||u.port||u.hash)return null;
 const m=/^\/campaign\/(event|play)\/([a-z0-9][a-z0-9_-]{1,100})\/?$/i.exec(u.pathname);if(!m)return null;
 const slug=m[2],free=m[1]==="play";
 if(free&&(!/^free_[a-z0-9][a-z0-9_-]{1,95}$/i.test(slug)||!/giftevent|kohaku/i.test(slug)))return null;
 return {type:free?"free-gift":/nicoadevent/i.test(slug)?"ad-campaign":"campaign",key:slug,url:campaignQuery129(new URL(u.origin+"/campaign/"+m[1]+"/"+slug+u.search))};
 }catch{return null;}
}

function campaignCatalogLinks123(raw,base,parse,cleanText){
 const map=new Map(),html=String(raw||"").slice(0,2097152);
 const gift=/ギフト|ギフオーディション|giftevent|kohaku/i;
 function add(value,label=""){
  if(typeof value!=="string")return;
  let url;try{url=new URL(value.replace(/&amp;|&#38;|&#x26;/gi,"&").replace(/\\u0026/gi,"&").replace(/\\\//g,"/"),base);}catch{return;}
  if(url.protocol!=="https:"||url.hostname!=="koken.nicovideo.jp"||url.username||url.password||url.port)return;
  const link=parse(url.href);if(!link||!["campaign","free-gift","ad-campaign"].includes(link.type))return;
  const title=cleanText(label,150);
  // The catalog includes non-gift campaigns. Only explicitly labeled gift events or known gift keys.
  if(link.type==="campaign"&&!gift.test(title+" "+link.key))return;
  const old=map.get(link.url);if(!old||(!old.title&&title))map.set(link.url,{...link,title:title||link.key});
 }
 for(const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
  const attr=(s,k)=>s.match(new RegExp("\\b"+k+"\\s*=\\s*([\"'])(.*?)\\1","i"))?.[2]||"";
  const title=[cleanText(m[2],150),attr(m[1],"title"),attr(m[1],"aria-label"),...Array.from(m[2].matchAll(/<img\b[^>]*>/gi),x=>attr(x[0],"alt"))].filter(Boolean).join(" ");
  add(attr(m[1],"href"),title);
 }
 // Structured catalog data: use an explicit event URL and its own title, never synthesize a slug.
 let seen=0;
 function walk(x,depth=0){if(!x||typeof x!=="object"||depth>14||++seen>12000)return;if(Array.isArray(x)){for(const y of x.slice(0,500))walk(y,depth+1);return;}
  const label=[x.title,x.name,x.eventTitle,x.campaignTitle,x.description].filter(v=>typeof v==="string").join(" ");
  for(const key of ["url","href","link","eventUrl","campaignUrl","detailUrl","path"])if(typeof x[key]==="string")add(x[key],label);
  for(const [k,v] of Object.entries(x))if(!["__proto__","constructor","prototype"].includes(k))walk(v,depth+1);
 }
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(/application\/(?:ld\+)?json|__NEXT_DATA__|__INITIAL_STATE__/i.test(m[1]))try{walk(JSON.parse(m[2]));}catch{}}
 try{walk(JSON.parse(html));}catch{}
 return [...map.values()].slice(0,16);
}

function cfNicoEventLink121(raw,base=""){
 if(typeof raw!=="string")return null;
 let s=raw.trim().replace(/&amp;|&#38;|&#x26;/gi,"&").replace(/\\u0026/gi,"&").replace(/\\\//g,"/");
 if(s.length>1500||/[\s\\<>"']/.test(s))return null;
 if(s.startsWith("//"))s="https:"+s;
 if(s.startsWith("/")&&/^https:\/\/(?:blog|live|koken|audition)\.nicovideo\.jp(?:\/|$)/.test(base))s=base.match(/^https:\/\/[^/]+/)[0]+s;
 if(/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}(?:\.html)?\/?(?:[?#][^ ]*)?$/.test(s))return {type:"article",url:s.split(/[?#]/)[0].replace(/\/$/,"")};
 const c=campaignType124(s);if(c)return c;
 const m=/^https:\/\/audition\.nicovideo\.jp\/embedded\/ranking\?([^#\s"'<>]+)(?:#.*)?$/.exec(s);if(!m)return null;
 const keys=m[1].split("&").filter(v=>v.startsWith("key="));if(keys.length!==1)return null;
 const k=keys[0].slice(4);if(!/^[a-z0-9][a-z0-9_-]{1,100}$/i.test(k)||/^202611-kohaku-(?:aka|shiro)$/i.test(k))return null;
 const final=m[1].split("&").includes("fixed_result=true");
 return {type:"ranking",key:k+(final?":final":""),url:"https://audition.nicovideo.jp/embedded/ranking?key="+k+"&max_item_size=25&fixed_result="+final,final};
}
function cfNicoEventLinks121(raw,article=false,base="https://live.nicovideo.jp/"){
 const map=new Map(),html=String(raw||"").slice(0,2*1024*1024);
 const gift=(s)=>/ギフト|ギフオーディション|giftevent|kohaku/i.test(s);
 function add(v,title=""){
  const link=cfNicoEventLink121(v,base);if(!link)return;
  if(!article&&!["free-gift","ad-campaign"].includes(link.type)&&!gift(title+" "+(link.key||"")))return;
  if(link.type==="article"&&article&&!/^https:\/\/koken\.nicovideo\.jp\//.test(base))return;
  const old=map.get(link.url);
  if(!old||(!old.title&&title))map.set(link.url,{...link,title:title||link.key||"ギフトイベント"});
 }
 for(const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
  const title=clean(m[2],150)||clean(m[1].match(/\b(?:title|aria-label)\s*=\s*(["'])(.*?)\1/i)?.[2],150);
  add(m[1].match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2],title);
 }
 for(const m of html.matchAll(/<(?:iframe|a)\b[^>]*>/gi)){
  const tag=m[0],title=clean(tag.match(/\b(?:title|aria-label)\s*=\s*(["'])(.*?)\1/i)?.[2],150);
  add(tag.match(/\b(?:src|href)\s*=\s*(["'])(.*?)\1/i)?.[2],title);
 }
 // Public embedded JSON/HTML URLs, never synthesize a ranking key from a campaign ID.
 const normalized=html.replace(/\\u0026/gi,"&").replace(/\\\//g,"/");
 for(const m of normalized.matchAll(/https:\/\/(?:audition\.nicovideo\.jp\/embedded\/ranking\?|koken\.nicovideo\.jp\/campaign\/event\/)[^"'<>\\\s]+/gi))add(m[0]);
 return [...map.values()].slice(0,16);
}
function cfNicoEventRows121(raw){
 const map=new Map(),bad=new Set();let visited=0;
 function walk(x,depth,ranked=false){
  if(!x||typeof x!=="object"||depth>12||++visited>15000)return;
  if(Array.isArray(x)){for(const r of x.slice(0,500))walk(r,depth+1,ranked);return;}
  if(ranked){
   const rank=cfNicoCount121(x.rank,x.rankingRank,x.position),points=cfNicoCount121(x.giftPoint,x.giftPoints,x.totalGiftPoints,x.eventScore,x.score,x.point,x.points),u=x.user??x.participant?.user??x.participant??x.entrant??x.creator??{},userId=String(x.userId??x.participantUserId??u.userId??u.id??""),name=clean(u.nickname??u.name??x.nickname??x.userName??x.name,100);
   if(rank>0&&rank<=100000&&points!==null&&/^[1-9]\d{0,14}$/.test(userId)&&name){const old=map.get(userId);if(old&&(old.rank!==rank||old.points!==points))bad.add(userId);else if(!old)map.set(userId,{rank,userId,name,points});}
  }
  for(const k of Object.keys(x))if(!["__proto__","constructor","prototype"].includes(k))walk(x[k],depth+1,ranked||/^(ranking|rankings|rankingItems|rankingEntries|rankingResults|rankingList)$/i.test(k));
 }
 for(const p of cfNicoPayloads121(raw))walk(p,0);
 const structured=[...map.values()].filter(r=>!bad.has(r.userId)).sort((a,b)=>a.rank-b.rank).slice(0,25);
 return structured.length||map.size?structured:giftHtmlRows133(raw,clean);
}


function cfNicoCount121(...values){for(const v of values){if(typeof v!=="number"&&!(typeof v==="string"&&/^\d{1,12}$/.test(v)))continue;const n=Number(v);if(Number.isSafeInteger(n)&&n>=0)return n;}return null;}
function cfNicoPayloads121(raw){
 const out=[];try{return [JSON.parse(raw)];}catch{}
 for(const m of String(raw).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(/application\/(?:ld\+)?json|__NEXT_DATA__|__INITIAL_STATE__/i.test(m[1]))try{out.push(JSON.parse(m[2]));}catch{}if(out.length>=8)break;}
 for(const m of String(raw).matchAll(/\bdata-(?:props|state)\s*=\s*(["'])([\s\S]*?)\1/gi)){try{out.push(JSON.parse(m[2].replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")));}catch{}if(out.length>=12)break;}
 return out;
}
async function cfNicoPublicRead121(url,max=2097152,timeout=4500){
 const u=new URL(url);
 if(u.protocol!=="https:"||u.username||u.password||u.port||!["live.nicovideo.jp","blog.nicovideo.jp","koken.nicovideo.jp","audition.nicovideo.jp","ch.nicovideo.jp"].includes(u.hostname))throw Error("URL");
 const r=await fetch(u,{redirect:"manual",signal:AbortSignal.timeout(Math.min(8000,Math.max(1000,timeout))),headers:{accept:"text/html,application/json"}});
 if(!r.ok||!r.body||Number(r.headers.get("content-length")||0)>max){await r.body?.cancel();throw Error("HTTP "+r.status);}
 const reader=r.body.getReader(),decoder=new TextDecoder();let n=0,s="";try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max){await reader.cancel();throw Error("size");}s+=decoder.decode(value,{stream:true});}return s+decoder.decode();}finally{reader.releaseLock();}
}
function cfChannelId121(p,raw={}){
 const s=p?.supplier??p?.programProvider??p?.provider??raw.supplier??raw.programProvider??raw.provider??{},kind=String(p?.providerKind||p?.providerType||s.programProviderType||s.supplierType||s.type||"").toLowerCase(),ids=new Set();
 if(kind==="user")return "";
 const explicit=String(p?.channelId?.value??p?.channelId??"").match(/^(?:ch)?([1-9]\d{0,14})$/i);if(explicit)ids.add(explicit[1]);
 for(const v of [s.pageUrl,s.url,s.channelPageUrl,p?.profileUrl]){const m=/^https:\/\/ch\.nicovideo\.jp\/(?:channel\/)?ch([1-9]\d{0,14})(?:[/?#]|$)/i.exec(String(v||""));if(m)ids.add(m[1]);}
 const id=String(s.programProviderId?.value??s.programProviderId??s.supplierId?.value??s.supplierId??s.id?.value??s.id??p?.channelId??"");
 if(kind==="channel"||ids.size||/^ch\d+$/.test(id)){const m=/^(?:ch)?([1-9]\d{0,14})$/i.exec(id);if(m)ids.add(m[1]);}
 return ids.size===1?[...ids][0]:"";
}
function cfChannelIconUrl121(value,ch){
 if(!/^[1-9]\d{0,14}$/.test(ch))return "";
 try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||!(u.hostname==="nimg.jp"||u.hostname.endsWith(".nimg.jp")||u.hostname==="simg.jp"||u.hostname.endsWith(".simg.jp")))return "";
 const m=/\/(?:comch\/)?channel[-_]icon\/(?:\d+x\d+\/)?(?:ch)?([1-9]\d{0,14})\.(?:png|jpe?g|webp)$/i.exec(decodeURIComponent(u.pathname));return m?.[1]===ch?u.href:"";
 }catch{return "";}
}
function cfWatchChannel121(html,id){
 for(const d of cfNicoPayloads121(html)){const p=d?.program??d?.data?.program;if(!p)continue;const declared=String(p.nicoliveProgramId??p.programId??p.liveId??p.id?.value??p.id??"");if(liveId(declared)!==id&&declared!==id.slice(2))continue;const ch=cfChannelId121(p,d.data??d);if(!ch)return {channelId:"",icons:[]};return {channelId:ch,icons:imageCandidates(...nicoSupplierImageFields(p,d.data??d)).map(v=>cfChannelIconUrl121(v,ch)).filter(Boolean)};}
 return {channelId:"",icons:[]};
}
function cfChannelIconCandidates121(ch,explicit=[]){
 if(!/^[1-9]\d{0,14}$/.test(ch))return [];
 const base="https://secure-dcdn.cdn.nimg.jp/comch/channel-icon/";
 return [...new Set([...explicit.map(v=>cfChannelIconUrl121(v,ch)).filter(Boolean),base+"128x128/ch"+ch+".jpg",base+"128x128/"+ch+".jpg",base+"64x64/ch"+ch+".jpg",base+"64x64/"+ch+".jpg"])];
}

function cfChannelPageIcons125(html,ch){
 if(!/^[1-9]\d{0,14}$/.test(ch))return [];
 const attrs=tag=>Object.fromEntries([...tag.matchAll(/\b([a-zA-Z][\w:-]*)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1].toLowerCase(),m[3].replaceAll("&amp;","&")]));
 const tags=[...String(html).matchAll(/<(?:meta|link)\b[^>]*>/gi)].slice(0,500).map(m=>attrs(m[0]));
 const identity=tags.filter(t=>t.property==="og:url"||String(t.rel).toLowerCase()==="canonical").map(t=>t.content||t.href||"");
 const verified=identity.some(v=>new RegExp("^https://ch\\.nicovideo\\.jp/(?:channel/)?ch"+ch+"(?:[/?#]|$)","i").test(v))&&!identity.some(v=>{const m=/^https:\/\/ch\.nicovideo\.jp\/(?:channel\/)?ch(\d+)(?:[/?#]|$)/i.exec(v);return m&&m[1]!==ch;});
 const images=tags.filter(t=>["og:image","og:image:secure_url","twitter:image"].includes(t.property||t.name)).map(t=>t.content);
 return [...new Set(images.map(v=>cfChannelIconUrl121(v,ch)).filter(Boolean).concat(verified?images.filter(v=>{try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&/(^|\.)(nimg\.jp|simg\.jp)$/.test(u.hostname)&&!/(?:default|placeholder|no[-_]?image|logo|banner|user[-_]?icon|community[-_]?icon)/i.test(u.pathname)&&!/(?:channel[-_]icon)\/(?:\d+x\d+\/)?(?:ch)?\d+\./i.test(u.pathname)&&!/[\/_.-]lv\d+/i.test(u.pathname)&&/\.(?:jpg|jpeg|png|webp)$/i.test(u.pathname);}catch{return false;}}):[]))].slice(0,4);
}

async function cfChannelIconResponse121(request){
 const url=new URL(request.url),id=url.searchParams.get("id")||"",ch=url.searchParams.get("channel")||"";
 const headers={"x-content-type-options":"nosniff","cross-origin-resource-policy":"cross-origin"};
 if(request.method!=="GET")return new Response(null,{status:405,headers});
 if((!!ch===!!id)||ch&&!/^[1-9]\d{0,14}$/.test(ch)||id&&!/^lv\d{5,15}$/.test(id))return new Response(null,{status:400,headers});
 const key=new Request(url.origin+"/__cache/nico-channel-icon-r129/"+(ch?"ch"+ch:id));
 try{const hit=await caches.default.match(key);if(hit)return hit;}catch{}
 let channel=ch,explicit=[],image=null;
 try{if(!channel){const found=cfWatchChannel121(await cfNicoPublicRead121("https://live.nicovideo.jp/watch/"+id,6291456),id);channel=found.channelId;explicit=found.icons;}
 if(channel){const channelKey=new Request(url.origin+"/__cache/nico-channel-icon-r129/ch"+channel);try{const hit=await caches.default.match(channelKey);if(hit&&hit.ok){try{await caches.default.put(key,hit.clone());}catch{}return hit;}}catch{}
 let restricted=false;async function tryImages(list){for(const candidate of list){try{const r=await fetch(candidate,{redirect:"manual",signal:AbortSignal.timeout(3500),headers:{accept:"image/jpeg,image/png,image/webp",referer:"https://ch.nicovideo.jp/"}});if(r.status===429||r.status===403){await r.body?.cancel();restricted=true;break;}image=await readHomeImage(r,4194304);if(image)break;}catch{}}}
 await tryImages(cfChannelIconCandidates121(channel,explicit));
 if(!image&&!restricted){try{const page=await cfNicoPublicRead121("https://ch.nicovideo.jp/ch"+channel,2097152);await tryImages(cfChannelPageIcons125(page,channel));}catch{}}
 if(image){const result=new Response(image.bytes,{headers:{...headers,"content-type":image.type,"cache-control":"public, max-age=21600"}});try{await caches.default.put(channelKey,result.clone());if(id)await caches.default.put(key,result.clone());}catch{}return result;}}
 }catch{}
 const result=new Response(null,{status:404,headers:{...headers,"cache-control":"public, max-age=300"}});try{await caches.default.put(key,result.clone());}catch{}return result;
}
async function cfCollectGiftEvents121(read,configured="",previous=null,now=Date.now()){
 const diagnostics=[],paused=new Set(),items=new Map(),found=new Map(),assetCache=new Map();
 const get=async u=>{const host=new URL(u).hostname;if(paused.has(host))return null;try{return await read(u);}catch(e){const error=/^HTTP \d{3}$/.test(e?.message||"")?e.message:"通信・形式エラー";if(/^HTTP (403|429)$/.test(error))paused.add(host);diagnostics.push({source:u,error});return null;}};
 const add=x=>{if(x&&!items.has(x.url))items.set(x.url,x);};
 const put=(x,title)=>{if(!found.has(x.url))found.set(x.url,{...x,key:x.key||x.url,title:title||x.title||"公式ギフトイベント"});};
 const kohaku=officialKohaku134(now),roots=["https://koken.nicovideo.jp/campaign","https://live.nicovideo.jp/",...(!kohaku?["https://blog.nicovideo.jp/niconews/"]:[])];
 for(const x of String(configured||"").split(/[\s,;]+/).map(v=>cfNicoEventLink121(v)).filter(Boolean).slice(0,4))add(x);
 const rootLists=await Promise.all(roots.map(async u=>{const raw=await get(u);if(raw==null)return [];const list=u==="https://koken.nicovideo.jp/campaign"?campaignCatalogLinks123(raw,u,cfNicoEventLink121,clean):cfNicoEventLinks121(raw,false,u);diagnostics.push({source:new URL(u).hostname,count:list.length});return list;}));for(const list of rootLists)for(const x of list)add(x);for(const [url,title] of giftHints129(now))add({...cfNicoEventLink121(url),title,hint:true});for(const [url,title] of giftTeamHints132(now)){const existing=items.get(url);items.set(url,{...(existing||{...cfNicoEventLink121(url),hint:true}),title,team:true});}
 for(const x of items.values())if(["ranking","free-gift","ad-campaign"].includes(x.type))put(x,x.title);
 const checked=new Set();
 async function inspect(x){checked.add(x.url);const raw=await get(x.url);if(raw==null){if(!x.hint)put(x,x.title);return;}const title=x.team?x.title:clean(raw.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1],150)||x.title||"";
 const links=cfNicoEventLinks121(raw,true,x.url),ranks=[...new Map([...links.filter(y=>y.type==="ranking"),...extraRankingLinks129(raw,cfNicoEventLink121,x.url)].map(y=>[y.url,y])).values()];for(const r of ranks)put(r,title);if(x.type==='campaign'){let keys=officialComponentKeys137(raw),asset=officialAsset137(raw);if(asset&&!keys.has(x.key)){if(!assetCache.has(asset))assetCache.set(asset,get(asset).catch(()=>''));keys=officialComponentKeys137(await assetCache.get(asset));diagnostics.push({source:asset,count:keys.size});}const candidate=officialComponentCandidate137({...x,title},keys,cfNicoEventLink121);if(candidate)put(candidate,candidate.title);}for(const y of links.filter(y=>y.type==="campaign"||y.type==="article"))add(y);if(!ranks.length&&!x.hint)put(x,title);}
 for(const x of [...items.values()].filter(x=>x.team))await inspect(x);
 if(kohaku&&!checked.has(kohaku[0]))await inspect({...cfNicoEventLink121(kohaku[0]),title:kohaku[1],hint:true});
 await Promise.all([...items.values()].filter(x=>!checked.has(x.url)&&["article","campaign"].includes(x.type)).slice(0,4).map(inspect));
 await Promise.all([...items.values()].filter(x=>["campaign","article"].includes(x.type)&&!checked.has(x.url)).slice(0,2).map(inspect));
 const ranked=[...found.values()].filter(x=>x.type==="ranking").slice(0,5);
 const events=await Promise.all(ranked.map(async x=>{const raw=await get(x.url),rows=raw==null?[]:cfNicoEventRows121(raw);return {...x,status:rows.length?"ok":"unparsed",rows,fetchedAt:rows.length?new Date(now).toISOString():null};}));
 for(const x of annualKohaku138(now))if(events.length<8)events.push({...x,status:"link-only",rows:[]});
 for(const x of found.values())if(x.type!=="ranking"&&events.length<8&&!events.some(e=>e.url===x.url))events.push({...x,status:"link-only",rows:[]});
 // Preserve only recently confirmed links when discovery fails, not old scores as current results.
 if(!events.length&&previous?.events&&now-Date.parse(previous.checkedAt)<3600000)for(const e of previous.events.slice(0,8))events.push({...e,status:"link-only",rows:[],fetchedAt:null});
 return {...safeHomeGiftEvents120({checkedAt:new Date(now).toISOString(),events}),source:"Cloudflare・ニコニコ公式直接取得",diagnostics:diagnostics.slice(0,12)};
}

function freshGiftTime122(value,now,max){const age=now-Date.parse(value);return Number.isFinite(age)&&age>=-30000&&age<=max;}
function homeGiftPrimary122(raw,now=Date.now()){
 if(!raw||!["ok","partial","pending"].includes(raw.status)||!Array.isArray(raw.events)||!freshGiftTime122(raw.checkedAt,now,720000))return null;
 if(raw.sourceMode==="cloudflare")return null; // prevent a home->standby->home feedback loop
 const safe=safeHomeGiftEvents120(raw);
 // A current empty discovery is legitimate; explicit all-source failures are not.
 const diagnostics=Array.isArray(raw.diagnostics)?raw.diagnostics:[],allFailed=diagnostics.length>0&&diagnostics.every(d=>typeof d?.error==="string");
 const freshRows=safe.events.filter(e=>e.status==="ok"&&freshGiftTime122(e.fetchedAt,now,720000));
 if((raw.status==="ok"&&!freshRows.length)||(!freshRows.length&&(allFailed||raw.events.some(e=>e?.status==="error"))))return null;
 if(!safe.events.some(e=>e.status==="ok")&&["公式イベントのリンク未取得","公式イベントの順位未取得"].includes(raw.error))return null;
 if(raw.events.length>0&&!safe.events.length)return null;
 safe.events=safe.events.map(e=>e.status==="ok"&&!freshGiftTime122(e.fetchedAt,now,720000)?{...e,status:"link-only",rows:[],fetchedAt:null}:e);
 safe.status=freshRows.length?"ok":safe.events.length?"partial":"pending";
 return {...safe,source:"自宅サーバー・ニコニコ公式直接取得",sourceMode:"home",fallback:false};
}
function cloudGiftFallback122(state,now=Date.now()){
 const fresh=state&&freshGiftTime122(state.checkedAt,now,900000);
 const safe=fresh?safeHomeGiftEvents120(state):{status:"pending",checkedAt:null,events:[]};
 if(!fresh&&state&&Array.isArray(state.events))safe.events=safeHomeGiftEvents120(state).events.map(e=>({...e,status:"link-only",rows:[],fetchedAt:null}));
 safe.events=safe.events.map(e=>e.status==="ok"&&!freshGiftTime122(e.fetchedAt,now,900000)?{...e,status:"link-only",rows:[],fetchedAt:null}:e);
 safe.status=safe.events.some(e=>e.status==="ok")?"ok":safe.events.length?"partial":"pending";
 return {...safe,source:"Cloudflare・ニコニコ公式直接取得",sourceMode:"cloudflare",fallback:true,reason:"自宅ギフトイベントAPIの停止・通信異常・取得期限切れ"};
}
async function readHomeGift122(){
 const r=await fetch(HOME_RANKING_ORIGIN+"/api/nico-gift-events",{headers:{accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(5000)});
 if(!r.ok||!r.body||!/application\/json/i.test(r.headers.get("content-type")||"")||Number(r.headers.get("content-length")||0)>524288){await r.body?.cancel();throw Error("home event response");}
 const reader=r.body.getReader(),decoder=new TextDecoder();let size=0,s="";try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>524288){await reader.cancel();throw Error("home event size");}s+=decoder.decode(value,{stream:true});}return JSON.parse(s+decoder.decode());}finally{reader.releaseLock();}
}
async function probeHomeGift122(hub,read=readHomeGift122,clock=Date.now){
 const now=clock();if(hub.nicoGiftProbe122&&now-hub.nicoGiftProbe122.at<30000)return hub.nicoGiftProbe122;
 if(hub.nicoGiftProbeTask122)return hub.nicoGiftProbeTask122;
 const task=(async()=>{let data=null;try{data=homeGiftPrimary122(await read(),clock());}catch{}const result={at:clock(),data};hub.nicoGiftProbe122=result;return result;})();
 hub.nicoGiftProbeTask122=task;try{return await task;}finally{if(hub.nicoGiftProbeTask122===task)hub.nicoGiftProbeTask122=null;}
}
async function warmCloudGift122(hub,clock=Date.now,collect=cfCollectGiftEvents121){
 if(hub.nicoGiftBusy121)return;hub.nicoGiftBusy121=true;
 try{const now=clock(),next=await hub.ctx.storage.get("nico-gift-next");if(Number(next)>now)return;
 await hub.ctx.storage.put("nico-gift-next",now+300000);
 const previous=await hub.ctx.storage.get("nico-gift-state"),state=await collect(cfNicoPublicRead121,hub.env.NICO_GIFT_EVENT_URLS||"",previous,now);await hub.ctx.storage.put("nico-gift-state",state);
 }finally{hub.nicoGiftBusy121=false;}
}
async function hybridGiftState122(hub,{warm=false,read=readHomeGift122,clock=Date.now,collect=cfCollectGiftEvents121}={}){
 const probe=await probeHomeGift122(hub,read,clock);
 if(probe.data)return probe.data;
 // Only the dedicated standby collector contacts official sites after primary failure.
 const refresh=warmCloudGift122(hub,clock,collect).catch(()=>{});
 if(warm)await refresh;else hub.ctx.waitUntil(refresh);
 return cloudGiftFallback122(await hub.ctx.storage.get("nico-gift-state"),clock());
}

// Official result publication (12/28 11:05 JST) and its exact ranking component.
// Verify the official article and fixed-result API before labelling rows as final.
// Complete results receive long cache lifetimes; a failed page never becomes a zero score.
const demaeFinal584={key:"202612-giftevent-demae32",article:"https://blog.nicovideo.jp/niconews/16653",published:Date.parse("2026-12-28T11:05:00+09:00"),articleVerifiedAt:Date.parse("2026-12-28T22:36:00+09:00"),title:"出前館×ニコニコ 12月の宅飯配信祭り"};
function demaeEventMatch584(e){return e?.key===demaeFinal584.key||e?.key===demaeFinal584.key+":final"||[e?.url,e?.articleUrl163,e?.officialArticleUrl266].includes(demaeFinal584.article);}
function demaeFetchFailure587(e){
 const s=String(e?.message||"");
 return /HTTP [45]\d\d/.test(s)?s.match(/HTTP [45]\d\d/)[0].replace(" ","-"):/timeout|abort/i.test(s+" "+e?.name)?"timeout":"unavailable";
}
async function officialDemaeFinal584(request,now=Date.now()){
 const d=demaeFinal584;if(now<d.published)return null;
 const key=new Request(new URL("/__cache/official-demae-final587",request.url));
 try{const hit=await caches.default.match(key);if(hit){const cached=await hit.json();return cached.event||null;}}catch{}
 const base={key:d.key,title:d.title,period:"ended",category:"ranking",metric:"gift",scoreScope:"event",url:"https://audition.nicovideo.jp/embedded/ranking?key="+d.key+"&max_item_size=25&fixed_result=true",officialArticleUrl266:d.article,source:"ニコニコ公式イベントランキング・結果発表",finalAnnouncedAt:new Date(d.published).toISOString()};
 const check={at:new Date(now).toISOString(),article:"checking",ranking:"checking"};
 let event={...base,status:"pending",final:false,rows:[],finalCheck587:check};
 // The exact article, component key and publication were independently confirmed at 22:36 JST.
 // If a subsequent article request fails at the network layer, that publication evidence
 // may qualify only this fixed key; a successful but contradictory article must not.
 const article=cfNicoPublicRead121(d.article,2097152).then(html=>{const details=campaignPeriod259(html,d.article),keys=officialComponentKeys137(html);return {details,valid:details.period==="ended"&&keys.size===1&&keys.has(d.key)&&html.includes("最終結果発表")};},e=>({failure:demaeFetchFailure587(e)}));
 const read=async page=>activeRankPage266(JSON.parse(await cfNicoPublicRead121("https://audition.nicovideo.jp/capi/v1/auditions/"+d.key+"/rankings?limit=100&page="+page+"&fixed_result=true",2097152,8000)));
 const [proof,head]=await Promise.all([article,read(1).then(first=>({first}),e=>({failure:demaeFetchFailure587(e)}))]);
 const canConfirm=proof.valid===true||!!proof.failure&&now>=d.articleVerifiedAt;
 check.article=proof.valid===true?"verified-current":proof.failure&&canConfirm?"verified-2026-12-28-network-"+proof.failure:proof.failure||"contradiction";
 const first=head.first;
 check.ranking=head.failure||(!first?.rows.length?"invalid-or-empty":"page-1-ok");
 if(canConfirm&&first?.rows.length){
  const more=await Promise.all(Array.from({length:Math.min(2,Math.max(0,Math.ceil(first.total/100)-1))},(_,i)=>read(i+2).catch(()=>null))),rows=[],ids=new Set(),ranks=new Map();
  for(const p of [first,...more]){if(!p||p.total!==first.total)continue;for(const row of p.rows){
   if(ids.has(row.userId)||ranks.has(row.rank)&&ranks.get(row.rank)!==row.points||row.rank>first.total)continue;
   ids.add(row.userId);ranks.set(row.rank,row.points);rows.push(row);
  }}
  if(rows.length){const details=proof.details||{};check.ranking=rows.length===first.total?"complete":"partial";event={...base,status:"ok",final:true,finalConfirmed:true,fetchedAt:new Date(now).toISOString(),rows:rows.sort((a,b)=>a.rank-b.rank),totalCount:first.total,partial:rows.length<first.total,finalCheck587:check,...(details.start&&details.end?{start:new Date(details.start).toISOString(),end:new Date(details.end).toISOString()}:{}),...(details.bannerUrl?{bannerUrl:details.bannerUrl}:{})};}
 }
 try{await caches.default.put(key,json({event},200,"public,max-age="+(event.status==="ok"&&!event.partial?21600:120)));}catch{}
 return event;
}
async function cfGiftEvents121(request,ctx){
 if(request.method!=="GET")return json({status:"error"},405);
 // Preserve normal home/edge results; fill only the independently verified missing events.
 const supplementBottle=async data=>{
  if(!bottleFallback580()||data.events?.some(e=>e.key==="202612-giftevent-bottle"&&e.status==="ok"&&e.rows?.length))return data;
  try{const direct=await (await activeEventRanks266(request)).json(),event=direct.events?.find(e=>e.key==="202612-giftevent-bottle"&&e.period==="active"&&e.status==="ok"&&!e.stale&&e.rows?.length);
   if(!event)return data;
   return {...data,status:"ok",checkedAt:data.checkedAt||new Date(direct.checkedAt).toISOString(),events:[...(Array.isArray(data.events)?data.events:[]).filter(e=>e.key!==event.key&&e.url!==event.url),{...event,url:"https://audition.nicovideo.jp/embedded/ranking?key=202612-giftevent-bottle",category:"ranking",final:false,start:new Date(event.start).toISOString(),end:new Date(event.end).toISOString(),fetchedAt:new Date(event.fetchedAt).toISOString(),rows:event.rows.slice(0,25)}],partial:true,officialSupplement:true};
  }catch{return data;}
 };
 const supplement=async data=>{
  const bottle=await supplementBottle(data),events=Array.isArray(bottle?.events)?bottle.events:[];
  if(Date.now()<demaeFinal584.published||events.some(e=>demaeEventMatch584(e)&&e.final===true&&e.status==="ok"&&Number.isSafeInteger(e.totalCount)&&e.rows?.length>=e.totalCount))return bottle;
  const final=await officialDemaeFinal584(request);
  if(!final)return bottle;
  const preserved=events.find(e=>demaeEventMatch584(e)&&e.final===true&&e.status==="ok"&&e.rows?.length);
  if(final.status!=="ok"&&preserved)return {...bottle,officialFinalCheck587:final.finalCheck587};
  if(preserved&&final.partial&&preserved.rows.length>final.rows.length)return {...bottle,officialFinalCheck587:final.finalCheck587};
  return {...bottle,status:final.status==="ok"||bottle.status==="ok"?"ok":"partial",checkedAt:bottle.checkedAt||final.fetchedAt||final.finalCheck587.at,events:[...events.filter(e=>!demaeEventMatch584(e)),final],officialSupplement:true,officialFinalCheck587:final.finalCheck587};
 };
 if(HOME_ARCHIVE_PRIMARY308)try{const data=homeGiftPrimary122(await readHomeGift122(),Date.now());if(data)return json(await supplement(data),200,"no-store");}catch{}
 try{const ns=ctx.exports.RankingLiveHub,r=await ns.get(ns.idFromName("nico-official-gift-events-v1")).fetch("https://internal/nico-official-gift-data");if(!bottleFallback580()&&Date.now()<demaeFinal584.published)return r;if(!r.ok){const data=await supplement({status:"unavailable",events:[],source:"Cloudflare"});return data.officialSupplement?json(data,200,"no-store"):r;}return json(await supplement(await r.json()),200,"no-store");}catch{return json(await supplement({status:"unavailable",events:[],source:"Cloudflare"}),200,"no-store");}
}

// Retain the full set of comparable scores, without transferring the other
// service, thumbnail candidates, diagnostics and trend samples on phones.
function rankingLite(data,service){
 const frame=data?.frames?.[service];
 if(!frame||!Array.isArray(frame.entries))return {status:data?.status||'unavailable',frames:{},checkedAt:data?.checkedAt,homeConnected:data?.homeConnected,serverVersion:data?.serverVersion,serverInfo:data?.serverInfo};
 const fields='id kickOriginalName kickNameReference720 userId profileUrl channelId providerKind programKind giftEventMembership362 held stale live name title home startedAt duration rankChange overallScore overallUsed overallTotal viewers nicoConcurrentEstimate active10m activitySampleEnd activeRecent activityRecentSeconds activityRecentEnd activeEstimate activeEstimateAt activeEstimateMethod activeEstimateSeconds activeEstimateConfidence visitorsAt commentsAt activePartial activeWindowSeconds activeUsers gift advertising visitors comments followers followersAt profilePicture kickVerified kickEvent192 nicoProfile157 publicProfile chatCounts chatWindowSeconds chatPartial sampledAt activeSampledAt webhookChatReceived webhookChatSampledAt webhookChatWindowSeconds webhookActiveReceived webhookActiveWindowSeconds chatSubscriptionVerified kickChatPattern567 kickChatCoverage588 viewerObservedAt287 viewerObservationVerified287 viewerBroadcasterId288 kickTeamReference538 creatorRecordEligible292 editorialThumb551 editorialWebhook552'.split(' ');
 const entries=frame.entries.map(r=>Object.fromEntries(fields.filter(k=>r[k]!=null).map(k=>[k,r[k]])));
 return {status:data.status,checkedAt:data.checkedAt,homeConnected:data.homeConnected,serverVersion:data.serverVersion,snapshotAt:data.snapshotAt,serverInfo:data.serverInfo,frames:{[service]:{home:frame.home,status:frame.status,stale:frame.stale,fetchedAt:frame.fetchedAt,...(frame.nicoRecentFallback221===true?{nicoRecentFallback221:true}:{}),...(service==='nico'&&frame.independentEvents625?{independentEvents625:frame.independentEvents625}:{}),entries}}};
}
// The badge join uses the same validated feeds as the complete event page.
// Limit the transferred standings to public IDs on the ranking, never history.
function rankingBrief(official,news,ids){
 const pick=rows=>Array.isArray(rows)?rows.filter(r=>ids.has(String(r?.userId))):[];
 const feed=news?.eventNews||{},roster=news?.liveRoster338;
 return {
  official:{status:official?.status,events:(official?.events||[]).map(e=>({key:e.key,status:e.status,scoreScope:e.scoreScope,fetchedAt:e.fetchedAt,checkedAt:e.checkedAt,period:e.period,active:e.active,final:e.final,finalConfirmed:e.finalConfirmed,lifecycle164:e.lifecycle164,start:e.start,end:e.end,stale:e.stale,rows:pick(e.rows)}))},
  news:{status:news?.status,checkedAt:news?.checkedAt,
   liveRoster338:roster&&{...roster,ids:roster.ids.filter(id=>ids.has(id))},
   rows:pick(news?.rows).filter(r=>r.eventRanks?.length).map(({id,userId,eventRanks})=>({id,userId,eventRanks})),
   eventNews:{events:feed.events,endedKeys:feed.endedKeys,standings:pick(feed.standings),latestStandings:pick(feed.latestStandings)}}
 };
}
// The shared snapshot contains raw counters. Score a copy for the web
// ranking only, leaving legacy consumers and stored data untouched.
function rankedBackup(data,service,now=Date.now()){
 const out={};
 for(const kind of ['nico','kick']){
  if(service&&kind!==service)continue;
  const frame=data?.[kind];
  if(frame?.status!=='ok'||!Array.isArray(frame.entries)||frame.entries.length>150)continue;
  const rows=frame.entries.some(r=>Number.isFinite(r.overallScore))?frame.entries:scoreOverall(frame.entries,kind,now).entries;
  const entries=rows.map(({scoreBreakdown,scoreContributions,thumbnailCandidates,recentRankHistory,programThumbnails,...r})=>r);
  out[kind]={status:'ok',fetchedAt:frame.fetchedAt,stale:frame.stale,fromSnapshot:true,entries};
 }
 return out;
}
async function rankingBriefResponse(request,ctx){
 if(request.method!=='GET')return json({status:'error'},405);
 const input=new URL(request.url).searchParams.get('ids')||'';
 if(!/^[1-9]\d{0,14}(,[1-9]\d{0,14}){0,149}$/.test(input))return json({status:'error'},400);
 const read=async fn=>{try{return await (await fn(request,ctx)).json();}catch{return null;}};
 const [official,news]=await Promise.all([read(cfGiftEvents121),read(cfGiftNews180)]);
 return json(rankingBrief(official,news,new Set(input.split(','))),200,'no-store');
}

async function recordKickObservations288(ctx,env,observations){
 if(HOME_ARCHIVE_PRIMARY308)return;
 const ns=ctx.exports.RankingLiveHub,hub=ns.get(ns.idFromName("kick-observations-v1"));
 const res=await hub.fetch("https://internal/kick-observations",{method:"POST",body:JSON.stringify(observations)});if(!res.ok)return;
 const d=await res.json().catch(()=>null),checks=(Array.isArray(d?.checks)?d.checks:[]).slice(0,3);if(!checks.length)return;
 const access=await kickToken(env),url=new URL("https://api.kick.com/public/v1/channels");for(const c of checks)if(/^[a-z0-9_-]{1,40}$/.test(c.id))url.searchParams.append("slug",c.id);
 const data=JSON.parse(await fetchBounded(url,{headers:{authorization:"Bearer "+access,accept:"application/json"}},1024*1024)),checkedAt=Date.now(),verified=[];
 for(const c of checks){const x=(data?.data||[]).find(r=>r.slug===c.id);if(x?.stream?.is_live===false&&Number.isSafeInteger(x.broadcaster_user_id)&&x.broadcaster_user_id>0)verified.push({key:c.key,id:c.id,lastAt:c.lastAt,checkedAt,broadcaster:x.broadcaster_user_id,offline:true});}
 if(verified.length)await hub.fetch("https://internal/kick-raid-departures",{method:"POST",body:JSON.stringify(verified)});
}
const homeRankGate780=makeSnapshotGate780({leaseMs:20000,waitSteps:[100,200,400,800,1200,1800,2500,4500]});
async function enhancedHomeRanking(request,ctx,env){
 if(request.method!=="GET")return json({status:"error"},405);
 // Opt-in conditional transfer: legacy applications still receive ordinary JSON.
 async function deliver(data){
  // Only browser consumers which explicitly opt in may receive held frames.
  // Scheduled archive/AI readers must continue seeing an unavailable result.
  data=kickFrameNames720(browserOnlyContinuity691(data,request.headers.get("x-ranking-conditional")==="1"));
  // A held edge snapshot may still contain obsolete reference-only Kick profile totals.
  // Current official follower profiles are acquired separately by /api/kick-followers.
  const kick=data.frames?.kick;
  if(Array.isArray(kick?.entries)&&kick.entries.some(r=>Object.hasOwn(r,'followers')||Object.hasOwn(r,'followersAt')||Object.hasOwn(r,'kickFollowers161'))){
   data={...data,frames:{...data.frames,kick:{...kick,entries:kick.entries.map(({followers,followersAt,kickFollowers161,...row})=>row)}}};
  }
  const lite=new URL(request.url).searchParams.get('lite');
  if(lite==='nico'||lite==='kick')data=rankingLite(data,lite);
  if(data.status!=="ok"||request.headers.get("x-ranking-conditional")!=="1")return json(data);
  try{
   const {checkedAt,...snapshot}=data;
   const bytes=new TextEncoder().encode(JSON.stringify(snapshot));
   const digest=await crypto.subtle.digest("SHA-256",bytes);
   const tag='W/"'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("")+'"';
   const headers={"cache-control":"no-store","etag":tag,"x-ranking-checked-at":String(checkedAt),"x-content-type-options":"nosniff"};
   if(request.headers.get("if-none-match")===tag)return new Response(null,{status:304,headers});
   return new Response(JSON.stringify(data),{headers:{...headers,"content-type":"application/json; charset=utf-8"}});
  }catch{return json(data);}
 }
 const key=new Request(new URL("/__cache/home-ranking-data-r232",request.url));
 // Keep the edge snapshot for at most 15 minutes, but revalidate on the original
 // 8s/3s cadence. A failed refresh never promotes stored counts to live counts.
 let previous=null;
 try{const cached=await caches.default.match(key);if(cached){const saved=await cached.json(),now=Date.now(),age=now-saved?.checkedAt,ttl=saved?.status==="ok"||saved?.status==="partial"?8000:3000;if(Number.isFinite(age)&&age>=0){previous=cachedContinuity691(saved,now);if(age<ttl&&previous)return deliver(previous);}}}catch{}
 const shared=await homeRankGate780({previous,usable:s=>{const age=Date.now()-s?.checkedAt,ttl=s?.status==="ok"||s?.status==="partial"?8000:3000;return Number.isFinite(age)&&age>=0&&age<ttl&&!!cachedContinuity691(s,Date.now());},fallback:prior=>{const now=Date.now(),held=mergeContinuity691({status:"unavailable",frames:{}},cachedContinuity691(prior,now),now);return {...held,checkedAt:Number.isFinite(prior?.checkedAt)?prior.checkedAt:now};},refresh:async(prior)=>{
 let result={status:"unavailable",frames:{},checkedAt:Date.now()};
 try{
  const response=await fetch(HOME_RANKING_ORIGIN+"/api/rankings/compact",{headers:{accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(12000)});
  if(!response.ok||!response.body||!/^application\/json/i.test(response.headers.get("content-type")||"")){await response.body?.cancel();throw Error("home response");}
  // The compact home snapshot includes accumulated event standings. Allow up to
  // 4 MiB on this fixed first-party route only; continue returning the bounded
  // ranking projection and sharing the existing short edge cache.
  const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,raw="";
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4*1024*1024){await reader.cancel();throw Error("home size");}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
  const home=JSON.parse(raw),direct=directHomeWebhook(home);result=enhancedHomeFrames(home,Date.now(),true)||result;if(result.status==="ok"||result.status==="partial"){result.serverVersion=home.mode;result.serverInfo={version:home.mode,updatedAt:home.updatedAt,nico:{count:result.frames.nico?.entries?.length??null,stale:result.frames.nico?.stale??true,fetchedAt:result.frames.nico?.fetchedAt??null},kick:{count:result.frames.kick?.entries?.length??null,stale:result.frames.kick?.stale??true,fetchedAt:result.frames.kick?.fetchedAt??null},archiveReady:home.homeArchive308?.ready===true,archiveMigrationComplete:home.homeArchive308?.migrationComplete===true,monitor:publicMonitor312(home.homeArchive308?.monitor312),rankingAcquisition325:safeHomeAcquisition325(home.rankingAcquisition325),compression325:safeHomeCompression325(home.homeArchive308?.compression323),recovery:publicRecoveryStatus315(home.homeArchive308?.recovery315)};}
  if(result.frames?.kick){result.frames.kick.webhookMode=direct?"home":cloudflareOwnsKickWebhook(env)?"cloudflare":"home-pending";}
  // Reuse the already-read official home snapshot. Scheduled newsroom refreshes also seed the shared history.
  if(ctx?.exports?.RankingLiveHub&&result.frames?.kick){const observations=kickObservationInput(result.frames.kick);if(observations.length)ctx.waitUntil(recordKickObservations288(ctx,env,observations).catch(()=>{}));}
  if(ctx?.exports?.RankingLiveHub&&typeof recordCreatorFrames292==='function'&&result.status==='ok')ctx.waitUntil(recordCreatorFrames292(ctx,result.frames).catch(()=>{}));

 }catch(e){if(ctx)ctx.waitUntil(cfRecordError191(ctx,request,'home-ranking',e));}
 // The last observation retains its actual fetchedAt; checkedAt only records
 // the failed attempt. Expired/invalid snapshots disappear even during outages.
 result=mergeContinuity691(result,prior,Date.now());
 try{await caches.default.put(key,json(result,200,result.status==="unavailable"?"public, max-age=3":"public, max-age=900"));}catch{}
 return result;}});
 return deliver(cachedContinuity691(shared,Date.now())||shared);
}

// Only bounded public telemetry, already carried by the shared home snapshot.
function publicMonitor312(raw,now=Date.now()){
 const goodTime=t=>Number.isSafeInteger(t)&&t>0&&t<=now+5000;
 const percent=n=>Number.isInteger(n)&&n>=0&&n<=100?n:null;
 const l=raw?.load,load=goodTime(l?.at)?{at:l.at,cpu:percent(l.cpu),memory:percent(l.memory)}:null;
 const history=(Array.isArray(raw?.history)?raw.history:[]).slice(0,40).filter(r=>goodTime(r?.at)&&goodTime(r.fetchedAt)&&['nico','kick'].includes(r.platform)&&['ok','stale'].includes(r.status)&&Number.isInteger(r.count)&&r.count>=0&&r.count<=(r.platform==='nico'?100:50)&&/^hybrid-v\d+\.\d+\.\d+$/.test(r.version||'')).map(r=>({platform:r.platform,at:r.at,fetchedAt:r.fetchedAt,count:r.count,status:r.status,version:r.version}));
 return {load,history};
}

function publicRecoveryStatus315(raw){
 if(!raw||!['recovering','checked'].includes(raw.status))return null;
 const count=k=>Number.isSafeInteger(raw[k])&&raw[k]>=0?raw[k]:null;
 return {status:raw.status,pending:count('pending'),checked:count('checked'),receipts:count('receipts'),totals:count('totals'),programs:count('programs'),partial:count('partial'),unavailable:count('unavailable'),pausedForLive:raw.pausedForLive===true};
}
const editorialCommentDue551=new Map();
function recordViewerEditorial551(ctx,d){if(EDITORIAL_PAUSED803)return;try{const now=Date.now(),sample=editorialCommentSample551(d,now);if(!sample)return;const key=sample.p+'|'+sample.id+'|'+sample.start;if((editorialCommentDue551.get(key)||0)>now)return;for(const [k,v] of editorialCommentDue551)if(v<=now)editorialCommentDue551.delete(k);if(editorialCommentDue551.size>=150)return;editorialCommentDue551.set(key,now+60000);ctx.waitUntil(deskHub(ctx).fetch('https://internal/editorial-comment-551',{method:'POST',body:JSON.stringify(sample)}).catch(()=>{}));}catch{}}
function deskHub(ctx){
 const ns=ctx.exports.RankingLiveHub;
 return ns.get(ns.idFromName("live-ai-desk-v1"));
}
function wireComments729(session){
 return reportComments(session,{fetchBounded,kickVerifiedIdentity,kickChatTime,readKickHistoryPage,publicNicoDetail,nicoFetchNoRedirect,watchStartRequest,activityFields,activityFrames,activityBytes,activityFeedUrl},{viewer:true});
}
async function refreshLiveDesk(env,ctx,snapshot292=null){
 const ns=ctx.exports.RankingLiveHub;
 await updateDesk(deskHub(ctx),env.AI,async()=>{
  const source=new Request("https://kanachin-app-collection.kanenao0224.workers.dev/api/home-ranking-data");
  let primary=snapshot292?.frames;
  if(!snapshot292)try{primary=(await (await enhancedHomeRanking(source,ctx,env)).json()).frames;}catch{}
  const data=sampleDesk(primary,null,Date.now());
  if(!data.kick||!data.nico){
   try{
    const res=await ns.get(ns.idFromName("shared-rankings-v1")).fetch("https://internal/rankings-snapshot?all=1");
    const backup=sampleDesk(null,rankedBackup(await res.json()),Date.now());
    return {...backup,...data};
   }catch{}
  }
  return data;
 });
}
async function liveReporterRequest(request,env,ctx){
 const isAgent=new URL(request.url).pathname==='/api/live-reporter-agent';
 let link='',agentToken;
 if(isAgent){
  const bearer=request.headers.get('authorization')?.match(/^Bearer (v2\..+)$/)?.[1];
  if(bearer){const opened=await openAgent321(bearer,env.KICK_ADMIN_PASSWORD);if(!opened)return adminResponse('{"error":"auth"}',401,{'content-type':'application/json'});link=opened.link;agentToken=opened.token;}
 }else{
  const supplied=request.headers.get('x-home-reporter-key')||'';
  if(supplied){if(!/^[a-f0-9]{64}$/.test(supplied)||!await kickAdminAuthorized(request,env))return adminResponse('{"error":"auth"}',401,{'content-type':'application/json'});link=supplied;}
 }
 const io={
  html:reportHtml,ai:env.AI,reply:adminResponse,agentToken,authorized:()=>kickAdminAuthorized(request,env),
  list:async()=>{
   const source=new Request(new URL('/api/home-ranking-data',request.url));
   const snapshot=await (await enhancedHomeRanking(source,null,env)).json(); // reporter reads existing home snapshot; do not enqueue redundant archive work
   const now=Date.now(),frames={...snapshot.frames};
   const missing=['nico','kick'].filter(p=>{
    const f=frames[p],age=now-Date.parse(f?.fetchedAt);
    return f?.status!=='ok'||f.stale||!Number.isFinite(age)||age>180000;
   });
   if(missing.length)try{
    const ns=ctx.exports.RankingLiveHub;
    const res=await ns.get(ns.idFromName("shared-rankings-v1")).fetch("https://internal/rankings-snapshot?all=1");
    const fallback=rankedBackup(await res.json());
    for(const p of missing)frames[p]=fallback[p];
   }catch{}
   return reportSessions(frames,now);
  },
  store:(action,payload)=>relayReporter320(HOME_RANKING_ORIGIN,link||env.KICK_CLIENT_SECRET,action,payload),
  comments:session=>reportComments(session,{fetchBounded,kickVerifiedIdentity,kickChatTime,readKickHistoryPage,
   publicNicoDetail,nicoFetchNoRedirect,watchStartRequest,activityFields,activityFrames,activityBytes,activityFeedUrl})
 };
 const handler=isAgent?agentRoute:reportRoute;
 try{
  const r=await handler(request,io);
  if(!isAgent&&link&&request.method==='POST'&&r.ok){const d=await r.clone().json();if(d.token)return adminResponse(JSON.stringify({...d,token:await sealAgent321(d.token,link,env.KICK_ADMIN_PASSWORD)}),200,{'content-type':'application/json'});}
  return r;
 }catch(e){return adminResponse(JSON.stringify({error:e.message==='homekey'?'homekey':'storage'}),503,{'content-type':'application/json'});}
}
async function liveDeskResponse(request,env,ctx){
 if(request.method!=="GET")return new Response(null,{status:405,headers:{allow:"GET"}});
 const url=new URL(request.url),key=new Request(new URL(EDITORIAL_PAUSED803?"/__cache/live-ai-desk-paused803":"/__cache/live-ai-desk-v323",url.origin));
 try{const cached=await caches.default.match(key);if(cached)return cached;}catch{}
 // Home is the primary reporter store. Its public endpoint returns only
 // published articles; Cloudflare desk failure cannot block them.
 const homePromise=EDITORIAL_PAUSED803?Promise.resolve({rows:[],paused:true}):(async()=>{
  try{const d=JSON.parse(await fetchBounded(HOME_RANKING_ORIGIN+reporterPublic321,{headers:{accept:'application/json'}},2097152));if(!Array.isArray(d))return {error:'format'};return {rows:d};}
  catch(e){const code=/^HTTP (\d{3})$/.exec(e.message||'')?.[1];return {error:code?'http-'+code:'connection'};}
 })();
 const deskPromise=Promise.race([
  (async()=>{try{const r=await deskHub(ctx).fetch("https://internal/desk-read");if(!r.ok)return null;const d=await r.json();return d&&typeof d==='object'&&['ok','waiting'].includes(d.status)?d:null;}catch{return null;}})(),
  new Promise(resolve=>setTimeout(()=>resolve(null),2500))
 ]);
 const [home,desk]=await Promise.all([homePromise,deskPromise]);
 if(!home.rows&&!desk)return json({status:'unavailable',reportStorage:'unavailable',reportError:home.error},503,'no-store');
 const d={...(desk||{status:'waiting',plans:{},changes:{}}),reports:(home.rows||[]).filter(x=>publicEvidence520(x,Date.now())),reportStorage:home.rows?'home':'unavailable',...(home.error?{reportError:home.error}:{})};
 if(desk&&url.hostname==="kanachin-app-collection.kanenao0224.workers.dev"&&(!d.at||Date.now()-d.at>240000))try{ctx.waitUntil(refreshLiveDesk(env,ctx).catch(()=>{}));}catch{}
 if(env.NEWSROOM_PAUSED==="1")delete d.autoNews729;
 const response=json(pauseDeskPayload803(d),200,"public, max-age=15");
 try{ctx.waitUntil(caches.default.put(key,response.clone()).catch(()=>{}));}catch{}
 return response;
}

const HOME_ARCHIVE_PRIMARY308=true;
// Listener totals can take longer following a home server restart/disk backlog.
// Keep the existing bounded relay/cache and coalesce identical requests.
const listenerRelayPending411=new Map();
function listenerRelayTimeout411(path){return path==='listener-gifts'||path==='listener-gifts-detail'?20000:(path==='nico-annual-support'||path==='annual-ranking')?12000:7000;}
async function listenerHomeRelay411(request,path,params){
 const key=new URL(request.url).origin+'|'+path+'|'+params.toString();
 if(!listenerRelayPending411.has(key)){
  if(listenerRelayPending411.size>=64)return null;
  const work=relayHomeArchive308(request,path,params).finally(()=>listenerRelayPending411.delete(key));
  listenerRelayPending411.set(key,work);
 }
 const result=await listenerRelayPending411.get(key);return result?.clone()||null;
}
const listenerPublicPending574=new Map();
async function listenerPublicFast574(request,q,ctx){
 const params=new URLSearchParams({platform:q.platform,...(Number.isSafeInteger(q.year)?{year:String(q.year)}:{days:String(q.days)}),sort:q.sort,page:String(q.page)}),key=new Request(new URL('/__cache/listener-public-574?'+params,new URL(request.url).origin)),now=Date.now(),annual=Number.isSafeInteger(q.year),missing={status:'unavailable',...q,...(annual?{featureReady:false}:{}),rows:[],complete:false};
 let prior=null;try{const hit=await caches.default.match(key);if(hit){const d=listenerGiftPublic375(await hit.json(),q,now);if(d.status==='ok'&&Number.isSafeInteger(d.checkedAt)&&d.checkedAt<=now+30000&&now-d.checkedAt<=(annual?15000:300000))prior=d;}}catch{}
 if(prior&&now-prior.checkedAt<=15000)return json(prior,200,'no-store');
 let work=listenerPublicPending574.get(key.url);if(!work&&listenerPublicPending574.size<64){work=(async()=>{const home=await listenerHomeRelay411(request,'listener-gifts',params);if(!home)return missing;try{const d=listenerGiftPublic375(await home.json(),q);if(d.status==='ok'&&Number.isSafeInteger(d.checkedAt)&&Date.now()-d.checkedAt<=300000)await caches.default.put(key,json(d,200,annual?'public,max-age=15':'public,max-age=300')).catch(()=>{});return d;}catch{return missing;}})().finally(()=>listenerPublicPending574.delete(key.url));listenerPublicPending574.set(key.url,work);}
 if(prior&&!annual){if(work)ctx?.waitUntil?.(work.catch(()=>{}));return json({...prior,status:'stale',nextPage:null},200,'no-store');}
 return json(work?await work:missing,200,'no-store');
}
async function relayHomeArchive308(request,path,params=new URL(request.url).searchParams){
 if(!HOME_ARCHIVE_PRIMARY308)return null;try{const target=homeArchiveUrl308(HOME_RANKING_ORIGIN,path,params),edge=new Request(new URL('/__cache/home-archive-308/'+path+target.search,new URL(request.url).origin));const hit=await caches.default.match(edge);if(hit)return new Response(hit.body,{status:200,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-ranking-storage':'home'}});const r=await fetch(target,{headers:{accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(listenerRelayTimeout411(path))});if(r.status===404){await r.body?.cancel();return null;}if(!r.ok||!r.body||!/^application\/json/i.test(r.headers.get('content-type')||'')){await r.body?.cancel();return null;}const reader=r.body.getReader(),decoder=new TextDecoder();let raw='',bytes=0;try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>4*1024*1024){await reader.cancel();return null;}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}const d=JSON.parse(raw);if(d.status!=='ok'&&d.status!=='waiting')return null;await caches.default.put(edge,json(d,200,'public,max-age=10')).catch(()=>{});return new Response(JSON.stringify(d),{status:200,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-ranking-storage':'home'}});}catch{return null;}}
async function legacyArchiveRoute308(request,ctx){const u=new URL(request.url),scope=u.searchParams.get('scope'),cursor=u.searchParams.get('after');if(request.method!=='GET')return json({status:'error'},405);if(!validLegacyCursor308(scope,cursor))return json({status:'error'},400);const cache=new Request(new URL('/__cache/frozen-public-archive-308/'+scope+(cursor?'?after='+encodeURIComponent(cursor):''),u.origin));try{const previous=await caches.default.match(cache);if(previous)return previous;const ns=ctx.exports.RankingLiveHub,target=new URL('https://internal/legacy-archive-308');target.searchParams.set('scope',scope);if(cursor)target.searchParams.set('after',cursor);const r=await ns.get(ns.idFromName(ARCHIVE_SCOPES308[scope][0])).fetch(target);if(!r.ok)throw Error('archive');const d=await r.json(),response=json(d,200,'public,max-age=86400');await caches.default.put(cache,response.clone()).catch(()=>{});return response;}catch{return json({status:'unavailable',rows:[]},503,'no-store');}}
async function statelessKickBridge308(request,env){
 if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)return null;
 const u=new URL(request.url),key=new Request(new URL('/__cache/stateless-kick-bridge-308',u.origin));try{const hit=await caches.default.match(key);if(hit)return await hit.json();const data=await kickRanking(env,50);if(data?.status==='error'||!Array.isArray(data?.entries)||!data.entries.length)return null;const frame={...data,status:'ok',entries:data.entries.slice(0,50),fromSnapshot:true,stale:false};await caches.default.put(key,json(frame,200,'public,max-age=45'));return frame;}catch{return null;}
}
// Emergency ranking: public official data only, no per-program enrichment or durable storage.
const emergencyFrameCache316=new Map();
async function emergencyOfficialFrame316(request,env,p){
 const origin=new URL(request.url).origin,key=new Request(origin+'/__cache/emergency-official-316/'+p);
 try{const hit=await caches.default.match(key);if(hit){const d=await hit.json();return d.status==='ok'?d:null;}}catch{}
 if(emergencyFrameCache316.has(p))return emergencyFrameCache316.get(p);
 const pending=(async()=>{
  let frame=null,ttl=30;
  try{
   let data;
   if(p==='kick'){
    if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)throw Error('official credentials unavailable');
    data=await kickRanking(env,50);
    if(data.source!=='Kick公式API')throw Error('not official');
   }else{
    const raw=await collectDirectNico(url=>fetchBounded(url,{headers:{accept:"text/html,application/json,application/rss+xml"}},2*1024*1024),10,3,0,10);
    if(raw.pause)ttl=Math.max(ttl,Math.ceil(raw.pause/1000));
    data={source:raw.source,fetchedAt:new Date().toISOString(),entries:raw.rows};
   }
   if(Array.isArray(data.entries)&&data.entries.length){
    const at=data.fetchedAt;
    const rows=data.entries.map(({id,title,name,startedAt,userId,channelId,providerKind,programKind,profileUrl,profilePicture,kickOfficialId,kickVerified,viewers,visitors,comments,gift,advertising,thumbnail,thumbnailVerified,url})=>({id,title,name,startedAt,userId,channelId,providerKind,programKind,profileUrl,profilePicture,kickOfficialId,kickVerified,viewers,visitors,comments,gift,advertising,thumbnail,thumbnailVerified,url}));
    frame={...rankedBackup({[p]:{status:'ok',fetchedAt:at,entries:rows,stale:false}},p)[p],simple316:true,source:data.source};
   }
  }catch(e){if([403,429].includes(e?.status)||/HTTP (?:403|429)/.test(e?.message||''))ttl=300;}
  try{await caches.default.put(key,json(frame||{status:'unavailable'},200,'public,max-age='+(frame?Math.max(60,ttl):ttl)));}catch{}
  return frame;
 })();
 emergencyFrameCache316.set(p,pending);
 try{return await pending;}finally{emergencyFrameCache316.delete(p);}
}
async function emergencyOfficialRanking316(request,env){
 const service=new URL(request.url).searchParams.get('service');
 const kinds=service===''||service===null?['nico','kick']:['nico','kick'].filter(p=>p===service);
 const result={};await Promise.all(kinds.map(async p=>{const f=await emergencyOfficialFrame316(request,env,p);if(f)result[p]=p==='kick'?kickRankingNames720(f):f;}));
 return json(result,200,'no-store');
}
function creatorGiftHub302(ctx){const ns=ctx.exports.RankingLiveHub;return ns.get(ns.idFromName('creator-gifts-302-nico'));}
async function recordCreatorGifts302(ctx,active,news,official){if(HOME_ARCHIVE_PRIMARY308)return;const batch=collectCreatorGifts302({active,news,official});if(!batch.meta.length&&!batch.support.length&&!batch.observations.length)return;batch.records=giftSummaryRecords304(batch);const r=await creatorGiftHub302(ctx).fetch('https://internal/creator-gifts-302',{method:'POST',body:JSON.stringify(batch)});if(!r.ok)throw Error('gift archive');}
async function creatorGiftsRoute302(request,ctx){
 const u=new URL(request.url),id=u.searchParams.get('id'),cursor=u.searchParams.get('before'),recordsBefore=u.searchParams.get('recordsBefore'),recordKind=u.searchParams.get('recordKind')||'gift';if(request.method!=='GET')return json({status:'error'},405);
 if(!validCreator292('nico',id)||cursor!==null&&!validGiftCursor302(id,cursor)||!validGiftKind304(recordKind)||recordsBefore!==null&&!validGiftDetailCursor304(id,recordsBefore,recordKind))return json({status:'error'},400);
 try{const hub=creatorGiftHub302(ctx),target=new URL('https://internal/creator-gifts-302');target.searchParams.set('id',id);if(cursor)target.searchParams.set('before',cursor);if(recordsBefore)target.searchParams.set('recordsBefore',recordsBefore);target.searchParams.set('recordKind',recordKind);let batch=null;
 if(!HOME_ARCHIVE_PRIMARY308&&!cursor&&!recordsBefore&&!u.searchParams.has('recordKind')){const safe=async f=>{try{const res=await f();return res.ok?await res.json():null;}catch{return null;}},req=path=>new Request(new URL(path,u.origin));const [active,news,official,daily]=await Promise.all([safe(()=>activeEventRanks266(req('/api/nico-active-event-rankings'))),safe(()=>cfGiftNews180(req('/api/nico-gift-news'),ctx)),safe(()=>cfGiftEvents121(req('/api/nico-gift-events'),ctx)),safe(()=>dailyHub293(ctx,'nico').fetch('https://internal/creator-daily?platform=nico&id='+id))]);batch=collectCreatorGifts302({active,news,official,daily,only:id});batch.records=[...giftSummaryRecords304(batch),...dailyGiftRecords304(daily,id)];const save=async b=>{if(b.meta.length||b.observations.length||b.support.length||b.records.length){const res=await hub.fetch('https://internal/creator-gifts-302',{method:'POST',body:JSON.stringify(b)});if(!res.ok)throw Error('gift write');}};await save(batch);
 // Backfill older daily pages, not just the latest 14 days. These are
 // historical observations, not new participation or confirmed final ranks.
 let previous=daily?.nextCursor;for(let i=0;previous&&i<20;i++){const d=await safe(()=>dailyHub293(ctx,'nico').fetch('https://internal/creator-daily?platform=nico&id='+id+'&before='+encodeURIComponent(previous)));if(!d?.rows?.length)break;const old=collectCreatorGifts302({daily:d,only:id});old.records=dailyGiftRecords304(d,id);await save(old);previous=d.nextCursor;}}
 const r=await hub.fetch(target);if(!r.ok)throw Error('gift read');const data=await r.json();return json({...data,...(batch?{recent:batch.recent,activeChecked:batch.activeChecked,newsChecked:batch.newsChecked}:{} )},200,'no-store');
 }catch{return json({status:'unavailable',rows:[]},503,'no-store');}
}
function dailyHub293(ctx,p){const ns=ctx.exports.RankingLiveHub;return ns.get(ns.idFromName('creator-daily-293-'+p));}
async function refreshCreatorDaily293(ctx,frames,env){
 if(HOME_ARCHIVE_PRIMARY308)return;
 // Cron and the first daily-page read share one global lease. Retry a failed/abandoned run, never double-record.
 const control=dailyHub293(ctx,'control'),lease=await (await control.fetch('https://internal/creator-daily-lease',{method:'POST'})).json();if(!lease.granted)return;
 const root='https://kanachin-app-collection.kanenao0224.workers.dev',req=path=>new Request(root+path),safe=async f=>{try{const r=await f();if(!r.ok)return null;return await r.json();}catch{return null;}};
 let base={nico:0,kick:0},extra={nico:0,kick:0},complete=false;
 const write=async(p,rows)=>{if(!rows.length)return 0;const res=await dailyHub293(ctx,p).fetch('https://internal/creator-daily?platform='+p,{method:'POST',body:JSON.stringify(rows)});if(!res.ok)throw Error('daily write');await res.json();return rows.length;};
 try{
  if(!frames&&env)frames=(await safe(()=>enhancedHomeRanking(req('/api/home-ranking-data'),ctx,env)))?.frames||{};
  frames=frames||{};
  // Persist independently verified ranking samples before any slow supplementary source.
  const first=await Promise.allSettled(['nico','kick'].map(async p=>{base[p]=await write(p,dailyRanks293(p,frames[p],{now:Date.now()}));}));
  const [news,active,kickGift,events,obs,followers]=await Promise.all([
   safe(()=>cfGiftNews180(req('/api/nico-gift-news'),ctx)),
   safe(()=>activeEventRanks266(req('/api/nico-active-event-rankings'))),
   safe(()=>cfKickGiftRelay146(req('/api/kick-gift-ranking'))),
   frames.kick?safe(()=>cfKickEvents143(req('/api/kick-events'))):null,
   frames.kick?safe(()=>{const ns=ctx.exports.RankingLiveHub;return ns.get(ns.idFromName('kick-observations-v1')).fetch('https://internal/kick-observations');}):null,
   frames.kick?safe(()=>dailyHub293(ctx,'kick').fetch('https://internal/creator-daily-followers')):null
  ]);
  const now=Date.now(),second=await Promise.allSettled(['nico','kick'].map(async p=>{const rows=dailyRanks293(p,frames[p],{now,news,activeEvents:active,kickGift,kickEvents:events,obs,followers:followers?.profiles||{}});extra[p]=await write(p,rows);}));
  try{await recordCreatorGifts302(ctx,active,news,await safe(()=>cfGiftEvents121(req('/api/nico-gift-events'),ctx)));}catch{}
  complete=base.nico>0&&base.kick>0&&first.every(r=>r.status==='fulfilled')&&second.every(r=>r.status==='fulfilled');
 }finally{try{await control.fetch('https://internal/creator-daily-finish',{method:'POST',body:JSON.stringify({leaseAt:lease.at,complete,base,extra})});}catch{}}
}
async function creatorDailyRoute293(request,ctx,env){const u=new URL(request.url),p=u.searchParams.get('platform'),id=u.searchParams.get('id'),cursor=u.searchParams.get('before');
 if(request.method!=='GET')return json({status:'error'},405);if(!validCreator292(p,id)||cursor!==null&&!validDailyCursor293(p,id,cursor))return json({status:'error'},400);
 try{const target=new URL('https://internal/creator-daily');target.searchParams.set('platform',p);target.searchParams.set('id',id);if(cursor)target.searchParams.set('before',cursor);const r=await dailyHub293(ctx,p).fetch(target);if(!r.ok)throw Error('daily');const data=await r.json();if(!HOME_ARCHIVE_PRIMARY308&&cursor===null&&!data.rows?.some(x=>x.date===jstDay293(Date.now())))ctx.waitUntil(refreshCreatorDaily293(ctx,null,env).catch(()=>{}));return json(data,200,'no-store');}catch{return json({status:'unavailable',rows:[]},503,'no-store');}
}
async function kickFollowerDailyRelay293(request,ctx){const response=await kickFollowersResponse(request,{read:fetchBounded,cache:caches.default,json});if(!HOME_ARCHIVE_PRIMARY308&&response.ok&&ctx?.exports?.RankingLiveHub){try{const d=await response.clone().json();if(d.status==='ok'&&d.profiles?.length)ctx.waitUntil(dailyHub293(ctx,'kick').fetch('https://internal/creator-daily-followers',{method:'POST',body:JSON.stringify(d.profiles)}).catch(()=>{}));}catch{}}return response;}
function creatorHub292(ctx,p){const ns=ctx.exports.RankingLiveHub;return ns.get(ns.idFromName('creator-records-292-'+p));}
async function creatorSearchRoute307(request,ctx){const u=new URL(request.url),p=u.searchParams.get('platform'),q=u.searchParams.get('q')||'',cursor=u.searchParams.get('after');if(request.method!=='GET')return json({status:'error'},405);if(!['nico','kick'].includes(p)||q.length>120||cursor!==null&&!validSearchCursor307(p,cursor))return json({status:'error'},400);try{const target=new URL('https://internal/creator-directory-307');target.searchParams.set('platform',p);target.searchParams.set('q',q);if(cursor)target.searchParams.set('after',cursor);const r=await creatorHub292(ctx,p).fetch(target);if(!r.ok)throw Error('directory');return json(await r.json(),200,'no-store');}catch{return json({status:'unavailable',rows:[]},503,'no-store');}}
async function recordCreatorFrames292(ctx,frames){
 if(HOME_ARCHIVE_PRIMARY308)return;
 await Promise.allSettled(['nico','kick'].map(async p=>{const rows=creatorObservation292(p,frames?.[p]);if(rows.length)await creatorHub292(ctx,p).fetch('https://internal/creator-records?platform='+p,{method:'POST',body:JSON.stringify(rows)});}));
}
async function creatorRecordsRoute292(request,ctx){
 const u=new URL(request.url),p=u.searchParams.get('platform'),id=u.searchParams.get('id'),cursor=u.searchParams.get('before');
 if(request.method!=='GET')return json({status:'error'},405);
 if(!validCreator292(p,id)||cursor!==null&&!validCreatorCursor292(p,id,cursor))return json({status:'error'},400);
 const target=new URL('https://internal/creator-records');target.searchParams.set('platform',p);target.searchParams.set('id',id);if(cursor)target.searchParams.set('before',cursor);
 try{const r=await creatorHub292(ctx,p).fetch(target);if(!r.ok)throw Error('archive');return json(await r.json(),200,'no-store');}catch{return json({status:'unavailable',rows:[]},503,'no-store');}
}
async function creatorInsightsRoute294(request,ctx){
 const u=new URL(request.url),p=u.searchParams.get('platform'),id=u.searchParams.get('id'),cursor=u.searchParams.get('before');
 if(request.method!=='GET')return json({status:'error'},405);if(p!=='kick'||!validCreator292(p,id)||cursor!==null&&!validArchiveCursor288(cursor))return json({status:'error'},400);
 try{const profile=await (await creatorHub292(ctx,'kick').fetch('https://internal/creator-records?platform=kick&id='+encodeURIComponent(id))).json(),latest=profile.rows?.slice().sort((a,b)=>b.lastSeen-a.lastSeen)[0],handle=profile.profile?.slug||(id[0]==='s'?id.slice(1):'');
  // Numeric channel identity must come from the stored actual creator record, never an unverified URL slug.
  if(!/^[a-z0-9_-]{1,40}$/.test(handle||''))return json({status:'waiting',session:null,raids:[],nextCursor:null},200,'no-store');
  const ns=ctx.exports.RankingLiveHub,target=new URL('https://internal/creator-kick-insights');target.searchParams.set('slug',handle);if(latest?.slug===handle&&latest.startedAt)target.searchParams.set('start',String(latest.startedAt));if(cursor)target.searchParams.set('before',cursor);
  const res=await ns.get(ns.idFromName('kick-observations-v1')).fetch(target);if(!res.ok)throw Error('insight');return json(await res.json(),200,'no-store');
 }catch{return json({status:'unavailable',session:null,raids:[],nextCursor:null},503,'no-store');}
}
async function joinOfficialRanks299(data,ctx,p,id,handle){
 if(p==='kick'&&data?.status==='ok'&&data.source==='Kick公式公開VOD一覧（公開中のみ）'&&/^u[1-9]\d{0,14}$/.test(id)&&data.name===handle){const named=kickNameRow720({id,slug:handle,name:data.name});if(named.kickNameReference720)data={...data,name:named.name,kickOriginalName:named.kickOriginalName,kickNameReference720:named.kickNameReference720};}
 if(data?.status!=='ok'||!Array.isArray(data.rows))return json(data||{status:'unavailable',rows:[]},200,'no-store');
 try{const params=new URLSearchParams({platform:p,id,slug:handle,programs:JSON.stringify(data.rows.map(r=>({program:r.program,startedAt:r.startedAt})))});
  const local=await relayHomeArchive308(new Request('https://kanachin-app-collection.kanenao0224.workers.dev/api/creator-official-history'),'creator-official-ranks',params);
  if(local){const matches=(await local.json()).matches||[],map=new Map(matches.map(x=>[x.program,x.ranking]));return json({...data,rankingStatus:'ok',rows:data.rows.map(r=>({...r,ranking:map.get(r.program)||null}))},200,'no-store');}
  const res=await creatorHub292(ctx,p).fetch('https://internal/creator-official-ranks-299',{method:'POST',body:JSON.stringify({platform:p,id,handle,rows:data.rows.map(r=>({program:r.program,startedAt:r.startedAt}))})});if(!res.ok)throw Error('archive');const matches=await res.json(),map=new Map(matches.map(x=>[x.program,x.ranking]));
 return json({...data,rankingStatus:'ok',rows:data.rows.map(r=>({...r,ranking:map.get(r.program)||null}))},200,'no-store');
 }catch{return json({...data,rankingStatus:'unavailable'},200,'no-store');}
}
async function creatorOfficialRoute292(request,ctx){
 const u=new URL(request.url),p=u.searchParams.get('platform'),id=u.searchParams.get('id'),handle=u.searchParams.get('slug')||'',raw=u.searchParams.get('offset')||'0',offset=Number(raw),mode=u.searchParams.get('mode')||'',reservedOnly=mode==='reserved',watchOnly=u.searchParams.get('view')==='watch'&&!reservedOnly,refreshWatch=watchOnly&&offset===0&&u.searchParams.get('refresh')==='1';
 if(request.method!=='GET')return json({status:'error'},405);
 if(mode&&(!reservedOnly||p!=='nico'||offset!==0)||!validCreator292(p,id)||!/^\d{1,5}$/.test(raw)||offset>10000||offset%20||p==='nico'&&handle!==''||p==='kick'&&(!/^[a-z0-9_-]{1,40}$/.test(handle)||offset!==0))return json({status:'error'},400);
 const reservedResponse=base=>base?.status==='ok'&&base.reserved587?.id===id&&Number.isSafeInteger(base.checkedAt)?json({status:'ok',...base.reserved587,checkedAt:base.checkedAt},200,'public,max-age=300'):json({status:'unavailable',id,rows:[],complete:false},200,'public,max-age=60');
 const cacheKey=new Request(new URL((p==='nico'?'/__cache/creator-official-587/':'/__cache/creator-official-399/')+p+'/'+id+'/'+handle+'/'+offset,u.origin));let previousWatch=null;try{const c=await caches.default.match(cacheKey);if(c){const cached=await c.json();if(watchOnly){if(cached?.status==='ok')previousWatch=cached;if(!refreshWatch||Number.isSafeInteger(cached.checkedAt)&&Date.now()-cached.checkedAt<60000)return json(cached,200,'no-store');}else return reservedOnly?reservedResponse(cached):joinOfficialRanks299(cached,ctx,p,id,handle);}}catch{}
 let data=null;try{
  if(p==='nico'){const h='https://live.nicovideo.jp/front/api/v2/user-broadcast-history?providerType='+(id[0]==='c'?'channel':'user')+'&isIncludeNonPublic=false&offset='+offset+'&limit=20&withTotalCount=true&providerId='+id.slice(1);const raw=await fetchBounded(h,{headers:{accept:'application/json','X-Frontend-Id':'9'}},3500000);data=nicoOfficialHistory292(JSON.parse(raw),id);}
  else{const raw=await fetchBounded('https://kick.com/'+handle+'/videos',{headers:{accept:'text/html','accept-language':'en'}},6000000);data=kickOfficialHistory292(raw,id,handle);}
 }catch{}
 if(!data&&watchOnly&&previousWatch)return json({...previousWatch,stale:true},200,'no-store');
 if(!data&&offset===0&&!reservedOnly&&!watchOnly){const params=new URLSearchParams({platform:p,id});const saved=await relayHomeArchive308(request,'creator-official-recovery',params);if(saved){const recovered=await saved.json();if(recovered?.status==='ok'&&Array.isArray(recovered.rows)&&recovered.rows.length)return joinOfficialRanks299(recovered,ctx,p,id,handle);}}
 const base=data?{status:'ok',...data,checkedAt:Date.now()}:{status:'unavailable',rows:[]};const result=json(base,200,data?'public,max-age=300':'public,max-age=60');try{await caches.default.put(cacheKey,result.clone());}catch{}return watchOnly?json(base,200,'no-store'):reservedOnly?reservedResponse(base):joinOfficialRanks299(base,ctx,p,id,handle);
}
// Manual Nico user programme selection: verify only the public programme page, not media.
async function publicViewerNicoSession357(id,origin,includeState774=false){
 if(!/^lv\d{5,15}$/.test(id))return null;
 const key=new Request(new URL('/__cache/viewer-public-session-451/'+id,origin));
 try{const hit=await caches.default.match(key);if(hit){const d=await hit.json();if(d?.id===id&&Date.now()-d.checkedAt>=0&&Date.now()-d.checkedAt<30000&&(!includeState774||Object.hasOwn(d,'programState774')))return includeState774&&d.programState774?(d.session?{...d.session,programState774:d.programState774}:d.programState774.state!=='live'?{p:'nico',id,programState774:d.programState774}:null):d.session||null;}}catch{}
 let session=null,identity611=null,programState774=null;try{const html=await fetchBounded('https://live.nicovideo.jp/watch/'+id,{headers:{accept:'text/html'}},3500000),observedAt=Date.now(),detail=publicNicoDetail(html,id,observedAt),start=Date.parse(detail?.startedAt);programState774=nicoProgramState774(html,id,observedAt);
  if(detail?.publicViewer&&Number.isSafeInteger(start)&&start>0&&start<=Date.now()){session={p:'nico',id,start,title:detail.title,providerKind:detail.providerKind,music:detail.music===true,...(detail.viewerMeta748?{viewerMeta748:detail.viewerMeta748}:{})};const end=Date.parse(detail.scheduledEndAt);if(Number.isSafeInteger(end)&&end>start&&end-start<=7*86400000)session.scheduledEnd=end;if(detail.statisticsEndpoint)identity611={id,start,endpoint:detail.statisticsEndpoint,verifiedAt:Date.now()};}
 }catch{}
 // Reuse a just-validated anonymous connection address within this request only. Do not cache it.
 try{await caches.default.put(key,json({id,checkedAt:Date.now(),session,programState774},200,'public,max-age=30'));}catch{}
 const result=identity611?{...session,nicoIdentity611:identity611}:session;return includeState774&&programState774?(result?{...result,programState774}:programState774.state!=='live'?{p:'nico',id,programState774}:null):result;
}
async function publicViewerKickSession422(id,origin,includeState774=false){
 if(!/^[a-z0-9_-]{1,40}$/.test(id))return null;
 const key=new Request(new URL('/__cache/viewer-public-kick-session-603/'+id,origin));
 try{const hit=await caches.default.match(key);if(hit){const d=await hit.json();if(d?.id===id&&Date.now()-d.checkedAt>=0&&Date.now()-d.checkedAt<10000&&(!includeState774||Object.hasOwn(d,'programState774')))return includeState774&&d.programState774?(d.session?{...d.session,programState774:d.programState774}:d.programState774.state!=='live'?{p:'kick',id,programState774:d.programState774}:null):d.session||null;}}catch{}
 let session=null,programState774=null;
 try{const data=JSON.parse(await fetchBounded('https://kick.com/api/v2/channels/'+encodeURIComponent(id),{headers:{accept:'application/json'}},1048576)),c=data?.data&&typeof data.data==='object'&&!Array.isArray(data.data)?data.data:data;
 programState774=kickProgramState774(c,id,Date.now());const live=c?.livestream,start=kickChatTime(live?.start_time??live?.created_at??live?.started_at);
 if(live&&c?.slug?.toLowerCase()===id&&live.is_live!==false&&c.is_live!==false&&Number.isSafeInteger(start)&&start>0&&start<=Date.now()){
  const identity=kickVerifiedIdentity(data,{id,startedAt:new Date(start).toISOString()}),observedAt=Date.now(),meta=kickViewerMeta748(c,id,start,observedAt);session={p:'kick',id,start,kickIdentity603:{...identity,verifiedAt:observedAt},...(meta?{viewerMeta748:meta}:{})};
 }}catch(e){if(/^HTTP 429\b/.test(String(e?.message)))throw Error('rate-limited');}
 try{await caches.default.put(key,json({id,checkedAt:Date.now(),session,programState774},200,'public,max-age=10'));}catch{}
 return includeState774&&programState774?(session?{...session,programState774}:programState774.state!=='live'?{p:'kick',id,programState774}:null):session;
}
export default {async scheduled(controller,env,ctx){try{const ns=ctx.exports.RankingLiveHub;const hub=ns.get(ns.idFromName("shared-rankings-v1"));const jobs=[...(!HOME_ARCHIVE_PRIMARY308?[cfGiftNews180(new Request("https://kanachin-app-collection.kanenao0224.workers.dev/api/nico-gift-news"),ctx),hub.fetch(new Request("https://internal/rankings-warm",{method:"POST"})),ns.get(ns.idFromName("nico-official-gift-events-v1")).fetch(new Request("https://internal/nico-official-gift-warm",{method:"POST"}))]:[])];if(!HOME_ARCHIVE_PRIMARY308)jobs.push((async()=>{const r=await cfGiftEvents121(new Request('https://kanachin-app-collection.kanenao0224.workers.dev/api/nico-gift-events'),ctx);if(r.ok)await recordCreatorGifts302(ctx,null,null,await r.json());})());jobs.push((async()=>{const r=await enhancedHomeRanking(new Request('https://kanachin-app-collection.kanenao0224.workers.dev/api/home-ranking-data'),ctx,env);const snapshot=await r.json();await Promise.allSettled([recordCreatorFrames292(ctx,snapshot.frames),refreshCreatorDaily293(ctx,snapshot.frames,env),refreshLiveDesk(env,ctx,snapshot),EDITORIAL_PAUSED803||env.NEWSROOM_PAUSED==="1"?null:refresh729(deskHub(ctx),snapshot.frames,{ai:env.AI,comments:wireComments729,history:cfThumbHistory175,backup:p=>emergencyOfficialFrame316(new Request('https://kanachin-app-collection.kanenao0224.workers.dev/api/home-ranking-data'),env,p)})]);})());if(!HOME_ARCHIVE_PRIMARY308&&cloudflareOwnsKickWebhook(env))jobs.push(hub.fetch(new Request("https://internal/home-gift-sync",{method:"POST"})));const eventNow=Date.now();if(eventNow>=WALK_START418&&eventNow<WALK_END418)jobs.push(routeFeed864(ctx,eventNow));if(eventNow>=FESTIVAL_START416&&eventNow<FESTIVAL_END416+60000)jobs.push(festivalOfficialPoll430(new Request('https://kanachin-app-collection.kanenao0224.workers.dev/api/nico-festival-2026-results'),eventNow,ctx));await Promise.allSettled(jobs);}catch{}},async fetch(request,env,ctx){
 const routed916=await (async()=>{
 const url=new URL(request.url),match=/^\/api\/rankings\/(nico|kick)$/.exec(url.pathname);
 if(pausedEditorialRoute803(url))return new Response(request.method==="HEAD"?null:"この機能は現在停止中です。通常のランキングをご利用ください。",{status:503,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});
 if(url.pathname==='/admin/tv-shared-chat'){if(request.method!=='GET'||!await kickAdminAuthorized(request,env))return adminResponse('<!doctype html><meta charset="utf-8"><p>管理者専用</p><a href="/admin">管理ログイン</a>',403,{'content-type':'text/html; charset=utf-8'});return adminResponse(sharedChatHomeAdminHtml770(),200,{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});}
 if(url.pathname.startsWith('/api/tv-shared-chat/'))return sharedChatHomeRequest770(request,{env,adminReady:adminSecretReady(env.KICK_ADMIN_PASSWORD),adminAuthorized:()=>kickAdminAuthorized(request,env),homeOrigin:HOME_RANKING_ORIGIN,readProof:async(origin,t)=>{const hit=await caches.default.match(new Request(origin+'/__cache/watch-creator-741/'+t.p+'/'+t.id));return hit?await hit.json():null;},readProgramProof:async(origin,t)=>{let best=null;for(const [key,stateOnly] of [[String(t.start),false],['auto',false],['',true]]){const path=stateOnly?'/__cache/viewer-program-state-812/'+t.p+'/'+t.program:'/__cache/viewer-comments-703/'+t.p+'/'+t.program+'/'+key,hit=await caches.default.match(new Request(origin+path));if(hit){const v=await hit.json();if(v.p===t.p&&v.id===t.program&&Number.isSafeInteger(v.checkedAt)&&(!best||v.checkedAt>best.checkedAt||v.checkedAt===best.checkedAt&&v.programState774?.state!=='live'))best={p:v.p,id:v.id,start:v.start,checkedAt:v.checkedAt,code:v.code,status:v.status,viewerMeta748:v.viewerMeta748,programState774:v.programState774,stateOnly};}}return best;}});
 if(url.pathname==="/admin/board-check")return boardDiagnostic673(request,{env,homeOrigin:HOME_RANKING_ORIGIN,adminReady:adminSecretReady(env.KICK_ADMIN_PASSWORD),adminAuthorized:()=>kickAdminAuthorized(request,env)});
 if(url.pathname==="/rankings/board"||url.pathname.startsWith("/rankings/board/")||url.pathname.startsWith("/api/board/")){const response=await boardDeployment643(request,{env,homeOrigin:HOME_RANKING_ORIGIN,html:boardHtml600,adminReady:adminSecretReady(env.KICK_ADMIN_PASSWORD),adminAuthorized:()=>kickAdminAuthorized(request,env)});if(response)return response;}

 if(url.pathname==="/api/live-reporter-agent"||url.pathname==="/admin/live-reporter"||url.pathname==="/admin/live-reporter/list")return EDITORIAL_PAUSED803?json({status:"paused",error:"paused"},503,"no-store"):liveReporterRequest(request,env,ctx);
 const adminTarget=adminRouteTarget(url.pathname,request.method);
 if(adminTarget){if(adminTarget.redirect)return adminResponse(null,303,{location:adminTarget.redirect});if(adminTarget.legacy)return adminResponse("管理者ページは /admin に移動しました。",404);return kickAdminRoute(request,env,adminTarget.path,ctx);}
 if(url.pathname.startsWith("/admin/"))return adminResponse("Not found",404);
 if(url.pathname==="/api/kick-gift-events")return kickGiftWebhook(request,env);
 if(url.pathname==='/rankings/kick-program-archive'){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});return new Response(request.method==='HEAD'?null:kickArchive496,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' https://web.kick.com; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});}
 if(url.pathname==='/api/kick-program-archive'){if(request.method!=='GET')return json({status:'error'},405);const page=Number(url.searchParams.get('page')||0),q=url.searchParams.get('q')||'';if(!Number.isSafeInteger(page)||page<0||page>2000||q.length>80)return json({status:'error'},400);try{const params=new URLSearchParams({page:String(page),q}),d=JSON.parse(await fetchBounded(HOME_RANKING_ORIGIN+'/api/kick-program-archive?'+params,{headers:{accept:'application/json'}},131072));if(d?.status!=='ok'||!Array.isArray(d.records)||d.records.length>60||!Number.isSafeInteger(d.total))throw Error();return json(d,200,'no-store');}catch{return json({status:'unavailable',records:[]},503,'no-store');}}
 if(url.pathname==='/api/watch-creator-live')return watchCreatorLive741(request,{read:fetchBounded,cache:caches.default,json,recent:async origin=>{
  const pages=[];for(let i=0;i<12;i+=3){const batch=await Promise.all([i,i+1,i+2].map(async page=>{try{const r=await caches.default.match(new Request(origin+'/__cache/nico-epg-564/live/'+page));return r?await r.json():null;}catch{return null;}}));pages.push(...batch.filter(Boolean));}
  if(!pages.some(d=>d.page===0&&Date.now()-d.checkedAt<90000)){try{pages.push(await(await nicoEpg408(new Request(origin+'/api/nico-epg?kind=live&page=0'),{read:fetchBounded,cache:caches.default,json})).json());}catch{}}
  return pages;
 }});
 if(url.pathname==='/api/nico-epg')return nicoEpg408(request,{read:fetchBounded,cache:caches.default,json});
 if(url.pathname==='/api/watch-kick-live')return kickWatchLive929(request,{cache:caches.default,json,parsePage:kickPage,nameRow:kickNameRow720,read:async target=>{if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)throw Error('HTTP 401');const access=await kickToken(env);return JSON.parse(await fetchBounded(target,{headers:{authorization:'Bearer '+access,accept:'application/json'}},MAX_BYTES));}});
 if(url.pathname==='/api/viewer-embed-status')return viewerEmbed355(request,{
  cache:caches.default,lookup:id=>publicViewerNicoSession357(id,url.origin),
  sessions:async()=>{const snapshot=await(await enhancedHomeRanking(new Request(new URL('/api/home-ranking-data',request.url)),null,env)).json();return reportSessions(snapshot.frames,Date.now());},
  metadata:async id=>JSON.parse(await fetchBounded('https://live2.nicovideo.jp/api/v2/programs/'+id+'/external.json?websocket=v2&cache_busting='+Date.now(),{headers:{accept:'application/json','X-Referer':new URL('/rankings/next',request.url).href,origin:'https://ext.live.nicovideo.jp'}},65536))
 });
 if(url.pathname==='/api/ai-broadcast-source'){
  if(EDITORIAL_PAUSED803||env.NEWSROOM_PAUSED==="1")return json({status:"paused"},503,"no-store");
  try{return await source729(request,env,deskHub(ctx),wireComments729);}catch{return new Response(null,{status:503});}
 }
 if(url.pathname==='/api/watch-presence')return watchPresenceRoute786(request,ctx);
 if(url.pathname==='/api/viewer-comments')return viewerComments353(request,{
  cache:caches.default,recordEvidence:d=>recordViewerEditorial551(ctx,d),lookup:(id,p)=>p==='kick'?publicViewerKickSession422(id,url.origin,true):publicViewerNicoSession357(id,url.origin,true),
  sessions:async()=>{const snapshot=await(await enhancedHomeRanking(new Request(new URL('/api/home-ranking-data',request.url)),null,env)).json();return reportSessions(snapshot.frames,Date.now());},
  comments:session=>reportComments(session,{fetchBounded,kickVerifiedIdentity,kickChatTime,readKickHistoryPage,publicNicoDetail,nicoFetchNoRedirect,watchStartRequest,activityFields,activityFrames,activityBytes,activityFeedUrl},{viewer:true})
 });
 if(url.pathname==="/api/nico-statistics")return url.searchParams.get("stream")==="1"&&request.method==="GET"?nicoStatisticsStream(request):nicoSupplementalStatistics(request);
 if(url.pathname==="/api/live-thumbnail")return liveThumbnail(request);
 if(url.pathname==="/api/live-profile"&&request.method==="GET")return resolveNicoProfile(request);
 if(url.pathname==='/api/gift-author-metadata')return giftAuthorRoute358(request,{
  cache:caches.default,
  history:async id=>JSON.parse(await fetchBounded('https://api.gift.nicovideo.jp/v3/contents/nage_agv/'+id+'/histories?limit=100',{headers:{accept:'application/json','X-Frontend-Id':'9','X-Frontend-Version':'1.2.32',origin:'https://gift.nicovideo.jp'}},1048576)),
  profile:async id=>{
   try{const data=JSON.parse(await fetchBounded('https://nvapi.nicovideo.jp/v1/users/'+id,{headers:{accept:'application/json','X-Frontend-Id':'6','X-Frontend-Version':'0','accept-language':'ja'}},262144));if(giftAuthorProfile358(data,id))return data;}catch{}
   return giftAuthorProfilePage359(await fetchBounded('https://www.nicovideo.jp/user/'+id,{headers:{accept:'text/html','accept-language':'ja'}},2500000),id);
  }
 });
 if(url.pathname==='/api/listener-gifts-detail'){const token=url.searchParams.get('token')||'',page=Number(url.searchParams.get('page')||'1');if(request.method!=='GET'||!/^[a-f0-9]{32}$/.test(token)||!Number.isSafeInteger(page)||page<1||page>10000)return json({status:'error',rows:[]},request.method==='GET'?400:405);const home=await listenerHomeRelay411(request,'listener-gifts-detail',new URLSearchParams({token,page:String(page)}));if(!home)return json({status:'unavailable',rows:[]},200,'no-store');try{return json(listenerGiftDetailPublic377(await home.json(),page),200,'no-store');}catch{return json({status:'unavailable',rows:[]},200,'no-store');}}
 if(url.pathname==='/api/annual-ranking'){const now=Date.now(),q=annualRankingQuery130(url.searchParams,now);if(request.method!=='GET'||!q)return json({status:'error',rows:[]},request.method==='GET'?400:405,'no-store');let d=null;try{const params=new URLSearchParams(Object.fromEntries(Object.entries(q).map(([k,v])=>[k,String(v)]))),r=await relayHomeArchive308(request,'annual-ranking',params);if(r)d=await r.json();}catch{}return json(annualRankingPublic130(d,q,now),200,'no-store');}
 if(url.pathname==='/api/nico-annual-support'){const raw=url.searchParams.get('year')||'',year=Number(raw),now=Date.now();if(request.method!=='GET'||url.searchParams.get('platform')!=='nico'||url.searchParams.getAll('year').length!==1||!/^\d{4}$/.test(raw)||!annualBounds627(year,now))return json({status:'error',rows:[]},request.method==='GET'?400:405,'no-store');let d=null;try{const r=await relayHomeArchive308(request,'nico-annual-support',new URLSearchParams({platform:'nico',year:String(year)}));if(r)d=await r.json();}catch{}return json(annualSupportPublic627(d,year,now),200,'no-store');}
 if(url.pathname==='/api/listener-gifts'){const q=listenerGiftQuery375(url);if(request.method!=='GET'||!q)return json({status:'error',rows:[]},request.method==='GET'?400:405);return listenerPublicFast574(request,q,ctx);}
 if(url.pathname==='/api/gift-usage'&&url.searchParams.has('summon')){const period=url.searchParams.get('period')||'',current=new Date(Date.now()+9*3600000).toISOString().slice(0,7);if(request.method!=='GET'||url.searchParams.get('platform')!=='nico'||url.searchParams.getAll('summon').length!==1||url.searchParams.get('summon')!=='1'||url.searchParams.getAll('period').length!==1||!(period==='all'||/^20\d{2}(?:-(?:0[1-9]|1[0-2]))?$/.test(period)&&period.slice(0,4)>='2007'&&period<=current))return json({status:'error',summonSchema:1},request.method==='GET'?400:405,'no-store');const params=new URLSearchParams({platform:'nico',summon:'1',period});const r=await relayHomeArchive308(request,'gift-usage',params);return r||json({status:'unavailable',summonSchema:1},200,'no-store');}
 if(['/api/gift-usage','/api/gift-usage-detail'].includes(url.pathname)){const platform=url.searchParams.get('platform'),detail=url.pathname.endsWith('-detail'),name=url.searchParams.get('name')||'',sort=url.searchParams.get('sort')||'count',page=Number(url.searchParams.get('page')||'1'),creatorPage=Number(url.searchParams.get('creatorPage')||'1'),programPage=Number(url.searchParams.get('programPage')||'1');if(request.method!=='GET'||!['nico','kick'].includes(platform)||(!detail&&!['count','points'].includes(sort))||detail&&(!name.trim()||name.length>100||/[\u0000-\u001f\u007f]/.test(name))||![page,creatorPage,programPage].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=10000))return json({status:'error',rows:[],recent:[]},400,'no-store');const params=new URLSearchParams(detail?{platform,name,creatorPage:String(creatorPage),programPage:String(programPage)}:{platform,sort,page:String(page)});const r=await relayHomeArchive308(request,detail?'gift-usage-detail':'gift-usage',params);return r||json({status:'unavailable',platform,rows:[],recent:[]},200,'no-store');}
 if(url.pathname==='/api/legacy-ranking-archive')return legacyArchiveRoute308(request,ctx);
 if(request.method==='GET'&&['/api/creator-search','/api/creator-records'].includes(url.pathname)&&url.searchParams.get('platform')==='kick'){
 const fetchDirectory=async(req)=>await relayHomeArchive308(req,url.pathname.slice(5))||(url.pathname==='/api/creator-search'?await creatorSearchRoute307(req,ctx):await creatorRecordsRoute292(req,ctx));
 const exactProfile=url.pathname==='/api/creator-search'&&!url.searchParams.has('after')?exactSisikuQuery838(url.searchParams.get('q')):null;
 const target=exactProfile?new URL(url):null;if(target)target.searchParams.set('q',exactProfile);
 // Exact known profile uses the same single archive request with canonical identity.
 const original=await fetchDirectory(target?new Request(target,request):request);if(!original.ok)return original;
 try{
  let d=await original.clone().json();
  if(exactProfile)d=sisikuSearchResult838(d);
  if(url.pathname==='/api/creator-records'&&!url.searchParams.has('before'))d=sisikuRecordsResult838(d,url.searchParams.get('id'));
  if(!exactProfile&&url.pathname==='/api/creator-search'&&d.status==='ok'&&d.platform==='kick'&&Array.isArray(d.rows)&&!d.rows.length&&!url.searchParams.has('after')){
   const alias=exactKickAlias720(url.searchParams.get('q'));if(alias){const target=new URL(url);target.searchParams.set('q','u'+alias.id);const other=await fetchDirectory(new Request(target,request));if(other.ok){const found=await other.json();if(found.status==='ok'&&found.platform==='kick'&&Array.isArray(found.rows)){const rows=found.rows.filter(row=>verifiedKickName720(row)?.id===alias.id);if(rows.length)d={...d,rows,displayAliasSearch720:true};}}}
  }
  const renamed=kickDirectoryNames720(d,'kick',url.searchParams.get('id'));const headers=new Headers(original.headers);headers.delete('content-length');return new Response(JSON.stringify(renamed),{status:original.status,headers});
 }catch{return original;}
}
 if(request.method==='GET'&&['/api/creator-search','/api/creator-records','/api/creator-daily','/api/creator-gifts','/api/creator-insights','/api/kick-raid-archive','/api/kick-growth-archive','/api/kick-viewer-rank-archive','/api/kick-viewer-observations'].includes(url.pathname)){const home=await relayHomeArchive308(request,url.pathname.slice(5));if(home)return home;}
 if(url.pathname==='/api/creator-search')return creatorSearchRoute307(request,ctx);
 if(url.pathname==='/api/creator-records')return creatorRecordsRoute292(request,ctx);
 if(url.pathname==='/api/creator-daily')return creatorDailyRoute293(request,ctx,env);
 if(url.pathname==='/api/creator-gifts')return creatorGiftsRoute302(request,ctx);
 if(url.pathname==='/api/creator-achievements'){
  const id=url.searchParams.get('id'),page=Number(url.searchParams.get('page')||'1');
  if(request.method!=='GET')return json({status:'error',rows:[]},405,'no-store');
  if(url.searchParams.get('platform')!=='nico'||!validAchievementUser321(id)||!validAchievementPage321(page))return json({status:'error',rows:[]},400,'no-store');
  const home=await relayHomeArchive308(request,'creator-achievements');if(home)return home;
  const key=new Request(new URL('/__cache/creator-achievements-321/'+id+'/'+page,url.origin));
  try{const hit=await caches.default.match(key);if(hit)return hit;}catch{}
  let data=null;try{data=await fetchNicoAchievements321(id,page);}catch{}
  const result=json(data?{...data,storage:'official-direct'}:{status:'unavailable',user:id,page,rows:[]},200,data?'public, max-age=300':'public, max-age=30');
  try{await caches.default.put(key,result.clone());}catch{}return result;
 }
 if(url.pathname==='/api/creator-insights')return creatorInsightsRoute294(request,ctx);
 if(url.pathname==='/api/kick-raid-commands'){if(request.method!=='GET')return json({status:'error',rows:[]},405,'no-store');const slug=url.searchParams.get('slug'),cursor=url.searchParams.get('before');if(slug!==null&&!/^[a-z0-9_-]{1,40}$/.test(slug)||cursor!==null&&(!cursor.startsWith(slug===null?'kick-command-319:':'kick-command-channel-319:'+slug+':')||!/^\d{13}:[a-f0-9]{64}$/.test(cursor.slice((slug===null?'kick-command-319:':'kick-command-channel-319:'+slug+':').length))))return json({status:'error',rows:[]},400,'no-store');return await relayHomeArchive308(request,'kick-raid-commands')||json({status:'unavailable',rows:[]},503,'no-store');}

 if(url.pathname==='/api/creator-official-history')return creatorOfficialRoute292(request,ctx);
 if(url.pathname==='/api/walking-event-chat-2026')return walkingChatRoute(request,ctx,caches.default);
 if(url.pathname==='/KANACHINTV/kick-walking-2026'||url.pathname==='/KANACHINTV/kick-walking-2026/'){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});try{const body=walkingTvCache753??(walkingTvCache753=watchPresenceHtml786(walkingTempChatHtml(walkingTvHtml753(walkingPage439))));return new Response(request.method==='HEAD'?null:body,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public,max-age=60','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline' 'self'; style-src 'unsafe-inline' 'self'; connect-src 'self' https://overpass-api.de/api/interpreter; img-src 'self' https://files.kick.com/images/user/ https://cyberjapandata.gsi.go.jp/xyz/pale/ https://tile.openstreetmap.org; frame-src https://player.kick.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});}catch{return Response.redirect(new URL('/rankings/kick-walking-2026',url),302);}}
 if(url.pathname==='/rankings/kick-walking-2026'){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});return new Response(request.method==='HEAD'?null:walkingTempChatHtml(walkingPage439),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public,max-age=60','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline' 'self'; style-src 'unsafe-inline' 'self'; connect-src 'self' https://overpass-api.de/api/interpreter; img-src 'self' https://kickers.tokyo https://cyberjapandata.gsi.go.jp https://www.google.com/maps/d/thumbnail https://files.kick.com/images/user/ https://tile.openstreetmap.org; frame-src https://www.google.com https://player.kick.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});}
 if(url.pathname==='/api/kick-walking-weather')return walkingWeather595(request);
 if(url.pathname==='/api/national-weather')return nationalWeather634(request);
 if(url.pathname==='/api/jma-earthquake')return jmaEarthquakeResponse622(request);
 if(url.pathname==='/api/kick-walking-live'){if(request.method!=='GET'||url.search)return json({status:'invalid',rows:[]},400,'no-store');const now=Date.now(),event=walkingFeed418(now),active=!['finished','canceled','stopped'].includes(event.latest?.stage);const result=await getWalkingLive724(request,{cache:caches.default,readCachedToken:()=>token&&typeof token.value==='string'&&token.expires>Date.now()+60000?token.value:null,readSupport:async()=>{const req=new Request(new URL('/api/watch-creator-live?platform=kick&id=gorori3737',request.url));const r=await watchCreatorLive741(req,{read:fetchBounded,cache:caches.default,json});return r.ok?await r.json():null;},active});return json(result,200,'no-store');}
 if(url.pathname==='/api/kick-walking-2026'){if(request.method!=='GET')return json({status:'error'},405);return json(await routeFeed864(ctx),200,'public,max-age=5');}
 if(url.pathname==='/api/nico-live-counts'){if(request.method!=='GET')return json({status:'error'},405);return json(await nicoCounts417(request),200,'public,max-age=10');}
 if(url.pathname==='/api/nico-festival-2026-results'){if(request.method!=='GET')return json({status:'error'},405);const now=Date.now();let feed=festivalFeed416(kouhakuSetlist404,now),broadcast=null,officialTextCheckedAt=null,officialTextStatus='scheduled',poll=null;
  if(now>=FESTIVAL_START416&&now<=FESTIVAL_END416+7200000){const [counts,t,p]=await Promise.all([festivalCounts437(request,now,ctx),festivalOfficialText418(request,now,ctx),festivalOfficialPoll430(request,now,ctx)]);poll=p;feed=augmentedFestivalFeed418(Date.now(),t,p);const event=counts?.entries?.find(r=>r.id===feed.id&&Math.abs(r.startedAt-feed.start)<=1000);broadcast=event?{state:'live',checkedAt:event.observedAt,visitors:event.visitors,comments:event.comments,source:counts.source}:t?.broadcast||null;officialTextCheckedAt=t?.checkedAt||null;officialTextStatus=t?.status||'unavailable';}const verifiedPending433={redPercent:57.6,whitePercent:42.4,winner:'red',at:Date.parse('2026-12-27T12:46:36.701+09:00')},verifiedPending434={redPercent:35.2,whitePercent:64.8,winner:'white',at:1798343858685};const pendingCandidates=[...new Map([...(poll?.pendingHistory||[]),poll?.pending,verifiedPending433,verifiedPending434].filter(x=>x&&x.at<=now+30000&&!feed.results.some(r=>r.redPercent===x.redPercent&&r.whitePercent===x.whitePercent&&Math.abs(r.confirmedAt-x.at)<120000)).map(x=>[x.at,x])).values()].sort((a,b)=>b.at-a.at).slice(0,25);const unassignedPoll=pendingCandidates[0]||null;return json({...feed,broadcast,officialTextCheckedAt,officialTextStatus,pollCoverageAt:poll?.cursor||null,pollStatus:poll?.status||'scheduled',pollLastAttempt:poll?.lastAttempt||null,pollError:poll?.errorStage||null,pollAnchorRound:poll?.lastRound??null,pollRoundBlocked:poll?.blocked===true,unassignedPoll,unassignedPolls:pendingCandidates,awardPolls:officialAwardPollResults462(poll),awardPollOpen:poll?.awardPollOpen||null},200,'public,max-age=3');}
 if(url.pathname==='/rankings/kouhaku-2026-setlist'){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});return new Response(request.method==='HEAD'?null:festivalPage448(kouhakuSetlist404,festivalFeed416(kouhakuSetlist404),'setlist'),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=60','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src https://img.nicoprofile.nimg.jp https://listing-thumbnail.live.nicovideo.jp; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});}
 if(url.pathname==='/rankings/nico-award-2026'||url.pathname==='/rankings/nico-gift-encyclopedia'){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});const award=url.pathname.endsWith('2026'),page=award?festivalPage448(combinedFestival413(awardNominationPage412(awardPageHtml412),kouhakuSetlist404),festivalFeed416(kouhakuSetlist404),'special'):nicoGiftEncyclopedia412;return new Response(request.method==='HEAD'?null:page,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=60','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src https://img.nicoprofile.nimg.jp https://ir.cdn.nimg.jp https://secure-dcdn.cdn.nimg.jp https://listing-thumbnail.live.nicovideo.jp; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});}
 if(url.pathname==='/rankings/thumb-history'){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});return new Response(request.method==='HEAD'?null:thumbHistoryPage324,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});}
 if(url.pathname==='/rankings/listener-gifts'){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});const target=new URL('/rankings/next',url.origin);target.searchParams.set('metric','listenerGift');target.searchParams.set('platform',url.searchParams.get('platform')==='kick'?'kick':'nico');return Response.redirect(target,302);}
 if(url.pathname==='/rankings/creator'||url.pathname==='/rankings/creator-search'){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});return new Response(request.method==='HEAD'?null:url.pathname==='/rankings/creator-search'?creatorSearchHtml307:creatorAwardPage389(creatorHtml292),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src https:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});}

 if(url.pathname==="/api/kickbans-reference"){if(request.method!=="GET"||url.search)return json({status:"error"},request.method!=="GET"?405:400);const d=await kickBansReference515.get();return json(d,d.status==="ok"?200:503,d.status==="ok"?"public, max-age=120":"no-store");}
 if(["/api/kick-raid-archive","/api/kick-growth-archive"].includes(url.pathname)){if(request.method!=="GET")return json({status:"error"},405);const growth=url.pathname==="/api/kick-growth-archive",cursor=url.searchParams.get("before");if(cursor!==null&&!(growth?validGrowthCursor289(cursor):validArchiveCursor288(cursor)))return json({status:"error"},400);const key=new Request(new URL("/__cache/kick-"+(growth?"growth":"raid")+"-archive-289"+(cursor?"?before="+encodeURIComponent(cursor):""),url.origin));try{const cached=await caches.default.match(key);if(cached)return cached;const hub=ctx.exports.RankingLiveHub,u=new URL("https://internal/kick-"+(growth?"growth":"raid")+"-archive");if(cursor)u.searchParams.set("before",cursor);const d=await (await hub.get(hub.idFromName("kick-observations-v1")).fetch(u.href)).json();const response=json(d,200,"public, max-age=15");ctx.waitUntil(caches.default.put(key,response.clone()).catch(()=>{}));return response;}catch{return json({status:"waiting",rows:[],nextCursor:null},200,"no-store");}}
 if(url.pathname==="/api/kick-viewer-rank-archive"){if(request.method!=="GET")return json({status:"error"},405);
 const query={creator:url.searchParams.get("creator"),start:url.searchParams.has("start")?Number(url.searchParams.get("start")):null,through:url.searchParams.has("through")?Number(url.searchParams.get("through")):null,before:url.searchParams.get("before")};
 if(!validViewerQuery297(query))return json({status:"error"},400);
 try{const hub=ctx.exports.RankingLiveHub,u=new URL("https://internal/kick-viewer-rank-archive");for(const [k,v] of Object.entries(query))if(v!==null)u.searchParams.set(k,String(v));const r=await hub.get(hub.idFromName("kick-observations-v1")).fetch(u);if(!r.ok)throw Error("archive");return json(await r.json(),200,"no-store");}catch{return json({status:"unavailable",rows:[]},503,"no-store");}}
 if(url.pathname==="/api/kick-viewer-observations"){if(request.method!=="GET")return json({status:"error"},405);const key=new Request(new URL("/__cache/kick-viewer-observations-290",url.origin));try{const cached=await caches.default.match(key);if(cached)return cached;const hub=ctx.exports.RankingLiveHub;const d=await (await hub.get(hub.idFromName("kick-observations-v1")).fetch("https://internal/kick-observations")).json();const response=json(d,200,"public, max-age=15");ctx.waitUntil(caches.default.put(key,response.clone()).catch(()=>{}));return response;}catch{return json({status:"waiting",tracks:[],events:[]},200,"no-store");}}
 if(url.pathname==="/api/kick-followers")return kickFollowerDailyRelay293(request,ctx);
 if(url.pathname==="/api/kick-team-rosters")return teamRosterResponse(request,{read:fetchBounded,cache:caches.default,json});
 if(url.pathname==="/api/creator-cross-links")return creatorCrossResponse552(request,{cache:caches.default,json,
  readCandidates:async()=>{const d=await(await teamRosterResponse(request,{read:fetchBounded,cache:caches.default,json,crossOnly552:true})).json();return d.sources||[];},
  nicoProfile:async id=>{const q=new Request(new URL('/api/nico-public-profiles?ids='+id,request.url));const d=await(await nicoPublicProfiles265(q)).json();return d.profiles?.[0];},
  kickProfile:async slug=>{const q=new Request(new URL('/api/kick-followers?ids='+slug,request.url));const d=await(await kickFollowersResponse(q,{read:fetchBounded,cache:caches.default,json,needAccountId552:true})).json();return d.profiles?.[0];}
 });

 if(url.pathname==="/api/nico-public-profiles")return nicoPublicProfiles265(request);
 if(url.pathname==="/api/home-ranking-thumbnail")return homeThumbnailResponse(request);
 if(url.pathname==="/api/home-kick-gifts"&&request.method==="GET"){if(!cloudflareOwnsKickWebhook(env))return json({status:"unavailable",reason:"home managed",entries:[]},200,"no-store");try{const ns=ctx.exports.RankingLiveHub;return await ns.get(ns.idFromName("shared-rankings-v1")).fetch("https://internal/home-gift-data");}catch{return json({status:"unavailable",entries:[]},503);}}
 if(url.pathname==="/api/nico-channel-icon")return cfChannelIconResponse121(request);
 if(url.pathname==="/api/thumb-history"||url.pathname==="/api/thumb-history-image")return cfThumbHistory175(request);if(url.pathname==="/api/kick-events")return cfKickEvents143(request);
 if(url.pathname==="/api/nico-campaign-details")return campaignDetails259(request);
 if(url.pathname==="/api/nico-event-cards")return url.searchParams.get("mode")==="notices"?nicoEventNoticeFeed590(request,ctx):publicEventCards257(request);
 if(url.pathname==="/api/nico-active-event-rankings"){const response=await activeEventRanks266(request);if(response.ok)ctx.waitUntil(response.clone().json().then(active=>recordCreatorGifts302(ctx,active,null,null)).catch(()=>{}));return response;}
 if(url.pathname==="/api/nico-gift-news")return cfGiftNews180(request,ctx);
 if(url.pathname==="/api/nico-gift-events"||url.pathname==="/api/home-nico-gift-events")return cfGiftEvents121(request,ctx);
 if(url.pathname==="/api/kick-gift-news"||url.pathname==="/api/kick-gift-ranking"){const response=await cfKickGiftRelay146(request);if(!response.ok)return response;try{const d=kickGiftNames720(await response.clone().json(),url.pathname.endsWith('-news'));const headers=new Headers(response.headers);headers.delete('content-length');return new Response(JSON.stringify(d),{status:response.status,headers});}catch{return response;}}
 if(url.pathname==="/api/live-ai-desk")return liveDeskResponse(request,env,ctx);
 if(url.pathname==="/api/live-ai-reviewed")return reviewedAiRoute(request,env,{readFrames:async()=>{const source=new Request(new URL("/api/home-ranking-data",request.url));const result=await enhancedHomeRanking(source,ctx,env);const data=await result.json();return data.status==="ok"?data.frames:null;}});
 if(url.pathname==="/api/ranking-audience")return rankingHeartbeatRoute(request,await rankingAnalyticsEnv(env));
 if(url.pathname==="/api/ranking-admin")return rankingAdminRoute(request,await rankingAnalyticsEnv(env),{authorize:()=>kickAdminAuthorized(request,env),readSource:async()=>{const result=await enhancedHomeRanking(new Request(new URL("/api/home-ranking-data",request.url)),ctx,env);return result.json();}});
 if(url.pathname==="/rankings/admin"){if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{allow:"GET, HEAD"}});if(!await kickAdminAuthorized(request,env))return adminResponse(null,303,{location:"/admin"});return adminResponse(null,303,{location:"/admin#ranking"});}
 if(url.pathname==="/api/ranking-brief")return rankingBriefResponse(request,ctx);
 if(url.pathname==="/api/home-ranking-data")return enhancedHomeRanking(request,ctx,env);
 if(url.pathname==="/api/home-ranking-status")return request.method==="GET"?json(await homeRankingStatus(request)):json({status:"error"},405);
 const legacyRetired622=legacyRedirect622(request);if(legacyRetired622)return legacyRetired622;
 if(url.pathname==="/home-ranking")return request.method==="GET"||request.method==="HEAD"?new Response(null,{status:302,headers:{location:"/api/ranking-page","cache-control":"no-store"}}):json({status:"error"},405);
 if(url.pathname==="/api/event-badge-sprite-325.webp"){if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{allow:"GET, HEAD"}});return new Response(request.method==="HEAD"?null:Uint8Array.from(atob("UklGRqoPAABXRUJQVlA4IJ4PAAAwPgCdASqMASQAPwFsp1ArJiMistv+cWAgCWwswD3AvQAcZ7u6CD6CJuoD7jgTzZ2x/+R60/KY6HvmA/aP9YPeP9Lv+D33beaf7ngtHUc8H/KyCvap9lUcrJH5d6gTs/lV6BHtz9k7+LUj8S+wB5f9+xQH8X7Q77WlUmf4U/n/t22ltFOHYbW3tdPeYhWwnyo0q/r4R49r9Q/slIdqk/hUH6hUTR0TAdyxjGP7xYs+qtCKuGLG88pEuJl0sKqCoe6FiOcyIBKlFac9lQiMbhyG05wjQtS2Bn73+XNrSW6K3H+g06QlGSQQA1TeHmQBP9r4fKiRvVE3lJUSahziLdYCNS/YwfeeooHLtQmwXH+of/kip3dRj+YjsQ78ltIDZBgl9A7zTAAtYdV779sykIlVe/dn+jf7jvqPm5GFuXeHWAkdPC8xQhWAz8SpVU2xEK7OaYsgFQcgUcinhcArkcVrpY9Q6izx3H2xh5G8+DaQHy/mH/fsvIDPlJctyO9+aJKzMiYqhiAlvsAobny6mgupKKlsTXEO0wraZvbYYDsD4WfjavM3WyQZDbzUdEP/Byhw3feEu5zk1a5Kmkjdv4fQuR9mJEVebL3GQhi5YjxAkrwZHo7EnZ9i+wK/8cYpdhmoWiKt5a6UomFsmM243HH4JOXtHDiBZf7MAAD+2NWGnEgCq7bXUe79avgrLk9wl2KFqzQv4CAnUpQCBN7pk1b7Fp10OfZns4d8ldbd0ZSLg8nD7cyK6cM2/yJo/hqJPoGarZIBLfCDUhZl7RKCMfvulKI5oPnfifWLbEfMtYA2gqKjXW43opQpFt+zFwh0SRpyAz6x5nKSJSDvrbmZ/gIlhUi6z4i9aeKcb3wgQ2a2S9fhddNh6lM1iHhuZBe0cyA5JAKEQUc/zpuP8ZymvVbRx2HSGt40NfFCVkoqOZ28/9BNVwUtZdtGO9CbX4dJHP4lmBeEdqOzkQJ+pu85eQaVi+Ue8EB84928QOyRpAHwvUeU9nYJ4ZThWGmPtnW2VtCIuJ9g37vXvQ+phmr84lsl2aw+Pajqkvy+TdIxwZGsbrR+Kxdn5e7ZLZQqYQQc68EOOOk/ECWrAzO/QhuxcwmQFt/vhV0qo+n4aBSUHqeuJ30bscPSRF4NlXpj9cwo+rdBl6FCa+Twe6tyjQ8y5BUVKf9EGz8E5GvSrF3pi33hW/5uE/W7OFFyYgFhwM4QcD1bnXCEpUOu56kvEDoHrAEf75/bd6JLi2zisoeAl8uxmHrk//CxtV2gVGCu/ueDYwUrHM6xzDLEDecGW7gM6QYWNLPUQ6Yyog8VhUfENzLnHAY2UhEYJz9ld/rdQOMRUmrgnmFOTqS2SPBj/qbwT+cq/iR7b19nFajlja96jCfbBnoSAphL6IkImS7LQCSKJmgrgu0SMuEASvVz4/eka8O1gCOZjF+hG2beDprunolAACDXh63vGvWD/7CRzTMrv31C4ob0G1xrWCGD1ezgmm6I5mY+aY6GvYpRWRTUCNMu/9C96ABSKdDXMjXBto9UpC61o4FReTF0ZhcKq9aHecXQ1Cv/77hMHGTyAchS14PWKvC+zuT5ysJHUsUVrwXVYAlgp737VDGYXLae1SLnSK+a56qObSNccNRvjP/0pGqWyls4X6zB9it79kp7zTmDAFD4IZZgp/VeGvz4+9gwXpdKztN6TK0EWuJbImTcprqanBTsFEzLPbJShw3jnkf0ZbwUv5WOIyicsJ00Kd/DJvlbZ4xT2ol8vy0TX5T05fp/H4sy1Bb2X4q40p3DDOIH9LibQwCCsedMMy8xOMf229e2hH7rw0OfLMofALtlzbYg6/oJ3KbM1l/tAprHnDbnUCKIFVp9rQflNXK3LCdGQ50+tVzJ3FB71CSyKKqIItDA/SdL8Byd61g2aFYN2wnAYpBjnzo8QQGjBUCMAkIeW7rYi0UL8nVu20wybVd121R/NlqgmZW/ywuC0NaFQBT0acg3ZSHQvb5c+dqusTkSetsQL149jUspVXwqTvJ3HGhuUgYIS+XPo/HE3gcEEA8KcXoOA1SY2RKqaHTd7PnekZA6Qi1FJ2Z+jG7LTYrgp35yfF69ALnABTqozo/Lnawkx1BCUz+fpBaTOAOZ7DR+OjuG73EmKwWhgJ+XgVCcNvNYlpNJEye7HrWtJ1ltumTynFeupaOR7J6U9sXttxPHGc6Mf9CxJE2OnsJo6DoWJOwAmc75r/JU+ADSqtMKBhGij/JVK20UfMXNtSmBLv6dWzSPYX6dlmRP5lADUTGTivmuYbdIllUnzmYLolyM0dwut1L34JYcT5BKe3wVzgOS6JzG3wNWPbF/QE4DXjw9HzlITIYybmN2q3CCYiWcvmDgBIASjKYOzTOebr5LDppr64Cv/V+T0+++qSuiDOJ9Z7iZOdUuXMqsCfBmYoXiKvb5WJylVzd8U1ieFtO/MEiBNNw62OrwcaRME+Kqwm/WYgjxVjoWjWoeHVJCw7qR5ZYn6khIypbLxLpyWVp6RnsZCJr1CaHJoP9KmMIx/MwqgD3xCTuc50C5+Oqn93NvmuuHIE68A79bgKggblEnXaNdLGec5Omuqt0Rsd0+IhTbe0zwEF6kr41UQjzt1ZlDxku1Ih57Uxuk9VQcUKAnCNiqsDdIosScH46Yxt7Q6fWFrfsT39+xgbENdtATgVyOPm/rAF0oTHOuw/PjAf/GM6rBG+wEs8cTgZDHmz+1Np8Xabu0iWjPa40bsVI1cxyFB5MbacmitsVxZm67Hrslm4Cj/4AHDzsA+LtMgiXkCVxO9QQPLvUJLUzX1/uYx2BDSxOZ/VL62ba1FdQ3J6okns+R3r45mDfsDA25j9nwVc8QbVz1kdSNAxkZq/L4R4HWH7deoil3BgTjyyb2mdKymLa+UwbetJFqnM0GUQ6haFvJmxs4fPngPt9YlbINRCSmq51JBb6NDONcWXPbPRhdS6fKAGyWUscyXeQmUponUNbk5RAVZ38iuWoEFk8/b3Tp/eY7/lAgp22LmVtIhwK9IFhlsK46wKsRsNjAmjy8pQn0yrwiYcmGvn04cfdSz7kb48LvDGFjtf7Uy3PAH0BLWwpUKOY4a1ehlyw7iZal6NtTpBK5ZzV+K8OpKvQc590yiLxcDJ3JrNdCOGNal6uvQy2FuUw0Iqv/cHoaa9sIdqvosDPpu8xpnVgGvbeG36NNCANvYFYC0fPYlrUest6goVIGXhlCxAFVKV3n1usgNtDjGbVW/z71CS1Ql/aFG9b+RQ5cMTgJe6GhPLjrtXjYhWZWGS9iNHc9RCQ15qgBExaQcicAxgQjbsc36BnaoSoaidoUAbbox5UrwqOXjQ17EQJGB6Ht48C0LJStjBxaADLesQnZDXpmoeAMGSMyCM2loyL7dyTQZPY6XJKBZ4C1vghuCgtKfMQ0GuzF9RonSHoCdsjWjh017Xloz2SQqkzi6Y8nLHFHHkWcwlluAEYsZMAFcSKzl4/aj8XaW0bdEWeG80BVzecBqkQqHVGFDnQMKHaVLGy2K8hU8843DIjcniEYyCUKx/2iPsFE4nhM7bGkB93K+7vtxUBFdnMpT6qH2QE7EuImj91NcdJO6pzaPN+wTEJpUwnSsZk+pD6b2yJtEX6TCYt3TsUehBvW59Ir1ghoUMvBnJ9ERfweqpY5RxVcbYd51ux7fY8thwUpn7Ta+O+aRy7Ja/Wk8P6aAnQeo4Gc3JVgYscsvHGeXqfcIYGU0F77QHePBtTmSdtclfof1TbDqoxPI18yMiMxK0QZi6/R9aZyv9By+ah3sL1+ykm1JeF0+Gzu/bguCe4JtH8oNSllq2f/lkjBKtrv049cpwQjqaAKt1wKsSEWkFGjVB9VSbmNlEDECRX3JSn1ET9QKg7FFt8w7quJ7FkyYqGStUL10Q2y029l8KTxx50K5s27dAbGu6VyZRQ7ruNjDvqShA9DVcy3/F8D6O+MqQr7G7mdEVEo9ecQhFQdqFvCVJDsfCMhifDP9L8Mn6P/mjRbAFT7MMl6uyVBewmHCe7zZkpocCVSWWdmchMvdD2+fO6VRUs3kWWvWbPm8jYFENfHI/cutB/E+sE/XuMo72ibS74etoXw2mBf1JE5SckPDBa+A6tN2rLIHVYxzsgzOsWIK5ThtbvDP+CDwudRai/HUE+Zb7hs+CSGmUMWJR4rrRanHLLI4WgwehdHQjq+jvonys6aQe4UsGvSaPEXpsFBHYVT7E0wp9+2L0ZbxUsMdkAbcMXaP9GMLg68HnOPYG+MhZRae8xO9cAVAEsVYWQk9lAO99K17ZjZN6csY7uddCgl4HyZ6OIdDhdN7wpYI/OvMhaflPekI7YegRLpWOgGbVrXiHujAlKvUGm+av9nRXwjlRSNtRCtvUlHyL9kvfpQnhM7fQmKLh6N/+V4oGy9O1uDIALNFAH+5W/zrSEQBY23+xmbphxg0bipFCoUTUPK0g/xeAkBB2Xqh2ycRYZEzR5Ggcmqc9rj8llthNeIf3Ri/z1UHLA+tPaPD5DYU0unGKGBA2rfObbKBEX86nJz50zZNANrO6jMC+xsLW+ztbN3uQDvQdCk85BvD3M/tA2yoLZkMoRG+oiz13PA9HkryZUKX9yhuvZ7ePpzcjL6jPbKjTOHqO9A0/GDKgTUxiQ/HknGH720BTTRuMUZHQBBD05nX0xCGwcfIDnykeATDzXOs8xceNeOtUR1TJKrpZfl7ZDfNqObNNLxiaaWNDCUMJQwlC/C9+VpD9Uxk0T7RIAwsyl4vpgyAAmGcFytjhY9xZnJXSx28R7cmd4ByoAqZ9dAfll7LzOW85wz78dm3zu/0Aq1iaJr1XjMSlSATiLjzTnv6GWVKT5YiPVlmj5Q2IncAVys541TI0VxxUKnQBYK1xiUNXgzgc5lMpdx+KPPKA5PyrPyQ8Z/AJFkxZMbGqZCXAYU3l8B02YzH7ojXrIQ8lm51n8qHPfALhevvjAxgkXb7Se+li9j5Yy9UmbSVGSKl5KhoNAqa2r9fxaWTOW/n1PxPCK10An7b5Y6buOkLtsDBhqB+3q3I8zi+JHqkyDQfKcz4S3Mh2UP9aaN8CfWkZgr9lZxIZ1Is4fpUCgWujbOL0QqzY7x0lgsBNU4bBONmW2NgF3WbpT9OHylHyF3yv6kSInzneNCckw43MHrw4dLSMk4vjymXTM/mU2Scuy3TpVf+KxOrjhVZpiX80QJqP5Q+ZHaixiOfi0fJ1yRQIvndSqPV7nWKHtIZRdmYBey2ZhkALEbqx5a4GmgOfqgNF/j6fhLMiCCGR7S7V4gDmvenbfh7QrOjGh+9FbzwARVvIa7uVeUrGsmFIoQ4AAAAA=="),c=>c.charCodeAt(0)),{headers:{"content-type":"image/webp","cache-control":"public, max-age=31536000, immutable","x-content-type-options":"nosniff"}});}
 if(url.pathname==="/api/ranking-release-status")return rankingReleaseStatus619(request,{bundledManifest:stableReleaseManifest619});
 if(url.pathname==="/api/ranking-ui-version"){if(request.method!=="GET"||url.search)return json({status:"error"},request.method!=="GET"?405:400,"no-store");const v=await rankingUiVersion565();return json({status:"ok",schema:1,version:v},200,"public, max-age=15");}
 if(url.pathname==="/api/health")return json({status:"ok",revision:SITE_REVISION,rankingPage:"/api/ranking-page",rankingPageReady:typeof rankingPageHtml==="string"&&rankingPageHtml.includes("ranking-title")});
 if(url.pathname==="/rankings/next/combined"||url.pathname==="/rankings/next/combined/"){if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{allow:"GET, HEAD"}});return new Response(request.method==="HEAD"?null:withRankingFailover907(legacyNotice622(combinedRanking581,{mode:"new",url})),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; script-src 'unsafe-inline' 'self'; worker-src 'self'; style-src 'unsafe-inline'; connect-src 'self' https://kane-nao.tail7d733c.ts.net; img-src 'self' https:; frame-src https://kane-nao.tail7d733c.ts.net; base-uri 'none'; form-action 'none'"}});}
 const oldWatch728=watchEntryRedirect729(url);
 if(oldWatch728){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});return new Response(null,{status:302,headers:{location:oldWatch728,'cache-control':'no-store'}});}
 const platformRanking541=rankingPathPlatform541(url);
 const mainRanking=["/rankings","/rankings/","/live-ranking","/live-ranking/","/api/ranking-page"].includes(url.pathname)&&!url.search;
 if(url.pathname==='/KANACHINTV/nico-player')return nicoNativeRoute934(request);
 if(url.pathname==='/KANACHINTV/multi'||url.pathname==='/KANACHINTV/multi/'){
  const headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'none'; media-src 'none'; frame-src https://player.kick.com https://ext.live.nicovideo.jp; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,allow:'GET, HEAD'}});
  return new Response(request.method==='HEAD'?null:watchPresenceHtml786(watchMultiHtml785()),{headers});
 }
 if(url.pathname==="/KANACHINTV"||url.pathname.startsWith("/KANACHINTV/creator/")||url.pathname.startsWith("/KANACHINTV/watch/user/")){
  const fixed=watchCreatorTarget741(url.pathname);if(url.pathname!=="/KANACHINTV"&&!fixed)return new Response("配信者ページのURLが無効です",{status:404});
  const selection=watchStandaloneTarget721(url.search),home=!fixed&&!selection.invalid&&!selection.id;
  const headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src https://files.kick.com https://web.kick.com https://img.nicoprofile.nimg.jp https://secure-dcdn.cdn.nimg.jp https://img.cdn.nimg.jp https://nicolive.cdn.nimg.jp https://*.dlive.nicovideo.jp; media-src 'none'; frame-src 'self' https://player.kick.com https://ext.live.nicovideo.jp; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,allow:'GET, HEAD'}});
  const chatReady935=sharedChatConfigured916(env,adminSecretReady(env.KICK_ADMIN_PASSWORD)),chatDirect935=chatReady935&&env.TV_SHARED_CHAT_DIRECT_ENABLED==='1'&&env.TV_SHARED_CHAT_PAUSED!=='1';
  if(!home&&chatReady935)headers['content-security-policy']=headers['content-security-policy'].replace("script-src 'unsafe-inline'","script-src 'unsafe-inline' 'self'");
  if(!home&&chatDirect935)headers['content-security-policy']=headers['content-security-policy'].replace("connect-src 'self';","connect-src 'self' https://kane-nao.tail7d733c.ts.net;");
  if(home)headers['content-security-policy']="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' https://files.kick.com https://images.kick.com https://cdn.kick.com https://content.kick.com https://img.nicoprofile.nimg.jp https://secure-dcdn.cdn.nimg.jp https://img.cdn.nimg.jp https://nicolive-img.cdn.nimg.jp https://nicolive.cdn.nimg.jp https://*.dlive.nicovideo.jp https://listing-thumbnail.live.nicovideo.jp; media-src 'none'; frame-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
  try{const page=watchPresenceHtml786(home?watchHomeHtml731():watchStandaloneHtml721(rankingV23Html,chatReady935?(chatDirect935?"direct":sharedChatBudgetReady924(env)?"auto":"paused"):"off"));return new Response(request.method==='HEAD'?null:page,{headers});}
  catch{return new Response(request.method==='HEAD'?null:'<!doctype html><html lang="ja"><meta charset="utf-8"><title>視聴ページ準備中</title><p>視聴専用ページを準備しています。</p><a href="/rankings/next">ランキングへ戻る</a>',{status:503,headers});}
 }
 if(url.pathname==="/rankings/next"||url.pathname==="/rankings/next.html"||platformRanking541||mainRanking){if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{allow:"GET, HEAD"}});return new Response(request.method==="HEAD"?null:withRankingFailover907(legacyNotice622(url.searchParams.get("lite")==="1"&&!platformRanking541?rankingAudienceHtml(rankingNextHtml,await rankingAnalyticsEnv(env),"next"):withRankingUiVersion565(rankingEntryHtml541(rankingAudienceHtml(festivalPage448(rankingV23Html,festivalFeed416(kouhakuSetlist404),"ranking"),await rankingAnalyticsEnv(env),"next"),url),await rankingUiVersion565()),{mode:"new",url})),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; script-src 'unsafe-inline' 'self'; worker-src 'self'; style-src 'unsafe-inline'; connect-src 'self' https://kane-nao.tail7d733c.ts.net https://api.kickbans.app wss://api.p2pquake.net; img-src 'self' https:; media-src 'self'; frame-src https://kane-nao.tail7d733c.ts.net https://player.kick.com https://ext.live.nicovideo.jp; base-uri 'none'; form-action 'none'"}});}
 if(isRankingPagePath(url.pathname)||(url.pathname==="/"&&url.searchParams.get("page")==="rankings")){const analytics=await rankingAnalyticsEnv(env);return rankingPageResponse(request,html=>rankingAudienceHtml(html,analytics,"legacy"));}
 if(url.pathname==="/"||url.pathname==="/index.html")return homePageResponse(request);
 if(url.pathname==="/api/ranking-fallback"&&request.method==="GET"){
  if(HOME_ARCHIVE_PRIMARY308)return emergencyOfficialRanking316(request,env);
  try{
   const ns=ctx.exports.RankingLiveHub;
   const result=await ns.get(ns.idFromName("shared-rankings-v1")).fetch("https://internal/rankings-snapshot?all=1");
   return json(rankedBackup(await result.json(),url.searchParams.get("service")));
  }catch{return json({status:"pending"});}
 }
 if(url.pathname==="/api/rankings-snapshot"&&request.method==="GET"&&HOME_ARCHIVE_PRIMARY308){const kick=await statelessKickBridge308(request,env);if(kick)return json({status:"ok",nico:null,kick:kickRankingNames720(kick)},200,"no-store");}
 if(["/api/nico-snapshot","/api/rankings-snapshot"].includes(url.pathname)&&request.method==="GET"){try{const ns=ctx.exports.RankingLiveHub;return await ns.get(ns.idFromName("shared-rankings-v1")).fetch("https://internal"+(url.pathname==="/api/nico-snapshot"?"/nico-snapshot":"/rankings-snapshot"));}catch{return json({status:"pending",entries:[]},200,"no-store");}}
 if(url.pathname==="/api/ranking-notices"&&request.method==="GET"){try{const ns=ctx.exports.RankingLiveHub;return await ns.get(ns.idFromName("shared-rankings-v1")).fetch("https://internal/ranking-notices");}catch{return json({status:"unavailable"},503,"no-store");}}
 if(url.pathname==="/api/rankings-live"){
  if(request.method!=="GET"||request.headers.get("Upgrade")?.toLowerCase()!=="websocket")return json({status:"error",message:"WebSocket接続のみ対応"},426);
  if(request.headers.get("Origin")!==url.origin)return json({status:"error",message:"同一サイトから接続してください"},403);
  try{const ns=ctx.exports.RankingLiveHub;return await ns.get(ns.idFromName("shared-rankings-v1")).fetch(request);}catch{return json({status:"error",message:"共有接続準備中・手動更新をご利用ください"},503);}
 }
 if(!match)return url.pathname.startsWith("/api/")?json({status:"error",message:"APIが見つかりません"},404):env.ASSETS.fetch(request);
 if(request.method!=="GET")return json({status:"error",message:"GETのみ対応"},405);
 const type=match[1];
 if(type==="kick"&&url.searchParams.get("stream")==="1")return kickRankingStream(request,env);
 const response=await rankingResponse(request,env,type);if(type!=='kick'||!response.ok)return response;try{const d=kickRankingNames720(await response.clone().json()),headers=new Headers(response.headers);headers.delete('content-length');return new Response(JSON.stringify(d),{status:response.status,headers});}catch{return response;}
 })();return withSiteCopyright916(request,routed916);
}};
function kickRankingNames720(d){return Array.isArray(d?.entries)?{...d,entries:d.entries.map(kickNameRow720),...(Array.isArray(d.extraPrograms)?{extraPrograms:d.extraPrograms.map(kickNameRow720)}:{})}:d;}
async function rankingResponse(request,env,type,emit=null,wide=false){
 const url=new URL(request.url),[key,backup]=rankingCacheKeys(url.origin,type).map(req=>wide?new Request(req.url+"&ai-roster=1"):req);
 async function previousRanking(){for(const candidate of [backup])try{const saved=await caches.default.match(candidate);if(saved){const data=await saved.json();const age=Date.now()-Date.parse(data.fetchedAt);if(data.entries?.length&&age>=0&&age<=900000)return json({...data,stale:true},200);}}catch{}return null;}
 try{const cached=await caches.default.match(key);if(cached)return cached;}catch{}
 try{
  const count=wide?(type==="nico"?100:50):10;
  let data=type==="nico"?await nicoRanking(url.origin,count):await kickRanking(env,count).catch(e=>publicKickRanking("Kick公式API: "+diagnostic(e),count));
  const extra=wide?extraPrograms(data,type):[];
  if(wide&&Array.isArray(data.entries))data.entries=data.entries.slice(0,10);
  if(type==="kick"&&(!data.status||data.status==="ok")){if(emit)emit({status:"ok",...data});data=await enrichKickPublicMetrics(data,url.origin,env,emit);}
  if(extra.length)data.extraPrograms=extra;
  const ok=!data.status||data.status==="ok";
  if(!ok){const previous=await previousRanking();if(previous)return previous;}
  const response=json(ok?{status:"ok",...data}:data,data.status==="error"?502:200,ok?"public, max-age=10":"no-store");
  if(ok){try{await caches.default.put(key,response.clone());if(data.entries?.length&&!data.fallback)await caches.default.put(backup,json({status:"ok",...data},200,"public, max-age=900"));}catch{}}
  return response;
 }catch(e){const previous=await previousRanking();if(previous)return previous;return json({status:"error",message:(type==="nico"?"ニコ生":"Kick")+"取得失敗: "+diagnostic(e),entries:[]},502);}
}
function kickRankingStream(request,env,wide=false){
 const encoder=new TextEncoder();let closed=false;
 const body=new ReadableStream({
  start(controller){
   const emit=value=>{if(!closed)controller.enqueue(encoder.encode(JSON.stringify(value)+"\n"));};
   // Do not return the pending collection promise from start: allow early frames to be read.
   (async()=>{try{const result=await rankingResponse(request,env,"kick",emit,wide);emit({...await result.json(),done:true});}
    catch{try{emit({status:"error",message:"Kickランキング通信失敗",done:true});}catch{}}
    finally{if(!closed){closed=true;controller.close();}}})();
  },
  cancel(){closed=true;}
 });
 return new Response(body,{headers:{"content-type":"application/x-ndjson; charset=utf-8","cache-control":"no-store, no-transform","x-content-type-options":"nosniff"}});
}

const LIVE_INTERVAL=60000,RANKINGS_IDLE_INTERVAL=180000,LIVE_MAX_CYCLES=1440,LIVE_MAX_WORK_MS=48000000,LIVE_RESERVE_MS=120000,RANKINGS_IDLE_WORK_LIMIT=36000000;
function idleBudgetAllowed(b){return b.allowed&&b.workMs+LIVE_RESERVE_MS<=RANKINGS_IDLE_WORK_LIMIT;}
function idleNextStart(last,now){return Math.max(now+100,(Number.isFinite(last)?last:0)+RANKINGS_IDLE_INTERVAL);}
function rankingsIdleAllowed(b,last,now){return idleBudgetAllowed(b)&&now-last>=RANKINGS_IDLE_INTERVAL;}
function nextLiveStart(last,now){return Math.max(now+100,(Number.isFinite(last)?last:0)+LIVE_INTERVAL);}
function liveBudget(saved,now){
 const day=new Date(now).toISOString().slice(0,10);
 const b=saved?.day===day?saved:{day,cycles:0,workMs:0};
 return {...b,allowed:b.cycles<LIVE_MAX_CYCLES&&b.workMs+LIVE_RESERVE_MS<=LIVE_MAX_WORK_MS};
}
function rankingBudgetLimits314(){return {cycleLimit:LIVE_MAX_CYCLES,workLimitMs:LIVE_MAX_WORK_MS,idleLimitMs:RANKINGS_IDLE_WORK_LIMIT,reserveMs:LIVE_RESERVE_MS,activeIntervalMs:LIVE_INTERVAL,idleIntervalMs:RANKINGS_IDLE_INTERVAL};}
function rankingBudgetView(saved,now,idle,running,requireRecorded=false){
 const day=new Date(now).toISOString().slice(0,10),resetAt=Date.parse(day+"T00:00:00Z")+86400000;
 if(requireRecorded&&saved?.day!==day)return {status:"unavailable",reason:"not-recorded",checkedAt:now,resetAt,...rankingBudgetLimits314()};
 if(saved?.day===day&&(!Number.isSafeInteger(saved.cycles)||saved.cycles<0||!Number.isFinite(saved.workMs)||saved.workMs<0))return {status:"unavailable",reason:"invalid-record",checkedAt:now,resetAt,...rankingBudgetLimits314()};
 const b=liveBudget(saved,now),cycles=Math.max(0,b.cycles),workMs=Math.max(0,b.workMs);
 return {status:"ok",checkedAt:now,resetAt:Date.parse(b.day+"T00:00:00Z")+86400000,cycles,cycleLimit:LIVE_MAX_CYCLES,remainingCycles:Math.max(0,LIVE_MAX_CYCLES-cycles),workMs,workLimitMs:LIVE_MAX_WORK_MS,idleLimitMs:RANKINGS_IDLE_WORK_LIMIT,reserveMs:LIVE_RESERVE_MS,remainingWorkMs:Math.max(0,LIVE_MAX_WORK_MS-workMs),remainingIdleMs:Math.max(0,RANKINGS_IDLE_WORK_LIMIT-workMs),allowed:b.allowed,idleAllowed:idleBudgetAllowed(b),idle,running,activeIntervalMs:LIVE_INTERVAL,idleIntervalMs:RANKINGS_IDLE_INTERVAL};
}
// Public, aggregate-only home scheduler telemetry. The local device has
// no Cloudflare reservation cap; do not synthesize one.
function safeHomeAcquisition325(d,now=Date.now()){
 const n=v=>Number.isSafeInteger(v)&&v>=0,time=v=>n(v)&&v>0&&v<=now+5000;
 if(d?.schema!==1||d.status!=="ok"||!time(d.checkedAt)||now-d.checkedAt>90000||d.day!==new Date(now).toISOString().slice(0,10)||!time(d.observedSince)||d.observedSince>d.checkedAt||d.day!==new Date(d.observedSince).toISOString().slice(0,10)||d.resetAt!==Date.parse(d.day+"T00:00:00Z")+86400000||!["saved","memory-only","waiting"].includes(d.persistence)||d.reservationMs!==null||!Array.isArray(d.jobs)||d.jobs.length!==3)return null;
 const jobs=[];
 for(const name of ["niconico","kick","bridge"]){
  const j=d.jobs.find(r=>r?.name===name);
  if(!j||!["started","completed","interrupted","workMs","ongoingMs"].every(k=>n(j[k]))||typeof j.running!=="boolean"||j.started!==j.completed+j.interrupted+(j.running?1:0)||!j.running&&j.ongoingMs!==0)return null;
  jobs.push({name,started:j.started,completed:j.completed,interrupted:j.interrupted,workMs:j.workMs,running:j.running,ongoingMs:j.ongoingMs});
 }
 if(!["started","completed","interrupted","workMs","ongoingMs"].every(k=>n(jobs.reduce((a,j)=>a+j[k],0))))return null;
 return {schema:1,status:"ok",day:d.day,checkedAt:d.checkedAt,observedSince:d.observedSince,resetAt:d.resetAt,persistence:d.persistence,reservationMs:null,jobs};
}
function safeHomeCompression325(d,now=Date.now()){
 if(!d||!["disabled","unsupported-platform","waiting-load","scanning","scan-complete","compressed","directory-marked","already","unsupported","skipped","changed","locked","timeout","unverified"].includes(d.status)||d.dbCompression!=="active-db-not-changed")return null;
 const n=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 const at=n(d.checkedAt),checked=at!==null&&at>0&&at<=now+5000,verified=checked&&n(d.filesCompressed)>0&&n(d.bytesSaved)!==null;
 return {status:d.status,checkedAt:checked?at:null,filesCompressed:verified?n(d.filesCompressed):null,filesChecked:checked?n(d.filesChecked):null,directoriesMarked:checked?n(d.directoriesMarked):null,bytesSaved:verified?n(d.bytesSaved):null,dbBytes:n(d.dbBytes),walBytes:n(d.walBytes),walLimitBytes:n(d.walLimitBytes),scope:"起動後・専用ギフト履歴JSON",dbCompression:"active-db-not-changed"};
}
// The primary server's observed status is not the legacy Cloudflare collector's work quota.
function homeBudgetSnapshot314(payload,now=Date.now()){
 const missing={status:"unavailable",version:null,updatedAt:null,nico:null,kick:null,load:null,loadStatus:"unavailable",rankingAcquisition325:null,compression325:null};
 if(payload?.status!=="ok"||!payload.frames)return missing;
 const info=payload.serverInfo||{},validTime=t=>Number.isSafeInteger(t)&&t>0&&t<=now+30000;
 const frame=(kind,limit)=>{
  const f=payload.frames[kind],at=Date.parse(f?.fetchedAt);
  if(f?.home!==true||f.status!=="ok"||!Array.isArray(f.entries)||f.entries.length>limit)return null;
  return {count:f.entries.length,fetchedAt:validTime(at)?at:null,stale:typeof f.stale==="boolean"?f.stale:null};
 };
 const nico=frame("nico",100),kick=frame("kick",50);
 if(!nico&&!kick)return missing;
 const m=info.monitor?.load,percent=v=>Number.isInteger(v)&&v>=0&&v<=100?v:null;
 const loadValid=validTime(m?.at)&&m.at<=now+5000,loadFresh=loadValid&&now-m.at<=90000,cpu=percent(m?.cpu),memory=percent(m?.memory);
 const load=loadFresh&&(cpu!==null||memory!==null)?{at:m.at,cpu,memory}:null,updatedAt=Date.parse(info.updatedAt||payload.snapshotAt),v=info.version||payload.serverVersion;
 return {status:"ok",version:/^hybrid-v\d+\.\d+\.\d+$/.test(v||"")?v:null,updatedAt:validTime(updatedAt)?updatedAt:null,nico,kick,load,loadStatus:load?"ok":loadValid&&!loadFresh?"stale":"unavailable",rankingAcquisition325:safeHomeAcquisition325(info.rankingAcquisition325,now),compression325:safeHomeCompression325(info.compression325,now)};
}
function safeLegacyBudget314(d,now=Date.now()){
 const unknown=reason=>({status:"unavailable",reason,checkedAt:now,...rankingBudgetLimits314()});
 if(d?.status!=="ok")return unknown(["not-recorded","invalid-record"].includes(d?.reason)?d.reason:"unavailable");
 const keys=["cycles","cycleLimit","remainingCycles","workMs","workLimitMs","idleLimitMs","remainingWorkMs","remainingIdleMs","reserveMs","checkedAt","resetAt","activeIntervalMs","idleIntervalMs"];
 if(!keys.every(k=>Number.isFinite(d[k])&&d[k]>=0)||!["allowed","idleAllowed","idle","running"].every(k=>typeof d[k]==="boolean")||!d.cycleLimit||!d.workLimitMs||!d.idleLimitMs||d.checkedAt>now+5000||now-d.checkedAt>60000)return unknown("invalid-record");
 return {status:"ok",...Object.fromEntries(keys.map(k=>[k,d[k]])),...Object.fromEntries(["allowed","idleAllowed","idle","running"].map(k=>[k,d[k]===true]))};
}
async function adminRankingBudgetResponse314(request,env,ctx){
 const readHome=async()=>{try{
  // Existing shared edge snapshot. Passing no ctx prevents any new archive/diagnostic writes.
  const r=await enhancedHomeRanking(new Request(new URL("/api/home-ranking-data",request.url)),null,env);
  return homeBudgetSnapshot314(r.ok?await r.json():null);
 }catch{return homeBudgetSnapshot314(null);}};
 const readCloud=async()=>{let timer;
  try{
   const source=(async()=>{const ns=ctx.exports.RankingLiveHub,r=await ns.get(ns.idFromName("shared-rankings-v1")).fetch("https://internal/admin-budget");return r.ok?await r.json():null;})();
   const d=await Promise.race([source,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),4000);})]);
   return safeLegacyBudget314(d);
  }catch{return safeLegacyBudget314(null);}finally{clearTimeout(timer);}
 };
 const [home,cloudflare]=await Promise.all([readHome(),readCloud()]);
 // Retain the successful legacy fields at the old top level for existing readers,
 // while indicating independently whether each source could be observed.
 return json({...cloudflare,status:"ok",checkedAt:Date.now(),homePrimary:HOME_ARCHIVE_PRIMARY308,home,cloudflare},200,"no-store");
}
const RANKING_ORIGIN="https://kanachin-app-collection.kanenao0224.workers.dev";
export class RankingFeed extends WorkerEntrypoint{
 async fetch(request){
  const path=new URL(request.url).pathname;
  const target=new Request(RANKING_ORIGIN+path);
  if(path==="/kick")return kickRankingStream(new Request(RANKING_ORIGIN+"/api/rankings/kick?stream=1"),this.env,true);
  if(path==="/nico")return rankingResponse(new Request(RANKING_ORIGIN+"/api/rankings/nico"),this.env,"nico",null,true);
  if(path==="/nico-stats"){const input=request.method==="POST"?await request.json():null;return nicoStatisticsStream(new Request(RANKING_ORIGIN+"/api/nico-statistics?stream=1"),input);}
  return json({status:"error"},404);
 }
}
async function liveReadFrames(response,apply){
 if(!response.ok)throw Error("HTTP "+response.status);
 if(!response.headers.get("content-type")?.includes("application/x-ndjson")||!response.body){await apply(await response.json());return;}
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer="";
 const line=async text=>{if(text.trim())await apply(JSON.parse(text));};
 try{while(true){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});if(buffer.length>1048576)throw Error("response limit");
  let i;while((i=buffer.indexOf("\n"))>=0){await line(buffer.slice(0,i));buffer=buffer.slice(i+1);}
 }buffer+=decoder.decode();await line(buffer);
 }finally{reader.releaseLock();}
}
const overallWeights={nico:[["active10m",30],["momentum",20],["visitors",15],["comments",15],["advertising",10],["gift",10]],kick:[["viewers",25],["activeUsers",25],["receivedComments",20],["viewerRate",15],["kicksGift",5],["giftedSubscriptions",5],["giftedSubscriptionsReceived",5]]};
function adaptiveNicoScore(rows){
 const weights={visitors:15,comments:20,active10m:35,advertising:15,gift:15};
 const valid=v=>Number.isSafeInteger(v)&&v>=0,clamp=x=>Math.max(0,Math.min(1,x)),n=rows.length;
 const quantile=(values,p)=>{if(!values.length)return 0;const i=(values.length-1)*p,j=Math.floor(i);return values[j]+(values[Math.min(j+1,values.length-1)]-values[j])*(i-j);};
 const specs=[];
 for(const [key,prior] of Object.entries(weights)){
  const vals=rows.filter(r=>valid(r[key])).map(r=>Math.log1p(r[key])).sort((a,b)=>a-b);
  // Learn the strength of each signal from its observed spread and coverage; the
  // prior keeps a single unusually volatile metric from dominating.
  if(vals.length<Math.min(n,Math.max(2,Math.ceil(n*.2)))||!vals.length)continue;
  const q10=quantile(vals,.1),q90=quantile(vals,.9),max=quantile(vals,.95),median=quantile(vals,.5),coverage=vals.length/n;
  const spread=q90>0?clamp((q90-q10)/Math.max(1,q90)):0;
  const weight=prior*(.75+.5*spread)*(.5+.5*coverage);
  const scale=x=>max>0?clamp(Math.log1p(x)/max):0;
  specs.push({key,weight,coverage,neutral:max>0?clamp(median/max):0,scale});
 }
 const total=specs.reduce((a,s)=>a+s.weight,0),metrics=specs.map(s=>s.key);
 const result=rows.map((r,i)=>{
  let sum=0,observed=0,used=0;
  for(const s of specs){const has=valid(r[s.key]);if(has){sum+=s.weight*s.scale(r[s.key]);observed+=s.weight;used++;}else sum+=s.weight*s.neutral;}
  // Missing is not zero. Shrink poorly observed candidates toward the median,
  // and report precisely how much of the learned model was observed.
  const conf=total?observed/total*(specs.length/Object.keys(weights).length):0,score=used&&total?Math.round(sum/total*1000)/10:null;
  return {...r,sourceRank:r.sourceRank??i+1,momentumScore:score,momentum:score===null?null:Math.round(score*10),scoreConfidence:Math.round(conf*100),scoreUsed:used,scoreTotal:Object.keys(weights).length,scoreProvisional:used<Object.keys(weights).length};
 });
 return {metrics,weights:Object.fromEntries(specs.map(s=>[s.key,Math.round(s.weight/total*1000)/10])),coverage:Object.fromEntries(Object.keys(weights).map(k=>[k,rows.filter(r=>valid(r[k])).length])),rows:result.sort((a,b)=>(b.momentumScore??-1)-(a.momentumScore??-1)||b.scoreConfidence-a.scoreConfidence||a.sourceRank-b.sourceRank)};
}

function independentNicoScore138(rows,now=Date.now()){
 const priors={visitors:20,comments:25,active10m:25,advertising:15,gift:15};
 const valid=x=>Number.isSafeInteger(x)&&x>=0,clamp=x=>Math.max(0,Math.min(1,x)),ts=x=>typeof x==='number'?x:Date.parse(x||'');
 const fresh=t=>Number.isFinite(t)&&t<=now+30000&&now-t<=240000;
 const active=r=>valid(r.active10m)?{v:r.active10m,estimated:false}:valid(r.activeEstimate)&&fresh(ts(r.activeEstimateAt))?{v:r.activeEstimate,estimated:true}:null;
 const age=r=>{const t=ts(r.startedAt);return Number.isFinite(t)&&t<=now?Math.max(10,(now-t)/60000):null;};
 const val=(r,k)=>k==='active10m'?active(r):valid(r[k])?{v:r[k],estimated:false}:null;
 const quant=(a,p)=>{if(!a.length)return 0;const i=(a.length-1)*p,j=Math.floor(i);return a[j]+(a[Math.min(j+1,a.length-1)]-a[j])*(i-j);};
 const specs=Object.entries(priors).map(([key,prior])=>{
  const vals=rows.map(r=>val(r,key)).filter(Boolean),logs=vals.map(x=>Math.log1p(x.v)).sort((a,b)=>a-b);
  const rates=key==='active10m'?[]:rows.flatMap(r=>{const x=val(r,key),m=age(r);return x&&m!==null?[Math.log1p(x.v/m)]:[];}).sort((a,b)=>a-b);
  const top=quant(logs,.95),rt=quant(rates,.95),neutral=top?clamp(quant(logs,.5)/top):0;
  const coverage=rows.length?vals.length/rows.length:0,spread=top?clamp((quant(logs,.9)-quant(logs,.1))/Math.max(1,top)):0;
  const weight=prior*(.8+.4*spread)*(.7+.3*coverage);
  return {key,weight,coverage,neutral,scale:(v,r)=>{const base=top?clamp(Math.log1p(v)/top):0,m=age(r);return rt>0&&m!==null?.65*base+.35*clamp(Math.log1p(v/m)/rt):base;}};
 });
 const total=specs.filter(s=>s.coverage>0).reduce((a,s)=>a+s.weight,0),metrics=specs.filter(s=>s.coverage>0).map(s=>s.key);
 const ranked=rows.map((r,i)=>{let sum=0,conf=0,used=0,estimated=0;const breakdown={};for(const s of specs){const x=val(r,s.key);if(!x){breakdown[s.key]=null;sum+=s.coverage?s.weight*s.neutral:0;continue;}used++;if(x.estimated)estimated++;conf+=s.weight*(x.estimated?.6:1);const p=s.weight*s.scale(x.v,r);sum+=p;breakdown[s.key]=Math.round(p/total*1000);}
 const momentum=used?Math.round(sum/total*1000):null;return {...r,sourceRank:r.sourceRank??i+1,momentum,momentumScore:momentum===null?null:momentum/10,scoreUsed:used,scoreTotal:5,scoreConfidence:total?Math.round(conf/total*100*metrics.length/5):0,scoreProvisional:used<5||estimated>0,scoreEstimated:estimated,scoreBreakdown:breakdown,scoreModel:'nico-independent-v3'};});
 return {metrics,weights:Object.fromEntries(specs.map(s=>[s.key,s.coverage&&total?Math.round(s.weight/total*1000)/10:0])),coverage:Object.fromEntries(specs.map(s=>[s.key,Math.round(s.coverage*rows.length)])),rows:ranked.sort((a,b)=>(b.momentum??-1)-(a.momentum??-1)||b.scoreConfidence-a.scoreConfidence||a.sourceRank-b.sourceRank)};
}

function adaptiveNicoOverall(entries,now){
 const rows=entries.map((row,index)=>({...row,sourceRank:index+1,active10m:Number.isSafeInteger(row.activitySampleEnd)&&now-row.activitySampleEnd*1000<=240000&&row.activitySampleEnd*1000<=now+30000?row.active10m:null}));
 const ranked=independentNicoScore138(rows,now);
 return {entries:ranked.rows.map(r=>({...r,overallScore:r.momentumScore,overallUsed:r.scoreUsed,overallTotal:r.scoreTotal,overallConfidence:r.scoreConfidence})),used:ranked.metrics.length,total:5,weight:100,keys:ranked.metrics.join(",")};
}


function unlimitedMomentum175(rows,kind,now=Date.now()){
 const nico=kind==='nico'||kind==='niconico',valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER,integer=v=>Number.isSafeInteger(v)&&v>=0,stamp=v=>typeof v==='number'?v:Date.parse(v||''),fresh=(v,ms)=>Number.isFinite(stamp(v))&&stamp(v)<=now+30000&&now-stamp(v)<=ms;
 const val=v=>valid(v)?v:null,first=(...v)=>v.find(x=>x!==null&&x!==undefined)??null;
 const active=r=>integer(r.active10m)?{v:r.active10m,estimated:false}:integer(r.activeEstimate)&&fresh(r.activeEstimateAt,240000)?{v:r.activeEstimate,estimated:true}:null;
 const rate=r=>typeof r.viewerRate==='number'&&Number.isFinite(r.viewerRate)&&Math.abs(r.viewerRate)<=Number.MAX_SAFE_INTEGER&&fresh(r.viewerRateSampledAt,90000)?Math.max(0,r.viewerRate):null;
 const chat=r=>{
  if(r.chatWindowSeconds===30&&r.chatPartial!==true&&integer(r.receivedComments)&&fresh(r.chatSampledAt??r.sampledAt,45000))return r.receivedComments;
  if(r.chatPartial===false&&fresh(r.sampledAt,45000)&&integer(r.chatCounts?.[30]))return r.chatCounts[30];
  if(r.chatSubscriptionVerified===true&&r.webhookActiveSeconds>=30&&fresh(r.webhookChatSampledAt,45000)&&integer(r.webhookChatReceived))return r.webhookChatReceived;
  return null;
 };
 const kickActive=r=>r.activeWindowSeconds===600&&r.activePartial!==true&&fresh(r.activeSampledAt??r.sampledAt,90000)&&integer(r.activeUsers)?r.activeUsers:r.chatSubscriptionVerified===true&&r.webhookActiveSeconds===600&&fresh(r.webhookChatSampledAt,45000)&&integer(r.webhookActiveReceived)?r.webhookActiveReceived:null;
 const gift=(r,key,flag)=>r[flag]===true&&r.scoreGiftWindowSeconds===600&&fresh(r.scoreGiftSampledAt,90000)&&integer(r[key])?r[key]:null;
 const specs=nico?[['visitors',1,r=>val(r.visitors)],['comments',5,r=>val(r.comments)],['active10m',20,r=>active(r)?.v??null],['advertising',.01,r=>val(r.advertising)],['gift',.02,r=>val(r.gift)]]:[['viewers',10,r=>val(r.viewers)],['viewerRate',20,rate],['receivedComments',10,chat],['activeUsers',20,kickActive],['scoreKicks10m',1,r=>gift(r,'scoreKicks10m','kicksGiftSubscriptionVerified')],['scoreGiftSubs10m',500,r=>gift(r,'scoreGiftSubs10m','giftSubSubscriptionVerified')],['giftedSubscriptions',10,r=>fresh(r.kickGiftStockSampledAt??r.detailAt,600000)?val(r.giftedSubscriptions):null]];
 const coverage=Object.fromEntries(specs.map(([key])=>[key,0])),weights=Object.fromEntries(specs.map(([key,w])=>[key,w]));
 const ranked=rows.map((r,i)=>{
  const scoreBreakdown={},scoreContributions={};let score=0,used=0,estimated=0;
  for(const [key,w,get] of specs){const value=get(r),observed=value!==null;let points=null;if(observed){points=Math.round(value*w*100)/100;score+=points;used++;coverage[key]++;if(nico&&key==='active10m'&&active(r)?.estimated)estimated++;}scoreBreakdown[key]=points;scoreContributions[key]={points,observed};}
  const momentumScore=used?Math.round(score):null;
  return {...r,sourceRank:r.sourceRank??i+1,momentumScore,momentum:momentumScore===null?null:momentumScore*10,scoreUsed:used,scoreTotal:specs.length,scoreConfidence:Math.round((used-estimated*.4)/specs.length*100),scoreEstimated:estimated,scoreProvisional:used<specs.length||estimated>0,scoreBreakdown,scoreContributions,scoreModel:'unlimited-points-v1'};
 });
 ranked.sort((a,b)=>(b.momentumScore??-1)-(a.momentumScore??-1)||b.scoreConfidence-a.scoreConfidence||a.sourceRank-b.sourceRank);
 return {rows:ranked,metrics:specs.map(([key])=>key).filter(k=>coverage[k]>0),weights,coverage};
}

function pointsOverall175(entries,type,now){
 const prepared=entries.map((r,i)=>({...r,sourceRank:r.sourceRank??i+1,
  ...(type==='nico'?{active10m:Number.isSafeInteger(r.activitySampleEnd)&&r.activitySampleEnd*1000<=now+30000&&now-r.activitySampleEnd*1000<=240000?r.active10m:null}:{}),
  ...(type==='kick'&&r.chatPartial===false&&r.chatCounts&&Number.isSafeInteger(r.chatCounts[30])?{receivedComments:r.chatCounts[30],chatWindowSeconds:30,chatSampledAt:r.sampledAt}:{}),
  ...(type==='kick'&&r.viewerRateSampledAt==null&&r.viewerRate!=null&&r.viewerChange!=null?{viewerRateSampledAt:r.fetchedAt??null}:{})
 }));
 const ranked=unlimitedMomentum175(prepared,type,now);
 return {entries:ranked.rows.map(r=>({...r,overallScore:r.momentumScore,overallUsed:r.scoreUsed,overallTotal:r.scoreTotal,overallConfidence:r.scoreConfidence})),used:ranked.metrics.length,total:type==='nico'?5:7,weight:ranked.metrics.length,keys:'unlimited-points-v1:'+ranked.metrics.join(',')};
}

function scoreOverall(entries,type,now){return pointsOverall175(entries,type,now);}
function legacyScoreOverall175(entries,type,now){if(type==='nico')return adaptiveNicoOverall(entries,now);
 const spec=overallWeights[type],rows=entries.map((row,index)=>({...row,sourceRank:index+1}));
 const chatFresh=row=>{const age=now-Date.parse(row.sampledAt);return row.chatPartial===false&&Number.isFinite(age)&&age>=0&&age<=45000;};
 const commonChatSeconds=type==="kick"&&rows.length?[30,15,10,5].find(sec=>rows.every(row=>chatFresh(row)&&Number.isSafeInteger(row.chatCounts?.[sec])&&row.chatCounts[sec]>=0))??null:null;
 const value=(row,key)=>{
  if(type==="kick"&&["activeUsers","receivedComments"].includes(key)){
   const age=now-Date.parse(key==="activeUsers"?row.activeSampledAt:row.sampledAt);
   if(!Number.isFinite(age)||age<0||age>(key==="activeUsers"?90000:45000))return null;
   if(key==="activeUsers"){if(row.activePartial!==false||row.activeWindowSeconds!==600)return null;}
   else return commonChatSeconds===null?null:row.chatCounts[commonChatSeconds];
  }
  if(type==="nico"&&key==="active10m"&&Number.isFinite(row.activitySampleEnd)&&(now-row.activitySampleEnd*1000>240000||row.activitySampleEnd*1000>now+30000))return null;
  const n=row[key];return typeof n==="number"&&Number.isFinite(n)&&(key==="viewerRate"||n>=0)?n:null;
 };
 // Use the same verified metric set for every candidate. Missing never means zero.
 const available=spec.filter(([key])=>rows.length&&rows.every(row=>value(row,key)!==null));
 const weight=available.reduce((a,[,w])=>a+w,0);
 const scale=(v,key)=>key==="viewerRate"?Math.sign(v)*Math.log1p(Math.abs(v)):Math.log1p(v);
 const ranges=available.map(([key,w])=>{const vals=rows.map(row=>scale(value(row,key),key));return {key,w,min:key==="viewerRate"?Math.min(0,...vals):0,max:Math.max(0,...vals)};});
 for(const row of rows){
  let points=0;
  for(const {key,w,min,max} of ranges){const n=scale(value(row,key),key),part=max>min?(n-min)/(max-min):0;points+=w*part;}
  row.overallScore=weight?Math.round(points/weight*1000)/10:null;
  row.overallUsed=available.length;row.overallTotal=spec.length;row.overallChatSeconds=commonChatSeconds;
 }
 if(weight)rows.sort((a,b)=>b.overallScore-a.overallScore||a.sourceRank-b.sourceRank);
 return {entries:rows,used:available.length,total:spec.length,weight,keys:available.map(([key])=>key==="receivedComments"?"receivedComments"+commonChatSeconds+"s":key).join(",")};
}
function compareRanking(current,previous,type){
 const before=new Map((previous?.entries||[]).map((r,i)=>[r.id,{...r,rank:r.rank??i+1}]));
 const seconds=(Date.parse(current.fetchedAt)-Date.parse(previous?.fetchedAt))/1000;
 return current.entries.slice(0,10).map((row,i)=>{
  const old=before.get(row.id),same=!!old&&current.source===previous?.source&&(current.sourceMetric||current.metric)===(previous?.sourceMetric||previous?.metric)&&seconds>=1&&seconds<=240&&(type==="nico"||(Number.isFinite(Date.parse(row.startedAt))&&Date.parse(row.startedAt)===Date.parse(old.startedAt)));
  const delta=(key,monotonic=false)=>same&&Number.isSafeInteger(row[key])&&Number.isSafeInteger(old[key])&&(!monotonic||row[key]>=old[key])?row[key]-old[key]:null;
  const rankComparable=!!old&&current.source===previous?.source&&current.metric===previous?.metric&&seconds>=1&&seconds<=240;
  return {...row,previousRank:rankComparable?old.rank:null,rankChange:rankComparable?old.rank-i-1:null,viewerChange:delta("viewers"),viewerRate:delta("viewers")===null?null:delta("viewers")*60/seconds,viewerRateSampledAt:current.fetchedAt,visitorChange:delta("visitors",true),commentChange:delta("comments",true)};
 });
}
function compactTrendFrame(frame,type){
 if(frame?.status!=="ok"||frame.stale||!Array.isArray(frame.entries)||!frame.entries.length||!Number.isFinite(Date.parse(frame.fetchedAt)))return null;
 return {status:"ok",source:frame.source,metric:frame.sourceMetric||frame.metric,fetchedAt:frame.fetchedAt,entries:frame.entries.slice(0,10).filter(r=>(type==="nico"?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(r.id)).map(r=>({id:r.id,startedAt:r.startedAt||"",...Object.fromEntries(["viewers","visitors","comments"].filter(k=>Number.isSafeInteger(r[k])&&r[k]>=0).map(k=>[k,r[k]]))}))};
}
function collectSharedTrend(old,frame,type,stats,now=Date.now()){
 const raw=compactTrendFrame(frame,type),at=Date.parse(raw?.fetchedAt);
 const samples=(old?.samples||[]).filter(x=>Number.isFinite(x.at)&&x.at>=now-600000&&x.at<=now+30000);
 if(!raw||at<now-600000||at>now+30000||!raw.entries.length)return {...old,samples};
 const previous=old?.current&&Date.parse(old.current.fetchedAt)<at?old.current:old?.previous;
 const byId=new Map((stats||[]).map(x=>[x.id,x]));
 const entries=frame.entries.slice(0,10).map(row=>type==="nico"?retainNicoStats(byId.get(row.id),row,now):row);
 const ranked=scoreOverall(compareRanking({...frame,entries},previous,type),type,now);
 const ranks=Object.fromEntries(ranked.entries.filter(r=>raw.entries.some(x=>x.id===r.id)).map((r,i)=>[r.id,i+1]));
 const starts=Object.fromEntries(raw.entries.map(r=>[r.id,r.startedAt]));
 const sample={at,source:frame.source,metric:"独自総合勢いポイント v1 / "+ranked.keys,ranks,starts};
 const byTime=new Map(samples.map(x=>[x.at,x]));byTime.set(at,sample);
 return {current:raw,previous,samples:[...byTime.values()].sort((x,y)=>x.at-y.at).slice(-21)};
}
function rankingSnapshot(frame,kind,stats,now=Date.now()){
 if(kind==="nico"&&frame?.directNico!==true)return null;
 if(frame?.status!=="ok"||!Array.isArray(frame.entries)||!frame.entries.length)return null;
 const at=Date.parse(frame.fetchedAt),age=now-at;
 if(!Number.isFinite(age)||age<0||age>900000)return null;
 const byId=new Map((stats||[]).map(r=>[r.id,r]));
 const entries=frame.entries.map(row=>{
  if(kind!=="nico")return {...row};
  const source={...row};for(const k of ["advertising","gift"])if(Number.isSafeInteger(source[k])&&source[k]>=0)source[k+"At"]=source[k+"At"]??at;
  return retainNicoStats(source,byId.get(row.id)||source,now);
 });
 return {...frame,entries,stale:age>90000||!!frame.stale,fromSnapshot:true};
}
const RANK_NOTICE_KEYS=["budget","nico","kick","nico-stats","shared"];
function rankingBudgetNotice(b,idle){
 if(!b.allowed)return {code:"quota",text:"無料運用上限に達したため、ニコ生・Kickのランキング取得を休止しています。",nextAt:Date.parse(b.day+"T00:00:00Z")+86400000+1000};
 if(idle&&!idleBudgetAllowed(b))return {code:"idle-quota",text:"無料運用上限を守るため、閲覧前の自動取得を休止しています。ランキング閲覧中の更新は利用可能です。",nextAt:Date.parse(b.day+"T00:00:00Z")+86400000+1000};
 return null;
}
function rankingFrameNotice(kind,frame){
 if(frame?.status!=="ok"||frame.stale)return {code:"source",text:kind==="nico"?"ニコニコ生放送の公式公開データから最新一覧を取得できません。再取得を試みています。":"Kickの外部取得先から最新ランキングを取得できません。再取得を試みています。"};
 if(kind==="nico"&&frame.fallback===true)return {code:"fallback",text:"ニコニコ生放送の公式直接取得が一部のみ成功しています。確認できた番組で暫定ランキングを表示しています。"};
 if(kind==="kick"&&frame.notice)return {code:"fallback",text:"Kick公式APIから取得できないため、公開ランキングの参考データを表示しています。"};
 return null;
}
function nextRankingNotice(old,key,info,now){
 if(!info)return old?.active?{key,active:false,at:now}:null;
 if(old?.active&&old.code===info.code&&old.text===info.text&&old.nextAt===(info.nextAt??null))return null;
 return {key,active:true,code:info.code,text:info.text,nextAt:info.nextAt??null,at:now};
}
export class RankingLiveHub extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.running=false;this.latest=new Map();this.lastSent=new Map();this.stats=new Map();this.trends=new Map();}
 clients(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===1&&!this.ctx.getTags(ws).includes("notices"));}
 noticeClients(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===1);}
 async notices(){const result=await this.ctx.storage.get(RANK_NOTICE_KEYS.map(k=>"notice:"+k));return RANK_NOTICE_KEYS.map(k=>result.get("notice:"+k)).filter(x=>x?.active);}
 async setNotice(key,info){const name="notice:"+key,old=await this.ctx.storage.get(name),next=nextRankingNotice(old,key,info,Date.now());if(!next)return;await this.ctx.storage.put(name,next);for(const ws of this.noticeClients())this.send(ws,{kind:"rank-notice",data:next});}
 async updateBudgetNotice(b,idle){await this.setNotice("budget",rankingBudgetNotice(b,idle));}
 send(ws,frame){try{ws.send(JSON.stringify(frame));}catch{try{ws.close(1011,"send failed");}catch{}}}
 broadcast(kind,data){
  const frame={kind,data};
  // Timestamps and progress labels are retained: no false freshness.
  const key=JSON.stringify(frame);
  if(this.lastSent.get(kind)===key)return;
  this.lastSent.set(kind,key);
  for(const ws of this.clients())this.send(ws,frame);
 }
 async schedule(at){
  const previous=await this.ctx.storage.getAlarm();
  if(previous===null||previous>at)await this.ctx.storage.setAlarm(at);
 }
 async festivalTick432(){
  if(this.festivalBusy432)return;const now=Date.now();if(now<FESTIVAL_START416||now>FESTIVAL_END416+60000)return;
  this.festivalBusy432=true;let delay432=30000;
  try{const prior=await this.ctx.storage.get('festival432-state')||initialPoll430();let next;try{next=await scanFestivalPoll430({fetchBounded,publicNicoDetail,nicoFetchNoRedirect,watchStartRequest,activityFields,activityFrames,activityBytes,activityFeedUrl},prior,KOUHAKU_RESULTS416,now);}catch(e){next={...prior,lastAttempt:now,status:'unavailable',errorStage:/rate.limit|HTTP 429/i.test(String(e?.message||''))?'制限・休止':'公式メッセージ接続待ち'};}
   if(next.status==='ok'||next.status==='waiting')delete next.errorStage;await this.ctx.storage.put('festival432-state',next);delay432=next.status==='unavailable'&&next.errorStage==='制限・休止'?60000:next.status==='ok'?20000:30000;
  }finally{try{if(Date.now()<FESTIVAL_END416+60000)await this.ctx.storage.setAlarm(Date.now()+delay432);}finally{this.festivalBusy432=false;}}
 }
 async fetch(request){
  const internal=new URL(request.url);
  if(internal.hostname==='internal'&&internal.pathname==='/route-counter-864'&&request.method==='GET')return Response.json(await routeCounter864(this.ctx,this.env));
  if(internal.hostname==='internal'&&internal.pathname==='/walking-event-chat-2026')return walkingChatInternal(request,this.ctx.storage);
  if(internal.hostname==='internal'&&internal.pathname==='/watch-presence-786')return watchPresenceInternal786(request,this.watchPresence786??(this.watchPresence786=createWatchPresence786()));
  if(internal.hostname==='internal'&&internal.pathname==='/festival-poll-432'&&request.method==='GET'){
   if(!this.festivalMode432){this.festivalMode432=true;await this.ctx.storage.put('festival432-mode',true);}
   const prior=await this.ctx.storage.get('festival432-state')||initialPoll430(),now=Date.now();if(now>=FESTIVAL_START416&&now<FESTIVAL_END416+60000&&!this.festivalBusy432&&now-(prior.lastAttempt||0)>=(prior.status==='unavailable'&&prior.errorStage==='制限・休止'?60000:20000)){await this.ctx.storage.setAlarm(now+20000);this.ctx.waitUntil(this.festivalTick432());}return Response.json(prior);
  }
  if(internal.hostname==='internal'&&internal.pathname==='/creator-kick-insights'&&request.method==='GET'){
   const handle=internal.searchParams.get('slug'),raw=internal.searchParams.get('start'),start=raw===null?null:Number(raw),cursor=internal.searchParams.get('before');try{return Response.json(await readCreatorInsights294(this.ctx.storage,handle,start,cursor));}catch{return new Response(null,{status:400});}
  }
  if(internal.hostname==='internal'&&internal.pathname==='/creator-daily-lease'&&request.method==='POST'){
   const result=await this.ctx.storage.transaction(async txn=>{const now=Date.now(),bucket=Math.floor(now/900000),old=await txn.get('daily-lease-293');if(old?.bucket===bucket&&(old.complete||now-old.at<120000||(old.attempts||1)>=2))return {granted:false};await txn.put('daily-lease-293',{bucket,at:now,complete:false,attempts:old?.bucket===bucket?(old.attempts||1)+1:1});return {granted:true,at:now};});return Response.json(result);
  }
  if(internal.hostname==='internal'&&internal.pathname==='/creator-daily-finish'&&request.method==='POST'){
   const d=await request.json();await this.ctx.storage.transaction(async txn=>{const old=await txn.get('daily-lease-293');if(old?.at===d.leaseAt)await txn.put('daily-lease-293',{...old,complete:d.complete===true,finishedAt:Date.now(),base:d.base,extra:d.extra});});return Response.json({ok:true});
  }
  if(internal.hostname==='internal'&&internal.pathname==='/creator-daily-followers'){
   const key='daily-followers-293';if(request.method==='GET')return Response.json({profiles:await this.ctx.storage.get(key)||{}});
   if(request.method==='POST'){const payload=await request.json();await this.ctx.storage.transaction(async txn=>{const now=Date.now(),old=await txn.get(key)||{},map=new Map(Object.entries(old).filter(([k,v])=>now-v.checkedAt<86400000));let changed=false;for(const q of (Array.isArray(payload)?payload:[]).slice(0,5)){if(!/^[a-z0-9_-]{1,40}$/.test(q?.slug||'')||q.source!=='Kick公式チャンネルページ'||!Number.isSafeInteger(q.count)||q.count<0||!Number.isSafeInteger(q.checkedAt)||q.checkedAt>now||now-q.checkedAt>86400000)continue;if((map.get(q.slug)?.checkedAt||0)>=q.checkedAt)continue;map.set(q.slug,{count:q.count,checkedAt:q.checkedAt});changed=true;}if(changed)await txn.put(key,Object.fromEntries([...map].sort((a,b)=>b[1].checkedAt-a[1].checkedAt).slice(0,200)));});return Response.json({ok:true});}
   return new Response(null,{status:405});
  }
  if(internal.hostname==='internal'&&internal.pathname==='/creator-gifts-302'){
   const id=internal.searchParams.get('id'),cursor=internal.searchParams.get('before');
   if(request.method==='POST'){const batch=await request.json();await this.ctx.storage.transaction(async txn=>{if(Number.isSafeInteger(batch.sourceAt)&&batch.sourceAt===await txn.get('creator-gift-archive-source-304'))return;await saveCreatorGifts302(txn,batch);await saveGiftDetails304(txn,batch.records);if(Number.isSafeInteger(batch.sourceAt))await txn.put('creator-gift-archive-source-304',batch.sourceAt);});return Response.json({status:'ok'});}
   if(request.method==='GET'&&validCreator292('nico',id)&&(cursor===null||validGiftCursor302(id,cursor))){const before=internal.searchParams.get('recordsBefore'),kind=internal.searchParams.get('recordKind')||'gift';if(!validGiftKind304(kind)||before!==null&&!validGiftDetailCursor304(id,before,kind))return new Response(null,{status:400});return Response.json({...await readCreatorGifts302(this.ctx.storage,id,cursor),...await readGiftDetails304(this.ctx.storage,id,before,kind)});}return new Response(null,{status:400});}
  if(internal.hostname==='internal'&&internal.pathname==='/creator-daily'){
   const p=internal.searchParams.get('platform'),id=internal.searchParams.get('id'),cursor=internal.searchParams.get('before');if(!['nico','kick'].includes(p))return new Response(null,{status:400});
   if(request.method==='POST'){const payload=await request.json();return Response.json({saved:await this.ctx.storage.transaction(txn=>saveDailyRanks293(txn,p,payload))});}
   if(request.method==='GET'&&validCreator292(p,id)&&(cursor===null||validDailyCursor293(p,id,cursor)))return Response.json(await readDailyRanks293(this.ctx.storage,p,id,cursor));return new Response(null,{status:400});
  }
  if(internal.hostname==='internal'&&internal.pathname==='/creator-official-ranks-299'&&request.method==='POST'){
   const q=await request.json();try{return Response.json(await matchOfficialRanks299(this.ctx.storage,q.platform,q.id,q.handle,q.rows));}catch{return new Response(null,{status:400});}}
  if(internal.hostname==='internal'&&internal.pathname==='/legacy-archive-308'&&request.method==='GET'){const scope=internal.searchParams.get('scope'),cursor=internal.searchParams.get('after');if(!validLegacyCursor308(scope,cursor))return new Response(null,{status:400});return Response.json(await legacyArchivePage308(this.ctx.storage,scope,cursor));}
  if(internal.hostname==='internal'&&internal.pathname==='/creator-directory-307'){
   const p=internal.searchParams.get('platform'),q=internal.searchParams.get('q')||'',cursor=internal.searchParams.get('after');if(!['nico','kick'].includes(p)||q.length>120||cursor!==null&&!validSearchCursor307(p,cursor))return new Response(null,{status:400});
   if(request.method==='POST'){const payload=await request.json();return Response.json(await this.ctx.storage.transaction(async txn=>{if(payload?.events&&p==='nico'){const now=Date.now(),last=await txn.get('creator-directory-event-last-307');if(last&&now-last<180000)return {ok:true};await saveCreatorDirectory307(txn,p,payload.events,now);await txn.put({'creator-directory-event-last-307':now});return {ok:true};}return await migrateCreatorDirectory307(txn,p);}));}
   if(request.method==='GET'){if(!HOME_ARCHIVE_PRIMARY308)await this.ctx.storage.transaction(async txn=>{for(let i=0;i<3;i++){const state=await migrateCreatorDirectory307(txn,p);if(state.complete)break;}});return Response.json(await searchCreatorDirectory307(this.ctx.storage,p,q,cursor));}return new Response(null,{status:405});
  }
  if(internal.hostname==='internal'&&internal.pathname==='/creator-records'){
   const p=internal.searchParams.get('platform'),id=internal.searchParams.get('id'),cursor=internal.searchParams.get('before');
   if(!['nico','kick'].includes(p))return new Response(null,{status:400});
   if(request.method==='POST'){const payload=await request.json();const saved=await this.ctx.storage.transaction(txn=>saveCreatorObservations292(txn,p,payload));return Response.json({saved});}
   if(request.method==='GET'&&validCreator292(p,id)&&(cursor===null||validCreatorCursor292(p,id,cursor)))return Response.json(await readCreatorRecords292(this.ctx.storage,p,id,cursor));
   return new Response(null,{status:400});
  }
  if(internal.hostname==="internal"&&["/kick-raid-archive","/kick-growth-archive"].includes(internal.pathname)&&request.method==="GET"){const cursor=internal.searchParams.get("before"),growth=internal.pathname==="/kick-growth-archive";if(cursor!==null&&!(growth?validGrowthCursor289(cursor):validArchiveCursor288(cursor)))return new Response(null,{status:400});if(!HOME_ARCHIVE_PRIMARY308)await this.ctx.storage.transaction(async txn=>{const state=await txn.get("kick-observations-287");await migrateKickArchive288(txn,state);await migrateGrowthArchive289(txn,state);});if(growth)return Response.json(await readGrowthArchive289(this.ctx.storage,cursor));const raid=await readKickArchive288(this.ctx.storage,cursor);if(!cursor)raid.growth=await readGrowthArchive289(this.ctx.storage,null);return Response.json(raid);}
  if(internal.hostname==="internal"&&internal.pathname==="/kick-viewer-rank-archive"&&request.method==="GET"){
 const q={creator:internal.searchParams.get("creator"),start:internal.searchParams.has("start")?Number(internal.searchParams.get("start")):null,through:internal.searchParams.has("through")?Number(internal.searchParams.get("through")):null,before:internal.searchParams.get("before")};if(!validViewerQuery297(q))return new Response(null,{status:400});return Response.json(await readViewerArchive297(this.ctx.storage,q));}
  if(internal.hostname==="internal"&&internal.pathname==="/kick-observations"){const key="kick-observations-287";if(request.method==="GET"){const state=await this.ctx.storage.get(key),d=publicKickObservations(state);d.evidence=await recentRaidEvidence290(this.ctx.storage,state);return Response.json(d);}if(request.method!=="POST")return new Response(null,{status:405});const payload=await request.json();const checks=await this.ctx.storage.transaction(async txn=>{const old=await txn.get(key),next=nextKickObservations(old,payload);await migrateKickArchive288(txn,old);await migrateGrowthArchive289(txn,old);await migrateViewerArchive297(txn,old);if(next.changed){await saveKickArchive288(txn,next.newEvents);await saveGrowthArchive289(txn,next.growthEvents);await saveRaidFollowups290(txn,next.followups);await saveViewerArchive297(txn,next.state,next.state.lastWrite);await txn.put(key,next.state);return departureRequests288(next.newEvents);}return [];});return Response.json({checks});}
  if(internal.hostname==="internal"&&internal.pathname==="/kick-raid-departures"&&request.method==="POST"){const payload=await request.json();const updated=await this.ctx.storage.transaction(txn=>verifyDepartures288(txn,payload));return Response.json({updated});}
  if(internal.hostname==='internal'&&internal.pathname==='/editorial-comment-551'&&request.method==='POST'){
   if(EDITORIAL_PAUSED803)return new Response(null,{status:503});
   let raw;try{const text=await request.text();if(text.length>2048)return new Response(null,{status:400});raw=JSON.parse(text);}catch{return new Response(null,{status:400});}
   this.editorialComment551??=editorialCommentMemory551();this.editorialComment551.record(raw);return new Response(null,{status:204});
  }
  if(internal.hostname==="internal"&&internal.pathname.startsWith("/auto-news/")&&request.method==="POST"){
   const op=internal.pathname.slice('/auto-news/'.length);
   if(EDITORIAL_PAUSED803)return json({status:'paused'},503,'no-store');
   if(!['begin','finish','reserveClip'].includes(op))return new Response(null,{status:404});
   const payload=await request.json();const mediaOptIn=this.env.NEWSROOM_MEDIA_OPT_IN==='1';
   return Response.json(await wireStorage729(this.ctx.storage,op,{...payload,mediaOptIn,...(op==='begin'?{commentSamples:this.editorialComment551?.read()||[]}:{})}));
  }
  if(internal.hostname==="internal"&&internal.pathname.startsWith("/desk-")){
   const action=internal.pathname.slice(6);
   const payload=request.method==="POST"?await request.json():null;
   if(action!=="read"&&!payload)return new Response(null,{status:405});
   if(action.startsWith('report-'))return EDITORIAL_PAUSED803?json({status:'paused'},503,'no-store'):Response.json(await reportStore(this.ctx.storage,action.slice(7),payload));
   const result=await dispatchDesk(this.ctx.storage,action,payload);
   if(action==='read'&&!EDITORIAL_PAUSED803){result.reports=await reportStore(this.ctx.storage,'read');result.commentEvidence551=this.editorialComment551?.read()||[];
    try{result.autoNews729=await wireStorage729(this.ctx.storage,'read',{mediaOptIn:this.env.NEWSROOM_MEDIA_OPT_IN==='1'});}catch{}
   }
   return Response.json(result);
  }
  if(internal.hostname==="internal"&&internal.pathname==="/nico-official-gift-data"&&request.method==="GET")return json(await hybridGiftState122(this),200,"no-store");
  if(internal.hostname==="internal"&&internal.pathname==="/nico-official-gift-warm"&&request.method==="POST"){await hybridGiftState122(this,{warm:true});return new Response(null,{status:204});}
  if(internal.hostname==="internal"&&internal.pathname==="/home-gift-sync"&&request.method==="POST"){await syncHomeGiftSubscriptions(this);return new Response(null,{status:204});}
  if(internal.hostname==="internal"&&internal.pathname==="/home-gift-data"&&request.method==="GET")return json(await homeGiftData(this),200,"no-store");
  if(internal.hostname==="internal"&&internal.pathname==="/ranking-error-log"){const key="ranking-error-log-v1";if(request.method==="GET")return json({retentionDays:7,entries:nextErrorLog191(await this.ctx.storage.get(key),null).rows},200,"no-store");if(request.method!=="POST")return new Response(null,{status:405});let entry;try{entry=await request.json();}catch{return new Response(null,{status:400});}await this.ctx.storage.transaction(async txn=>{const next=nextErrorLog191(await txn.get(key),entry);if(next.changed)await txn.put(key,next.rows);});return new Response(null,{status:204});}
  if(internal.hostname==="internal"&&internal.pathname==="/admin-budget"&&request.method==="GET")return json(rankingBudgetView(await this.ctx.storage.get("budget"),Date.now(),!this.clients().length,this.running,HOME_ARCHIVE_PRIMARY308),200,"no-store");
  if(internal.hostname==="internal"&&["/rankings-warm","/nico-warm"].includes(internal.pathname)&&request.method==="POST"){const now=Date.now(),b=liveBudget(await this.ctx.storage.get("budget"),now),last=await this.ctx.storage.get("lastStart")||0;if(!this.running){await this.updateBudgetNotice(b,!this.clients().length);if(this.clients().length&&b.allowed)await this.schedule(nextLiveStart(last,now));else if(idleBudgetAllowed(b))await this.schedule(idleNextStart(last,now));}return new Response(null,{status:204});}
  if(internal.hostname==="internal"&&["/nico-snapshot","/rankings-snapshot"].includes(internal.pathname)&&request.method==="GET"){const saved=await this.ctx.storage.get("snapshot"),stats=this.stats.size?[...this.stats.values()]:saved?.stats||[],now=Date.now();const nico=rankingSnapshot(this.latest.get("nico")||saved?.nico,"nico",stats,now),kick=rankingSnapshot(this.latest.get("kick")||saved?.kick,"kick",[],now);
   if(internal.pathname==="/rankings-snapshot"&&internal.searchParams.get("all")==="1"){
    await Promise.allSettled([restorePrograms(this.ctx.storage,"nico",nico),restorePrograms(this.ctx.storage,"kick",kick)]);
   }
   for(const [kind,frame] of [["nico",nico],["kick",kick]])if(frame)frame.sharedTrend=this.trends.get(kind)||saved?.trends?.[kind]||null;return json(internal.pathname==="/nico-snapshot"?(nico||{status:"pending",entries:[]}):{status:nico||kick?"ok":"pending",nico,kick,checkedAt:now},200,"no-store");}
  if(internal.hostname==="internal"&&internal.pathname==="/ranking-notices"&&request.method==="GET"){const b=liveBudget(await this.ctx.storage.get("budget"),Date.now());if(!this.running)await this.updateBudgetNotice(b,!this.clients().length);return json({status:"ok",notices:await this.notices()},200,"no-store");}
  if(request.headers.get("Upgrade")?.toLowerCase()!=="websocket")return new Response("WebSocket required",{status:426});
  if(this.noticeClients().length>=200)return new Response("接続上限",{status:503});
  const pair=new WebSocketPair(),client=pair[0],server=pair[1],noticeOnly=internal.searchParams.get("notices")==="1";this.ctx.acceptWebSocket(server,noticeOnly?["notices"]:["rankings"]);
  if(!this.running)await this.updateBudgetNotice(liveBudget(await this.ctx.storage.get("budget"),Date.now()),!this.clients().length);
  this.send(server,{kind:"rank-notices",data:{notices:await this.notices()}});
  if(noticeOnly)return new Response(null,{status:101,webSocket:client});
  const saved=await this.ctx.storage.get("snapshot");
  const stats=this.stats.size?[...this.stats.values()]:saved?.stats||[];
  for(const kind of ["nico","kick"]){
   const frame=rankingSnapshot(this.latest.get(kind)||saved?.[kind],kind,stats);
   if(frame)this.send(server,{kind,data:{...frame,sharedTrend:this.trends.get(kind)||saved?.trends?.[kind]||null}});
  }
  if(stats.length)this.send(server,{kind:"nico-stats",data:{status:"ok",entries:stats.filter(r=>Date.now()-r.checkedAt<=86400000)}});
  const b=liveBudget(await this.ctx.storage.get("budget"),Date.now());
  const now=Date.now(),last=await this.ctx.storage.get("lastStart")||0;
  const nextAt=b.allowed?nextLiveStart(last,now):new Date(b.day+"T00:00:00Z").getTime()+86400000+1000;
  this.send(server,{kind:"state",data:{message:!b.allowed?"無料運用上限・取得休止中":this.running?"共有データ取得中":"60秒自動更新・共有接続中",paused:!b.allowed,updating:this.running,nextAt:this.running?null:nextAt}});
  if(!this.running)await this.schedule(nextAt);
  return new Response(null,{status:101,webSocket:client});
 }
 async webSocketMessage(ws,message){
  // Only a bounded refresh hint is accepted; clients cannot publish statistics.
  if(message!=="refresh"||this.ctx.getTags(ws).includes("notices"))return;
  const now=Date.now(),b=liveBudget(await this.ctx.storage.get("budget"),now);
  if(!b.allowed||this.running)return;
  const last=await this.ctx.storage.get("lastStart")||0;
  await this.schedule(nextLiveStart(last,now));
 }
 webSocketClose(ws,code){try{if(code===1006)ws.close();else ws.close(code,"closed");}catch{}}
 webSocketError(ws){try{ws.close(1011,"connection error");}catch{}}
 async alarm(){
  if(await walkingChatAlarm(this.ctx.storage))return;
  if(this.festivalMode432===undefined)this.festivalMode432=(await this.ctx.storage.get('festival432-mode'))===true;if(this.festivalMode432){await this.festivalTick432();return;}
  if(this.running)return;
  const idle=!this.clients().length;
  this.running=true;
  const start=Date.now(),b=liveBudget(await this.ctx.storage.get("budget"),start);
  const last=await this.ctx.storage.get("lastStart")||0;
  await this.updateBudgetNotice(b,idle);
  if(idle&&!rankingsIdleAllowed(b,last,start)){this.running=false;return;}
  if(b.allowed&&start<last+LIVE_INTERVAL){this.running=false;await this.schedule(nextLiveStart(last,start));return;}
  if(!b.allowed){
   this.broadcast("state",{message:"無料運用上限・取得休止中",paused:true,updating:false,nextAt:new Date(b.day+"T00:00:00Z").getTime()+86400000+1000});
   this.running=false;
   if(this.clients().length)await this.schedule(new Date(b.day+"T00:00:00Z").getTime()+86400000+1000);
   return;
  }
  // Reserve conservatively before I/O; a crashed invocation still consumes its reservation.
  const reservation={day:b.day,cycles:b.cycles+1,workMs:b.workMs+LIVE_RESERVE_MS};
  try{
   await this.ctx.storage.put({budget:reservation,lastStart:start});
   const saved=await this.ctx.storage.get("snapshot")||{};
   if(this.latest.has("nico")&&this.latest.get("nico")?.directNico!==true){this.latest.delete("nico");this.trends.delete("nico");}
   for(const kind of ["nico","kick"])if(!this.latest.has(kind)&&saved[kind]&&(kind!=="nico"||saved[kind].directNico===true))this.latest.set(kind,saved[kind]);
   if(!this.stats.size)for(const row of saved.stats||[])this.stats.set(row.id,row);
   for(const kind of ["nico","kick"])if(!this.trends.has(kind)&&saved.trends?.[kind]&&(kind!=="nico"||saved.nico?.directNico===true))this.trends.set(kind,saved.trends[kind]);
   this.broadcast("state",{message:"共有データ取得中",paused:false,updating:true,nextAt:null});
   const feed=this.ctx.exports.RankingFeed;
   const receive=async(kind,frame)=>{
    const info=rankingFrameNotice(kind,frame);if(info||kind==="nico"||frame.done===true)await this.setNotice(kind,info);
    if(frame.status==="ok"&&Array.isArray(frame.entries)&&Number.isFinite(Date.parse(frame.fetchedAt))){
     const old=this.latest.get(kind);if(old&&Date.parse(old.fetchedAt)>Date.parse(frame.fetchedAt))return;
     if(frame.extraPrograms)await savePrograms(this.ctx.storage,kind,frame).catch(()=>{});
     this.latest.set(kind,frame);this.broadcast(kind,{...frame,sharedTrend:this.trends.get(kind)||null});
    }else this.broadcast("rank-error",{platform:kind,message:frame.message||(kind==="nico"?"ニコ生":"Kick")+"取得再試行待ち"});
   };
   const nico=async()=>{
    try{await liveReadFrames(await feed.fetch("https://internal/nico"),frame=>receive("nico",frame));}catch(e){await this.setNotice("nico",rankingFrameNotice("nico",null));const old=this.latest.get("nico");if(old?.directNico===true&&old?.entries?.length&&Date.now()-Date.parse(old.fetchedAt)<=900000)this.broadcast("nico",{...old,stale:true});this.broadcast("rank-error",{platform:"nico",message:"ニコ生一覧取得失敗: "+diagnostic(e)});return;}
    const ids=new Set((this.latest.get("nico")?.entries||[]).map(r=>r.id));
    for(const id of this.stats.keys())if(!ids.has(id))this.stats.delete(id);
    await liveReadFrames(await feed.fetch(new Request("https://internal/nico-stats",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({entries:this.latest.get("nico")?.entries||[],fetchedAt:this.latest.get("nico")?.fetchedAt,previousStats:[...this.stats.values()]})})),async frame=>{
     if(frame.status==="error"){await this.setNotice("nico-stats",{code:"stats",text:"ニコ生の追加統計の通信に失敗しました。再取得を試みています。"});return;}
     if(frame.status!=="ok"||!Array.isArray(frame.entries))return;
     if(frame.done===true)await this.setNotice("nico-stats",null);
     const rows=frame.entries.filter(row=>ids.has(row.id)&&Number.isFinite(row.checkedAt));
     for(const row of rows){const old=this.stats.get(row.id);if(!old||row.checkedAt>=old.checkedAt){const merged=retainNicoStats(old,row);this.stats.set(row.id,merged);}}
     if(rows.length)this.broadcast("nico-stats",{status:"ok",entries:rows.map(row=>this.stats.get(row.id)||row)});
    });
   };
   const kick=async()=>{try{await liveReadFrames(await feed.fetch("https://internal/kick"),frame=>receive("kick",frame));}catch(e){await this.setNotice("kick",rankingFrameNotice("kick",null));const old=rankingSnapshot(this.latest.get("kick"),"kick",[]);if(old)this.broadcast("kick",{...old,stale:true});this.broadcast("rank-error",{platform:"kick",message:"Kick一覧取得失敗: "+diagnostic(e)});}};
   const results=await Promise.allSettled([nico(),kick()]);
   if(results[0].status==="rejected")await this.setNotice("nico-stats",{code:"stats",text:"ニコ生の追加統計の通信に失敗しました。再取得を試みています。"});
   if(results[1].status==="rejected")await this.setNotice("kick",rankingFrameNotice("kick",null));
   for(const kind of ["nico","kick"]){const frame=this.latest.get(kind);if(!frame||frame.stale||kind==="kick"&&frame.done!==true)continue;const old=this.trends.get(kind);if(Date.parse(old?.current?.fetchedAt)>=Date.parse(frame.fetchedAt))continue;const trend=collectSharedTrend(old,frame,kind,kind==="nico"?[...this.stats.values()]:[],Date.now());this.trends.set(kind,trend);this.broadcast("rank-trend",{platform:kind,trend});}
   await this.ctx.storage.put("snapshot",{nico:this.latest.get("nico")||null,kick:this.latest.get("kick")||null,stats:[...this.stats.values()].filter(r=>Date.now()-r.checkedAt<=86400000),trends:Object.fromEntries(this.trends)});
   await this.setNotice("shared",null);
   this.broadcast("state",{message:results.some(r=>r.status==="rejected")?"一部取得に失敗・次回再試行":"60秒自動更新・共有接続中",paused:false,updating:false,nextAt:nextLiveStart(start,Date.now())});
  }catch{try{await this.setNotice("shared",{code:"shared",text:"ランキング共有取得に障害が発生しました。再取得を試みています。"});}catch{}
   this.broadcast("state",{message:"共有取得エラー・再試行待ち",paused:false,updating:false,nextAt:nextLiveStart(start,Date.now())});}
  finally{
   const elapsed=Math.max(0,Date.now()-start);
   try{const actual={day:reservation.day,cycles:reservation.cycles,workMs:b.workMs+elapsed};await this.ctx.storage.put("budget",actual);await this.updateBudgetNotice(liveBudget(actual,Date.now()),!this.clients().length);}catch{}
   this.running=false;
   if(this.clients().length)await this.schedule(nextLiveStart(start,Date.now()));
  }
 }
}


function validGiftImage184(value){if(typeof value!=='string'||value.length>1024)return null;try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!['ir.cdn.nimg.jp','secure-dcdn.cdn.nimg.jp'].includes(u.hostname)||!/^\/(?:nicoad\/)?res\/nage\/thumbnail\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname))return null;const t=u.searchParams.get('updatedAt');u.search='';if(t&&/^\d{1,15}$/.test(t))u.searchParams.set('updatedAt',t);return u.href;}catch{return null;}}
function safeGiftNews180(d,now=Date.now()){
 const num=v=>Number.isSafeInteger(v)&&v>=0?v:null,positive=v=>num(v)>0?v:null,txt=(v,n=120)=>typeof v==='string'?v.slice(0,n):'',arr=(v,n)=>Array.isArray(v)?v.slice(0,n):[],validId=v=>/^lv\d{5,15}$/.test(v||''),uid=v=>/^[1-9]\d{0,14}$/.test(String(v||''))?String(v):null;
 if(d?.status!=='ok'||!Number.isFinite(d.checkedAt)||d.checkedAt>now+30000||now-d.checkedAt>60000||!Array.isArray(d.events)||!Array.isArray(d.rows))throw Error('invalid gift news');
 const ranks=v=>arr(v,6).filter(e=>e?.source==='official-api'&&!/^kohaku-event-/.test(e.key||'')&&!(now>=Date.parse('2026-11-30T00:00:00+09:00')&&/^202611-kohaku-(?:aka|shiro)$/.test(e.key||''))&&positive(e.rank)&&num(e.points)!==null&&Number.isFinite(Date.parse(e.checkedAt))&&Date.parse(e.checkedAt)<=now+30000&&(/^(?:202611-kohaku-(?:aka|shiro))$/.test(e.key)||e.scope==='event')).map(e=>{const team=e.key==='202611-kohaku-aka'?'紅組':e.key==='202611-kohaku-shiro'?'白組':null;return {key:txt(e.key,100),title:team||txt(e.title),team,scope:team?'audition-total':'event',source:'official-api',rank:e.rank,points:e.points,checkedAt:e.checkedAt,stale:e.stale===true||now-Date.parse(e.checkedAt)>180000};});
 const gift=e=>e&&/^[a-f0-9]{24}$/.test(e.key||'')&&num(e.point)!==null&&Number.isFinite(e.at)&&e.at<=now+30000&&e.at>=now-86400000?{key:e.key,name:txt(e.name)||'名称未取得',point:e.point,at:e.at,thumbnail:validGiftImage184(e.thumbnail)}:null;
 const common=r=>({id:r.id,userId:uid(r.userId),rank:positive(r.rank),previousRank:positive(r.previousRank),giftRank:positive(r.giftRank),status:r.status==='observed'?'observed':'stale',eventRanks:ranks(r.eventRanks)});
 const rows=arr(d.rows,300).filter(r=>validId(r?.id)).map(r=>({...common(r),name:txt(r.name),recent:arr(r.recent,12).map(gift).filter(Boolean)}));
 const events=arr(d.events,100).filter(e=>validId(e?.id)&&e.at>=now-600000&&gift(e)).map(e=>({...gift(e),...common(e),program:txt(e.program)}));
 const rankings=arr(d.rankings,50).filter(r=>validId(r?.id)&&positive(r.giftRank)&&num(r.points)!==null).map(r=>({id:r.id,name:txt(r.name),rank:positive(r.rank),giftRank:r.giftRank,points:r.points}));
 const types={};for(const k of ['byPoints','byCount','byRecent','byMax','megaphones'])types[k]=arr(d.types?.[k],30).map(x=>({name:txt(x?.name)||'名称未取得',points:num(x?.points),count:num(x?.count),recent10mPoints:num(x?.recent10mPoints),maxPoint:num(x?.maxPoint),thumbnail:validGiftImage184(x?.thumbnail)}));

 const eventLine=(e,maxAge=600000)=>{if(!e||['ended','upcoming','entry'].includes(e.period)||e.finalConfirmed||now>=Date.parse('2026-11-30T00:00:00+09:00')&&/^202611-kohaku-(?:aka|shiro)$/.test(e.key||'')||!/^20\d{2}(?:0[1-9]|1[0-2])-(?:giftevent|nicoadevent|event|kohaku)-[a-z0-9_-]{1,100}$/i.test(e.key||'')||!uid(e.userId)||!positive(e.rank)||num(e.points)===null||!Number.isFinite(e.at)||e.at>now||now-e.at>maxAge)return null;const team=e.key.endsWith('-aka')?'紅組':e.key.endsWith('-shiro')?'白組':null;const metric=e.key.includes('-nicoadevent-')?'advertising':'gift';if(e.metric!=null&&e.metric!==metric)return null;return {id:txt(e.id,150),key:e.key,title:txt(e.title,100),team,metric,scope:team?'audition-total':'event',period:e.period==='active'?'active':'unknown',userId:uid(e.userId),name:txt(e.name,100),rank:e.rank,points:e.points,at:e.at,previousRank:positive(e.previousRank),priorRank:positive(e.priorRank),priorPoints:num(e.priorPoints),priorAt:Number.isFinite(e.priorAt)&&e.priorAt<e.at&&e.at-e.priorAt<=600000?e.priorAt:null,deltaPoints:Number.isSafeInteger(e.deltaPoints)?e.deltaPoints:null,stale:e.stale===true||now-e.at>180000};};
 const kohaku=arr(d.eventNews?.kohaku,2).filter(g=>['kohaku-event-red','kohaku-event-white'].includes(g?.key)&&g.source==='https://live.nicovideo.jp/watch/lv351700250').map(g=>{const at=Date.parse(g.checkedAt||''),rows=Number.isFinite(at)&&at<=now?arr(g.rows,1000).filter((r,i)=>r?.rank===i+1&&uid(r.userId)&&num(r.points)!==null&&txt(r.name)).map(r=>({rank:r.rank,userId:uid(r.userId),name:txt(r.name,100),points:r.points})):[];const final=g.status==='final'&&g.finalConfirmed===true&&at>=Date.parse('2026-11-30T00:00:00+09:00')&&rows.length>=15&&rows.length===g.rows.length&&new Set(rows.map(r=>r.userId)).size===rows.length;return {key:g.key,team:g.key.endsWith('-red')?'紅組':'白組',status:final?'final':rows.length?'provisional':'pending',finalConfirmed:final,checkedAt:rows.length?g.checkedAt:null,source:g.source,rows};});
 const audition=arr(d.eventNews?.audition,2).filter(g=>['202611-kohaku-aka','202611-kohaku-shiro'].includes(g?.key)).map(g=>({key:g.key,team:g.key.endsWith('-aka')?'紅組':'白組',status:['api','imported'].includes(g.status)?g.status:'pending',checkedAt:Number.isFinite(Date.parse(g.checkedAt))&&Date.parse(g.checkedAt)<=now?g.checkedAt:null,stale:g.stale===true,finalConfirmed:g.finalConfirmed===true&&g.status==='api'&&Date.parse(g.checkedAt)>=Date.parse('2026-11-30T00:00:00+09:00')&&Date.parse(g.checkedAt)<=now,rows:Number.isFinite(Date.parse(g.checkedAt))&&Date.parse(g.checkedAt)<=now?arr(g.rows,3000).filter(r=>positive(r?.rank)&&uid(r.userId)&&num(r.points)!==null&&txt(r.name)).map(r=>({rank:r.rank,userId:uid(r.userId),name:txt(r.name,100),points:r.points})):[]}));
 const eventKey=k=>/^20\d{2}(?:0[1-9]|1[0-2])-(?:giftevent|nicoadevent|event|kohaku)-[a-z0-9_-]{1,100}$/i.test(k||'');
 const eventNews={audition,standings:arr(d.eventNews?.standings,12000).map(e=>eventLine(e)).filter(Boolean),latestStandings:arr(d.eventNews?.latestStandings??d.eventNews?.standings,12000).map(e=>eventLine(e)).filter(Boolean),changes:arr(d.eventNews?.changes,50).map(e=>eventLine(e)).filter(Boolean),history:arr(d.eventNews?.history,500).map(e=>eventLine(e,86400000)).filter(Boolean),events:Array.isArray(d.eventNews?.events)?arr(d.eventNews.events,12).filter(e=>eventKey(e?.key)).map(e=>({key:e.key,period:['ended','upcoming','entry','active'].includes(e.period)?e.period:'unknown',start:Number.isFinite(e.start)?e.start:txt(e.start,60),end:Number.isFinite(e.end)?e.end:txt(e.end,60)})):undefined,endedKeys:arr(d.eventNews?.endedKeys,12).filter(eventKey),kohaku,complete:false};
 // Match campaign metadata by ID; the event standings may have no dates of their own.
 const rawCatalog=arr(d.eventNews?.catalog162,100),phases=arr(d.eventNews?.lifecycle164,120);
 const date257=v=>{const n=typeof v==='number'?v:typeof v==='string'?Date.parse(v):NaN;return Number.isSafeInteger(n)&&n>0&&n<8640000000000000?n:null;};
 eventNews.catalog162=rawCatalog.filter(e=>eventKey(e?.key)&&!e.key.includes('-kohaku-')&&(!e.scoreScope||e.scoreScope==='event')&&['gift','advertising'].includes(e.metric)).map(e=>{
  const url='https://koken.nicovideo.jp/campaign/event/'+e.key;
  const articleUrl163=/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}(?:\.html)?\/?$/.test(e.articleUrl163||'')?e.articleUrl163:null;
  const hints=phases.filter(x=>x?.url===url||articleUrl163&&x?.url===articleUrl163);
  const start=date257(e.start??e.startAt)??date257(hints[0]?.start),end=date257(e.end??e.endAt)??date257(hints[0]?.end);
  const states=[e.lifecycle164,e.period,...hints.map(h=>h.phase)];
  const period=e.finalConfirmed||e.final||eventNews.endedKeys.includes(e.key)||states.includes('ended')||end&&now>=end?'ended':
   start&&start>now?states.includes('entry')?'entry':'upcoming':start&&end&&start<end?'active':
   states.includes('entry')?'entry':states.includes('upcoming')?'upcoming':states.includes('active')?'active':'unknown';
  const image=e.thumbnailUrl||e.bannerUrl||e.imageUrl;
  return {key:e.key,title:txt(e.title,180),metric:e.metric,url,articleUrl163,period,start,end,bannerUrl:image?eventImage257(image):null};
 });
 const adRankings=arr(d.adRankings,100).filter(r=>/^(user|ch):[1-9][0-9]{0,14}$/.test(r?.owner||'')&&positive(r.rank)&&positive(r.points)&&positive(r.programs)&&Number.isFinite(r.since)&&r.since>0&&r.since<=now&&Number.isFinite(r.checkedAt)&&r.checkedAt<=now&&r.checkedAt>=r.since-240000).map(r=>({owner:r.owner,name:txt(r.name,100),rank:r.rank,points:r.points,programs:r.programs,since:r.since,checkedAt:r.checkedAt}));
 const revenueRankings=arr(d.revenueRankings,100).filter(r=>/^(user|ch):[1-9][0-9]{0,14}$/.test(r?.owner||'')&&positive(r.rank)&&num(r.points)!==null).map(r=>({owner:r.owner,name:txt(r.name,100),rank:r.rank,points:r.points,checkedAt:num(r.checkedAt)}));const revenueNews=arr(d.revenueNews,100).filter(e=>validId(e?.id)&&gift(e)).map(e=>({...gift(e),...common(e),program:txt(e.program),totalPoints:num(e.totalPoints),revenueRank:positive(e.revenueRank)}));
 const roster=d.liveRoster338,liveRoster338=roster?.status==='ok'&&Number.isFinite(roster.at)&&roster.at<=now&&now-roster.at<=180000&&Array.isArray(roster.ids)?{status:'ok',at:roster.at,ids:[...new Set(roster.ids.slice(0,2000).filter(id=>typeof id==='string'&&/^[1-9]\d{0,14}$/.test(id)))]}:undefined;
 const ad=d.adNews||{},adRows340=(rows,limit,age)=>arr(rows,limit).filter(e=>validId(e?.id)&&positive(e.delta)&&num(e.points)!==null&&e.points>=e.delta&&Number.isFinite(e.at)&&e.at<=now&&now-e.at<=age).map(e=>({id:e.id,key:txt(e.key,150),at:e.at,points:e.points,delta:e.delta,name:txt(e.name,100),userId:uid(e.userId),source:['公式一覧','公式番組ページ','公式リアルタイム統計','Cloudflare verified'].includes(e.source)?e.source:null})),adNews={status:['ok','stale','waiting'].includes(ad.status)?ad.status:'waiting',events:adRows340(ad.events,100,600000),history:adRows340(ad.history,500,86400000),historyWindowSeconds:86400,historyLimit:500};
 return {status:'ok',checkedAt:d.checkedAt,liveRoster338,adNews,observed:num(d.observed)??0,complete:false,events,rows,rankings,types,eventNews,revenueRankings,revenueNews,adRankings,coverage:{programs:num(d.coverage?.programs),events:num(d.coverage?.events),unknownNames:num(d.coverage?.unknownNames),truncated:d.coverage?.truncated===true}};
}
// Event listings only. Never forward arbitrary links or upstream HTML.
function eventImage257(value){
 if(typeof value!=='string'||!value.trim()||value.length>1500)return null;
 try{
  const u=new URL(value.trim().replaceAll('&amp;','&'),'https://site.live.nicovideo.jp/event.html');
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!/(^|\.)(?:nimg\.jp|simg\.jp|nicovideo\.jp)$/.test(u.hostname)||!/\.(?:png|jpe?g|gif|webp|avif)$/i.test(u.pathname)||/no[-_]?image|placeholder|spacer|\/logo[.\-_]/i.test(u.pathname))return null;
  return u.href;
 }catch{return null;}
}
function eventCards257(raw){
 const list=String(raw).slice(0,2097152).replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi,'');
 const attr=(s,k)=>new RegExp('(?:^|\\s)'+k+'\\s*=\\s*(["\'])(.*?)\\1','i').exec(s)?.[2]?.replaceAll('&amp;','&')||'';
 const results=new Map(),conflict=new Set();
 for(const m of list.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li\s*>/gi)){
  if(!attr(m[1],'class').split(/\s+/).includes('event-EventList_Item'))continue;
  const state=attr(m[1],'data-status'),card=[...m[2].matchAll(/<a\b([^>]*)>/gi)].find(x=>attr(x[1],'class').split(/\s+/).includes('event-Card'));
  if(!card)continue;
  const url=officialEventUrl120(attr(card[1],'href'));if(!url)continue;
  const label=[...m[2].matchAll(/<span\b([^>]*)>/gi)].find(x=>attr(x[1],'data-label')==='status');
  if(state!=='open'||label&&attr(label[1],'data-status')&&attr(label[1],'data-status')!==state){conflict.add(url);continue;}
  const name=m[2].match(/<span\b[^>]*\bevent-Card_Title\b[^>]*>([\s\S]*?)<\/span\s*>/i)?.[1];
  const img=[...m[2].matchAll(/<(?:img|source)\b([^>]*)>/gi)].map(x=>x[1]);
  const title=clean(name||attr(img[0]||'','alt'),180);
  const candidates=img.flatMap(tag=>[attr(tag,'data-src'),attr(tag,'data-original'),attr(tag,'src'),attr(tag,'srcset').split(/[\s,]/)[0]]);
  for(const item of m[2].matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/gi))candidates.push(item[1]);
  const bannerUrl=candidates.map(eventImage257).find(Boolean)||null;
  if(title)results.set(url,{url,title,bannerUrl,period:'active'});
 }
 return [...results.values()].filter(x=>!conflict.has(x.url)).slice(0,80);
}
// Official Nico event banners: read the exact public endpoint used by event.html,
// then expose only validated active/entry event metadata and the official image.
function safeOfficialEventCards257(raw,now=Date.now()){
 const rows=raw?.data?.eventBanners;if(raw?.meta?.status!==200||!Array.isArray(rows)||rows.length>150)return [];
 const time=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):null;
 const out=[],seen=new Set(),phase={ACTIVE:'active',PREPARING:'entry',OPEN:'upcoming',WAITING:'upcoming',ENDED:'ended'};
 for(const e of rows){if(!e||typeof e.displayName!=='string')continue;const url=e.links?.url;if(typeof url!=='string'||!/^https:\/\/(?:blog\.nicovideo\.jp\/niconews\/\d{1,12}|koken\.nicovideo\.jp\/campaign\/event\/[a-z0-9_-]{2,101})$/.test(url))continue;
  const schedule=e.schedule||{},end=time(schedule.endTime),start=time(schedule.activeTime),current=Object.hasOwn(phase,e.currentStatus)?phase[e.currentStatus]:'unknown';
  // Match site.live.nicovideo.jp event.js. A future activeTime is normal during PREPARING (entry).
  // Never advertise a completed event, including contradictory/stale status.
  const period=current==='ended'||end!==null&&end<=now?'ended':current==='active'&&start!==null&&start>now?'upcoming':current;
  const images=Array.isArray(e.images)?e.images.slice(0,20):[];
  const bannerUrl=[...images.filter(x=>x?.imageType==='WIDE'),...images.filter(x=>x?.imageType==='STANDARD'),...images].map(x=>eventImage257(x?.url)).find(Boolean)||null;
  if(!['active','entry','upcoming'].includes(period)||seen.has(url))continue;seen.add(url);
  out.push({id:e.id,title:clean(e.displayName,180),url,period,start,end,openAt:time(schedule.openTime),officialPhase:current,bannerUrl,canEntry:period==='active'&&e.canEntry===true,source:'ニコニコ公式イベント一覧'});
 }
 return out.sort((a,b)=>({active:0,entry:1,upcoming:2,unknown:3}[a.period]-({active:0,entry:1,upcoming:2,unknown:3}[b.period]))||a.title.localeCompare(b.title,'ja'));
}
async function publicEventCards257(request){
 if(request.method!=='GET')return json({status:'error',cards:[]},405,'no-store');
 const key=new Request(new URL('/__cache/event-cards-official590',request.url));
 try{const hit=await caches.default.match(key);if(hit)return hit;}catch{}
 let result;
 try{const r=await fetch('https://api.live2.nicovideo.jp/api/v1/search/event-banners/history?limit=100&pageType=PC_HISTORY',{redirect:'manual',signal:AbortSignal.timeout(5000),headers:{accept:'application/json'}});
  if(!r.ok||!r.body||!/application\/json/i.test(r.headers.get('content-type')||'')){await r.body?.cancel();throw Error('official event feed');}
  const reader=r.body.getReader(),decoder=new TextDecoder();let raw='',size=0;try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2097152){await reader.cancel();throw Error('event feed size');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
  const cards=safeOfficialEventCards257(JSON.parse(raw),Date.now());
  result=json({status:'ok',checkedAt:Date.now(),cards},200,'public, max-age=90');
 }catch{result=json({status:'unavailable',cards:[]},200,'public, max-age=20');}
 try{await caches.default.put(key,result.clone());}catch{}return result;
}


// Discover rankings from CURRENT official event cards and their own ranking component.
// These article/key pairs were verified against the official articles; they are
// a fallback for an unavailable article, never a hardcoded active/ended schedule.
const officialActiveSeeds266={
 "https://blog.nicovideo.jp/niconews/16653":"202612-giftevent-demae32",
 "https://blog.nicovideo.jp/niconews/16422":"202612-giftevent-ccvtuber",
 "https://blog.nicovideo.jp/niconews/17735":"202612-nicoadevent-newyear",
 "https://blog.nicovideo.jp/niconews/18369":"202612-giftevent-bottle"
};
// Official banner id 885 schedule confirmed in the public event-banners endpoint.
// Use this one bounded seed only when the listing omits it; no ranking values are embedded.
function bottleFallback580(now=Date.now()){
 const start=Date.parse("2026-12-28T12:00:00+09:00"),end=Date.parse("2027-01-12T00:00:00+09:00");
 if(!Number.isFinite(now)||now<start||now>=end)return null;
 return {source:"ニコニコ公式イベント一覧",period:"active",title:"オリジナルボトル制作権もらえる！ノンアルなのに気分はVIP！年末年始ボトル祭",url:"https://blog.nicovideo.jp/niconews/18369",start,end,bannerUrl:"https://blog.nicovideo.jp/wp-content/uploads/2026/12/8c70789b93ea71c3bc8c4b358d204d70.jpg"};
}
function activeRankKey266(card,html=""){
 if(card?.source!=="ニコニコ公式イベント一覧"||card.period!=="active")return null;
 const pattern=/^20\d{4}-(?:giftevent|nicoadevent)-[a-z0-9_-]{1,90}$/;
 const direct=/^https:\/\/koken\.nicovideo\.jp\/campaign\/event\/([^/?#]+)$/.exec(card.url||"")?.[1];
 if(direct&&pattern.test(direct))return direct;
 if(!/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}$/.test(card.url||""))return null;
 const keys=new Set();
 for(const m of String(html).slice(0,2097152).replace(/&amp;/g,"&").matchAll(/https:\/\/audition\.nicovideo\.jp\/(?:web-components\/entries\/ranking\.js|embedded\/ranking)\?[^"'<>\\\s]+/gi)){
  try{const u=new URL(m[0]),k=u.searchParams.get("key");if(u.searchParams.getAll("key").length===1&&u.searchParams.get("fixed_result")!=="true"&&pattern.test(k||""))keys.add(k);}catch{}
 }
 if(keys.size===1)return [...keys][0];
 if(keys.size>1)return null;
 return officialActiveSeeds266[card.url]||null;
}
function activeRankPage266(raw){
 const rows=raw?.data?.entry_items,total=raw?.data?.total_count;
 if(raw?.meta?.status!==200||!Array.isArray(rows)||rows.length>100||!Number.isSafeInteger(total)||total<rows.length||total>100000)return null;
 const seen=new Set(),out=[];
 for(const e of rows){
  if(e?.item_type!=="user"||e.status!=="enable"||!Number.isSafeInteger(e.rank)||e.rank<1||!Number.isSafeInteger(e.total_score)||e.total_score<0)continue;
  const id=String(e.item_id??"");if(!/^[1-9]\d{0,14}$/.test(id)||seen.has(id)||typeof e.name!=="string"||!e.name.trim())continue;seen.add(id);
  const avatar=typeof e.thumbnail_url==="string"&&e.thumbnail_url.length<400&&new RegExp("^https://img\\.nicoprofile\\.nimg\\.jp/usericon/\\d+/"+id+"\\.(?:jpg|png|webp)(?:\\?\\d+)?$","i").test(e.thumbnail_url)?e.thumbnail_url:undefined;
  out.push({userId:id,rank:e.rank,points:e.total_score,name:clean(e.name,100),...(avatar?{avatar}:{})});
 }
 return {rows:out,total};
}
function activeEventChanges275(previous,current,now=Date.now()){
 if(current?.status!=='ok'||current.period!=='active'||!Number.isSafeInteger(current.fetchedAt)||current.fetchedAt>now+30000)return [];
 const at=current.fetchedAt,prior=previous?.fetchedAt,comparable=previous?.status==='ok'&&previous.key===current.key&&previous.period==='active'&&Number.isSafeInteger(prior)&&prior<at&&at-prior<=600000;
 const out=[],seen=new Set(),add=e=>{const id=[e.key,e.userId,e.at,e.rank,e.points].join('|');if(seen.has(id))return;seen.add(id);out.push(e);};
 if(comparable){
  const old=new Map((previous.rows||[]).map(r=>[r.userId,r]));
  for(const r of current.rows||[]){const p=old.get(r.userId);if(!p||!Number.isSafeInteger(p.rank)||!Number.isSafeInteger(p.points)||!Number.isSafeInteger(r.rank)||!Number.isSafeInteger(r.points)||r.points<0||p.points<0||p.rank<1||r.rank<1||r.rank===p.rank&&r.points<=p.points)continue;
   add({id:current.key+':'+r.userId,key:current.key,title:current.title,metric:current.metric,scope:'event',period:'active',userId:r.userId,name:r.name,rank:r.rank,points:r.points,at,previousRank:p.rank,priorRank:p.rank,priorPoints:p.points,priorAt:prior,deltaPoints:r.points-p.points,stale:false,source:'ニコニコ公式イベントランキング'});
  }
 }
 if(previous?.key===current.key)for(const e of Array.isArray(previous.changes)?previous.changes:[])if(e?.key===current.key&&e.period==='active'&&e.metric===current.metric&&Number.isSafeInteger(e.at)&&e.at<=now&&now-e.at<=86400000&&Number.isSafeInteger(e.priorAt)&&e.priorAt<e.at&&e.at-e.priorAt<=600000&&Number.isSafeInteger(e.previousRank)&&e.previousRank>0&&Number.isSafeInteger(e.rank)&&e.rank>0&&Number.isSafeInteger(e.points)&&e.points>=0&&/^[1-9]\d{0,14}$/.test(e.userId||''))add(e);
 return out.sort((a,b)=>b.at-a.at||Number(a.rank===a.previousRank)-Number(b.rank===b.previousRank)||a.rank-b.rank).slice(0,100);
}
async function activeEventRanks266(request){
 if(request.method!=="GET")return json({status:"error",events:[]},405);
 const cache=name=>new Request(new URL("/__cache/"+name,request.url)),key=cache("active-event-ranks395");
 try{const hit=await caches.default.match(key);if(hit)return hit;}catch{}
 try{
  const list=await (await publicEventCards257(request)).json();
  const listed=list?.status==="ok"&&Array.isArray(list.cards),all=listed?list.cards:[],cards=all.filter(c=>c?.period==="active"),bottle=bottleFallback580();
  if(bottle&&!all.some(c=>c?.url===bottle.url||activeRankKey266(c)==="202612-giftevent-bottle"))cards.push(bottle);
  if(!listed&&!cards.length)return json({status:"unavailable",events:[]},200,"no-store");
  const discovered=await Promise.all(cards.map(async card=>{
   let direct=activeRankKey266(card);if(direct)return {card,key:direct};
   if(!/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}$/.test(card.url||""))return null;
   const game=card.url===GAME_SCORE_ARTICLE395,lookup=cache((game?"active-event-game395/":"active-event-key266/")+card.url.split("/").at(-1));
   try{const hit=await caches.default.match(lookup);if(hit){const d=await hit.json();return d.key||d.scoreboard?{card,key:d.key,scoreboard:d.scoreboard}:null;}}catch{}
   let k=null,scoreboard=null;try{const html=await cfNicoPublicRead121(card.url,2097152);k=activeRankKey266(card,html);if(game)scoreboard=parseOfficialGameScores395(card,html);}catch{}
   try{await caches.default.put(lookup,json({key:k,scoreboard},200,k&&!game?"public, max-age=1800":"public, max-age=300"));}catch{}
   return k||scoreboard?{card,key:k,scoreboard}:null;
  }));
  const scoreboards=discovered.map(e=>e?.scoreboard).filter(Boolean),seen=new Set(),targets=discovered.filter(e=>e?.key&&!seen.has(e.key)&&seen.add(e.key));
  const events=await Promise.all(targets.map(async ({card,key:k})=>{
   const metric=k.includes("-nicoadevent-")?"advertising":"gift",base={key:k,title:card.title,url:card.url,articleUrl163:card.url,officialArticleUrl266:card.url,period:"active",category:metric==="gift"?"gift":"ad-campaign",metric,scoreScope:"event",start:card.start,end:card.end,bannerUrl:card.bannerUrl,source:"ニコニコ公式イベントランキング"};
   const saved=cache("active-event-rows268/"+k);
   const read=async page=>activeRankPage266(JSON.parse(await cfNicoPublicRead121("https://audition.nicovideo.jp/capi/v1/auditions/"+k+"/rankings?limit=100&page="+page,2097152)));
   try{
    const first=await read(1);if(!first)throw Error("rankings");
    const rows=[...first.rows],ids=new Set(rows.map(r=>r.userId)),ranks=new Map(rows.map(r=>[r.rank,r.points]));let total=first.total;
    // Pages can change while the event is running. Keep consistent observed rows rather than discarding
    // the entire second page when a user crosses the page boundary. Never invent a rank or a score.
    const pages=Math.min(2,Math.max(0,Math.ceil(first.total/100)-1));
    const more=await Promise.all(Array.from({length:pages},(_,i)=>read(i+2).catch(()=>null)));
    const add=part=>{if(!part)return;total=Math.max(total,part.total);for(const r of part.rows){if(ids.has(r.userId)||ranks.has(r.rank)&&ranks.get(r.rank)!==r.points||rows.length>=300)continue;ids.add(r.userId);ranks.set(r.rank,r.points);rows.push(r);}};
    for(const part of more)add(part);
    // An alternative official representation can recover an incomplete page from a transient cache
    // or upstream error. Bound the retry to one missing page and preserve the first observation.
    if(rows.length<Math.min(total,300)&&pages){const page=more.findIndex(x=>!x||x.rows.every(r=>first.rows.some(f=>f.userId===r.userId)))+2, retryPage=page>=2?page:pages+1;try{add(activeRankPage266(JSON.parse(await cfNicoPublicRead121("https://audition.nicovideo.jp/capi/v1/auditions/"+k+"/rankings?limit=100&page="+retryPage+"&related_items=owned_contents",2097152))));}catch{}}
    const event={...base,status:"ok",fetchedAt:Date.now(),rows:rows.sort((a,b)=>a.rank-b.rank),totalCount:total,partial:rows.length<total};
    let previous=null;try{const hit=await caches.default.match(saved);if(hit)previous=await hit.json();}catch{}
    event.changes=activeEventChanges275(previous,event);

    try{await caches.default.put(saved,json(event,200,"public, max-age=600"));}catch{}
    return event;
   }catch{
    try{const hit=await caches.default.match(saved);if(hit){const x=await hit.json();if(x.key===k&&Date.now()-x.fetchedAt<=600000)return {...x,...base,stale:true};}}catch{}
    return {...base,status:"pending",rows:[]};
   }
  }));
  const result=json({status:"ok",checkedAt:Date.now(),events,scoreboards,...(!listed?{partial:true,listingUnavailable:true}:{})},200,"public, max-age=50");
  try{await caches.default.put(key,result.clone());}catch{}
  return result;
 }catch{return json({status:"unavailable",events:[]},200,"no-store");}
}

// An individual campaign or its announcement may supply dates even when the
// aggregate data has none. Only accept a bounded, explicitly labelled period.
function campaignPeriod259(html,url){
 const source=String(html||'').slice(0,1048576),dates=[];
 const save=(start,end)=>{if(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start<end&&end-start<100*86400000)dates.push({start,end});};
 for(const m of source.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi)){
  try{
   const x=JSON.parse(m[1]);if(x?.['@type']!=='Event'||x.url&&x.url!==url)continue;
   if([x.startDate,x.endDate].every(d=>typeof d==='string'&&/T\d\d:\d\d.*(?:Z|[+-]\d\d:\d\d)$/.test(d)))save(Date.parse(x.startDate),Date.parse(x.endDate));
  }catch{}
 }
 const text=clean(source.replace(/<(?:style|script)\b[^>]*>[\s\S]*?<\/(?:style|script)\s*>/gi,''),160000).normalize('NFKC');
 const match=/(?:開催期間|イベント期間|ランキング集計期間|実施期間)\s*[:：]?\s*(20\d\d)[年\/.\-](\d\d?)[月\/.\-](\d\d?)日?\s*(?:\([月火水木金土日祝・]+\))?\s*(\d\d?):(\d\d)\s*(?:~|〜|から|－|–|-)\s*(?:(20\d\d)[年\/.\-])?(\d\d?)[月\/.\-](\d\d?)日?\s*(?:\([月火水木金土日祝・]+\))?\s*(\d\d?):(\d\d)/g;
 const stamp=(y,m,d,h,n)=>{const t=Date.UTC(+y,+m-1,+d,+h,+n),dt=new Date(t);return dt.getUTCMonth()===+m-1&&dt.getUTCDate()===+d&&dt.getUTCHours()===+h&&dt.getUTCMinutes()===+n?t-32400000:NaN;};
 const endYear=m=>m[6]||String(+m[1]+(+m[2]===12&&+m[7]===1?1:0));
 for(const m of text.matchAll(match))save(stamp(...m.slice(1,6)),stamp(endYear(m),...m.slice(7,11))+60000);
 const statement=/ニコニコでは\s*(20\d\d)年\s*(\d\d?)月\s*(\d\d?)日\s*(?:\([月火水木金土日祝・]+\))?\s*(\d\d?):(\d\d)\s*(?:~|〜|から|－|–|-)\s*(?:(20\d\d)年\s*)?(\d\d?)月\s*(\d\d?)日\s*(?:\([月火水木金土日祝・]+\))?\s*(\d\d?):(\d\d)\s*の期間に/g;
 for(const m of text.matchAll(statement))save(stamp(...m.slice(1,6)),stamp(endYear(m),...m.slice(7,11))+60000);
 const times=dates.length&&dates.every(t=>t.start===dates[0].start&&t.end===dates[0].end)?dates[0]:{};
 const title=clean(source.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]||'',500).normalize('NFKC');
 const resultAnnounced=/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d+$/.test(url)&&/(?:ギフトイベント|ニコニ広告イベント)/.test(title)&&/結果発表\s*[|｜]\s*ニコニコインフォ\s*$/.test(title);
 let bannerUrl=null;
 for(const m of source.matchAll(/<meta\b[^>]*>/gi)){
  const attrs=Object.fromEntries([...m[0].matchAll(/\s([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map(t=>[t[1].toLowerCase(),t[3]]));
  if(!['og:image','twitter:image','og:image:secure_url'].includes(attrs.property||attrs.name)||!attrs.content)continue;
  try{
   const candidate=eventImage257(new URL(attrs.content,url).href);
   if(candidate&&!/default|usericon|dummy|common\/ogp/i.test(candidate)){bannerUrl=candidate;break;}
  }catch{}
 }
 return {...times,...(resultAnnounced?{period:'ended'}:{}),bannerUrl};
}
function giftNoticeKey590(card,html=''){
 const pattern=/^20\d{4}-(?:giftevent|nicoadevent)-[a-z0-9_-]{1,90}$/;
 if(card?.source!=='ニコニコ公式イベント一覧')return null;
 const direct=/^https:\/\/koken\.nicovideo\.jp\/campaign\/event\/([^/?#]+)$/.exec(card.url||'')?.[1];if(direct&&pattern.test(direct))return direct;
 if(!/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}$/.test(card.url||''))return null;
 const keys=new Set();for(const m of String(html).slice(0,2097152).replace(/&(?:amp|#0*38);/gi,'&').matchAll(/https:\/\/audition\.nicovideo\.jp\/(?:web-components\/entries\/(?:ranking|entry|recent-contents-live)\.js|embedded\/ranking)\?[^"'<>\\\s]+/gi)){try{const u=new URL(m[0]),k=u.searchParams.get('key');if(u.searchParams.getAll('key').length===1&&pattern.test(k||''))keys.add(k);}catch{}}
 if(keys.size===1)return [...keys][0];if(keys.size>1)return null;
 // These article/key identities were independently checked in the official embedded components.
 return officialActiveSeeds266[card.url]||{"https://blog.nicovideo.jp/niconews/18403":"202701-giftevent-banner_model","https://blog.nicovideo.jp/niconews/19521":"202701-nicoadevent-fukubukuro"}[card.url]||null;
}
function finalGiftNotice590(e,now){
 const time=x=>typeof x==='number'?x:Date.parse(x||''),publishedAt=time(e?.finalAnnouncedAt),at=time(e?.fetchedAt);
 if(e?.metric!=='gift'||!/^20\d{4}-giftevent-[a-z0-9_-]{1,90}$/.test(e.key||'')||e.period!=='ended'||e.status!=='ok'||e.stale||e.final!==true||e.finalConfirmed!==true||!Array.isArray(e.rows)||!e.rows.length||!Number.isSafeInteger(publishedAt)||publishedAt<=0||publishedAt>now||!Number.isSafeInteger(at)||at>now+30000)return null;
 const url=String(e.officialArticleUrl266||e.articleUrl163||'');if(!/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}$/.test(url))return null;
 return {id:e.key,title:String(e.title||e.key).slice(0,180),url,publishedAt,confirmed:true};
}
let nicoEventNoticePending590=null;
async function nicoEventNoticeFeed590(request,ctx){
 if(request.method!=='GET')return json({status:'error'},405,'no-store');
 const origin=new URL(request.url).origin,cache=name=>new Request(origin+'/__cache/'+name),key=cache('nico-event-notices590');
 try{const hit=await caches.default.match(key);if(hit)return hit;}catch{}
 if(nicoEventNoticePending590)return json(await nicoEventNoticePending590,200,'public,max-age=120');
 nicoEventNoticePending590=(async()=>{const now=Date.now(),resultPromise=(async()=>{try{const d=await (await cfGiftEvents121(request,ctx)).json(),at=typeof d.checkedAt==='number'?d.checkedAt:Date.parse(d.checkedAt||'');if(d.status==='ok'&&Number.isSafeInteger(at)&&at<=Date.now()+30000&&Date.now()-at<=360000&&Array.isArray(d.events))return {status:'ok',checkedAt:at,rows:d.events.map(e=>finalGiftNotice590(e,Date.now())).filter(Boolean)};}catch{}return null;})(),list=await (await publicEventCards257(request)).json().catch(()=>null),rows=[];let partial=false;
  if(list?.status==='ok'&&Number.isSafeInteger(list.checkedAt)&&list.checkedAt<=now+30000&&now-list.checkedAt<=360000&&Array.isArray(list.cards)&&list.cards.length&&list.cards.length<=150){
   const seen=new Set();let budget=12;
   const classify=async c=>{
    if(c?.source!=='ニコニコ公式イベント一覧'||!['active','entry','upcoming'].includes(c.period)||!Number.isSafeInteger(c.start)||!Number.isSafeInteger(c.end)||c.start>=c.end)return;
    let k=giftNoticeKey590(c),article=/^https:\/\/blog\.nicovideo\.jp\/niconews\/(\d{1,12})$/.exec(c.url||'')?.[1];if(!k&&article){const a=cache('nico-notice-event-kind590/'+article);let memo=null;try{const existing=await caches.default.match(cache('active-event-key266/'+article));if(existing){const d=await existing.json();if(/^20\d{4}-(?:giftevent|nicoadevent)-[a-z0-9_-]{1,90}$/.test(d.key||''))k=d.key;}const hit=await caches.default.match(a);if(hit)memo=await hit.json();}catch{}
     if(!k&&memo?.key)k=memo.key;else if(!k&&memo?.failed)partial=true;else if(!k&&!memo){if(budget<=0){partial=true;return;}budget--;try{k=giftNoticeKey590(c,await cfNicoPublicRead121(c.url,2097152));await caches.default.put(a,json({key:k},200,'public,max-age=21600'));}catch{partial=true;try{await caches.default.put(a,json({failed:true},200,'public,max-age=300'));}catch{}}}}
    if(!/^20\d{4}-giftevent-[a-z0-9_-]{1,90}$/.test(k||'')||seen.has(k))return;seen.add(k);
    rows.push({id:k,title:String(c.title||k).slice(0,180),url:c.url,phase:c.period,openAt:Number.isSafeInteger(c.openAt)?c.openAt:null,startAt:c.start,endAt:c.end,officialActive:c.officialPhase==='active'&&c.period==='active'&&c.start<=now&&now<c.end});
   };for(let i=0;i<list.cards.length;i+=3)await Promise.all(list.cards.slice(i,i+3).map(classify));
  }
  const listingOk=list?.status==='ok'&&Number.isSafeInteger(list.checkedAt)&&Array.isArray(list.cards)&&list.cards.length>0&&now-list.checkedAt<=360000;
  const results=await resultPromise;
  return {status:listingOk?'ok':'unavailable',checkedAt:listingOk?list.checkedAt:null,rows,partial,results};
 })();
 try{const result=await nicoEventNoticePending590;try{await caches.default.put(key,json(result,200,result.status==='ok'?'public,max-age=180':'public,max-age=30'));}catch{}return json(result,200,'public,max-age=120');}finally{nicoEventNoticePending590=null;}
}

async function campaignDetails259(request){
 if(request.method!=='GET')return json({status:'error'},405,'no-store');
 const cache=name=>new Request(new URL('/__cache/'+name,request.url));
 const key=cache('campaign-details266b');
 try{
  const hit=await caches.default.match(key);if(hit)return hit;
  const doc=await caches.default.match(cache('nico-gift-news-last-good-ad338'));
  if(!doc)return json({status:'pending',items:[]},200,'no-store');
  const data=await doc.json(),feed=data.eventNews||{},now=Date.now(),seen=new Set(),items=[];
  if(data.status!=='ok'||now-data.checkedAt>300000)return json({status:'pending',items:[]},200,'no-store');
  for(const row of [...(feed.latestStandings||[]),...(feed.standings||[])]){
   const k=row.key;
   if(!/^20\d{4}-(?:giftevent|nicoadevent)-[a-z0-9_-]{1,90}$/.test(k)||seen.has(k)||feed.endedKeys?.includes(k)||now-row.at>600000)continue;
   const meta=feed.catalog162?.find(x=>x.key===k);
   if(['ended','upcoming','entry'].includes(meta?.period))continue;
   items.push({key:k,article:meta?.articleUrl163});seen.add(k);
  }
  const allowed=items.sort((a,b)=>Number(a.key.includes('nicoadevent'))-Number(b.key.includes('nicoadevent'))).slice(0,5);
  const verifiedClosed266={'202612-giftevent-neo-gateway':'https://blog.nicovideo.jp/niconews/16537','202611-giftevent-banner_model':'https://blog.nicovideo.jp/niconews/14605','202612-nicoadevent-xmas':'https://blog.nicovideo.jp/niconews/16877','202611-nicoadevent-nabe':'https://blog.nicovideo.jp/niconews/15133'};
  const details=await Promise.all(allowed.map(async e=>{
   const page='https://koken.nicovideo.jp/campaign/event/'+e.key;
   const url=/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}$/.test(e.article||'')?e.article:page;
   const verified=verifiedClosed266[e.key]===url;try{return {key:e.key,...(verified?{period:'ended'}:{}),...campaignPeriod259(await cfNicoPublicRead121(url,1048576),url)};}catch{return {key:e.key,...(verified?{period:'ended'}:{})};}
  }));
  // Ignore a shared brand image returned on several unrelated campaign pages.
  const filtered=details.filter(x=>x.start||x.period||x.bannerUrl).map(x=>x.bannerUrl&&details.some(y=>x!==y&&x.bannerUrl===y.bannerUrl)?{...x,bannerUrl:null}:x);
  const result=json({status:'ok',checkedAt:now,items:filtered},200,'public, max-age=300');
  try{await caches.default.put(key,result.clone());}catch{}
  return result;
 }catch{return json({status:'unavailable',items:[]},200,'no-store');}
}

async function cfGiftNews180(request,ctx){
 if(request.method!=='GET')return json({status:'error'},405,'no-store');
 const key=new Request(new URL('/__cache/nico-gift-news-ad338',request.url)),backup=new Request(new URL('/__cache/nico-gift-news-last-good-ad338',request.url));
 try{const hit=await caches.default.match(key);if(hit)return hit;}catch{}
 let result;
 try{const r=await fetch(HOME_RANKING_ORIGIN+'/api/nico-gift-news',{headers:{accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(8000)});if(!r.ok||!r.body||!/^application\/json\b/i.test(r.headers.get('content-type')||'')){await r.body?.cancel();throw Error('home response');}const reader=r.body.getReader(),decoder=new TextDecoder();let raw='',size=0;try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>12*1024*1024){await reader.cancel();throw Error('size');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}const source=JSON.parse(raw),data=safeGiftNews180(source);if(!HOME_ARCHIVE_PRIMARY308&&ctx?.exports?.RankingLiveHub)ctx.waitUntil((async()=>{const profiles=eventDirectoryRows307(source);if(profiles.length)ctx.waitUntil(creatorHub292(ctx,'nico').fetch('https://internal/creator-directory-307?platform=nico',{method:'POST',body:JSON.stringify({events:profiles})}).catch(()=>{}));const archive=historicalGiftBatch304(source);if(!archive)return;const r=await creatorGiftHub302(ctx).fetch('https://internal/creator-gifts-302',{method:'POST',body:JSON.stringify(archive)});if(!r.ok)throw Error('gift archive');})().catch(()=>{}));result=json(data,200,'public, max-age=10');try{await caches.default.put(backup,json(data,200,'public, max-age=300'));}catch{}}catch(e){if(ctx)ctx.waitUntil(cfRecordError191(ctx,request,'gift-relay',e));try{const previous=await caches.default.match(backup);if(previous){const data=await previous.json(),age=Date.now()-data.checkedAt;if(data.status==='ok'&&Number.isFinite(age)&&age>=0&&age<=300000)result=json({...data,status:'stale'},200,'public, max-age=5');}}catch{}if(!result)result=json({status:'unavailable',events:[],rows:[]},200,'public, max-age=5');}
 try{await caches.default.put(key,result.clone());}catch{}return result;
}

function rankingErrorCode191(e){
 const msg=String(e?.message||'');
 return e?.name==='TimeoutError'||e?.name==='AbortError'?'timeout':/^HTTP [1-5]\d\d$/.test(msg)?msg:(msg==='size'||msg==='home size')?'response-limit':msg==='invalid gift news'?'invalid-response':msg==='home response'?'upstream-response':'network-failure';
}
async function cfRecordError191(ctx,request,area,e){
 if(!ctx||!['gift-relay','home-ranking'].includes(area))return;
 try{const code=rankingErrorCode191(e),key=new Request(new URL('/__cache/diagnostic-r191/'+area+'/'+encodeURIComponent(code),request.url));if(await caches.default.match(key))return;
 const ns=ctx.exports.RankingLiveHub,r=await ns.get(ns.idFromName('shared-rankings-v1')).fetch('https://internal/ranking-error-log',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({area,code})});
 if(r.ok)await caches.default.put(key,new Response('1',{headers:{'cache-control':'public, max-age=300'}}));
 }catch{}
}
function nextErrorLog191(old,entry,now=Date.now()){
 const allowed=['gift-relay','home-ranking'],validCode=x=>['timeout','response-limit','invalid-response','upstream-response','network-failure'].includes(x)||/^HTTP [1-5]\d\d$/.test(x||'');
 const rows=(Array.isArray(old)?old:[]).filter(x=>x&&allowed.includes(x.area)&&validCode(x.code)&&Number.isFinite(x.at)&&x.at<=now&&now-x.at<=604800000).slice(-200);
 if(!entry||!allowed.includes(entry.area)||!validCode(entry.code))return {rows,changed:false};
 const last=rows.findLast(x=>x.area===entry.area&&x.code===entry.code);
 if(last&&now-last.at<300000)return {rows,changed:false};
 rows.push({at:now,area:entry.area,code:entry.code,revision:SITE_REVISION,source:'cloudflare'});return {rows:rows.slice(-200),changed:true};
}


function safeKickGiftRelay146(raw,news,now=Date.now()){
 const key=news?'events':'rows',empty={schema:1,status:'unavailable',complete:false,[key]:[]};
 if(raw?.schema!==1||!['ok','saved','unavailable'].includes(raw.status)||!Array.isArray(raw[key])||raw[key].length>50||raw.status==='unavailable')return empty;
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:null,rank=n=>Number.isSafeInteger(n)&&n>=1&&n<=50?n:null,stamp=n=>Number.isSafeInteger(n)&&n>0&&n<=now+30000?n:null,slug=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/.test(v)?v:null,bid=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v)?v:null;
 const out=[],seen=new Set();
 for(const x of raw[key]){
  if(!x||typeof x!=='object')continue;
  if(news){
   const id=typeof x.id==='string'&&/^[a-f0-9]{32}$/.test(x.id)?x.id:null,channelId=bid(x.channelId),at=stamp(x.at),amount=count(x.amount);
   if(!id||seen.has(id)||!channelId||!at||at>now||now-at>86400000||!amount||!['kicks','giftSubs'].includes(x.kind))continue;
   const rankKnown=x.rankKnown===true,receivedRankKnown=x.receivedRankKnown===true,move=['UP','DOWN','KEEP','NEW','OUT','UNKNOWN'].includes(x.move)&&rankKnown&&receivedRankKnown?x.move:'UNKNOWN';
   seen.add(id);out.push({id,channelId,slug:slug(x.slug),at,amount,kind:x.kind,yen:count(x.yen),rankKnown,currentRank:rankKnown?rank(x.currentRank):null,receivedRankKnown,beforeRank:receivedRankKnown?rank(x.beforeRank):null,receivedRank:receivedRankKnown?rank(x.receivedRank):null,move,delta:move==='UNKNOWN'?null:count(x.delta)});
  }else{
   const id=bid(x.id),r=rank(x.rank),since=stamp(x.since),lastAt=stamp(x.lastAt),kicks=count(x.kicks),subscriptions=count(x.subscriptions);
   if(!id||seen.has(id)||!r||!since||!lastAt||since>lastAt||!(kicks>0||subscriptions>0))continue;
   seen.add(id);out.push({id,rank:r,slug:slug(x.slug),kicks,subscriptions,yen:count(x.yen),since,lastAt});
  }
 }
 const rateDate=typeof raw.rateDate==='string'&&/^\d{4}-\d\d-\d\d$/.test(raw.rateDate)?raw.rateDate:null;
 return {schema:1,status:raw.status,complete:false,source:'自宅サーバー・Kick公式Webhook保存分',rateDate,[key]:out};
}
async function cfKickGiftRelay146(request){
 if(request.method!=='GET')return json({status:'error'},405);
 const news=new URL(request.url).pathname==='/api/kick-gift-news',path=news?'/api/kick-gift-news':'/api/kick-gift-ranking',key=new Request(new URL('/__cache/kick-gift-relay146/'+(news?'news':'ranking'),request.url));
 try{const hit=await caches.default.match(key);if(hit)return hit;}catch{}
 let data={schema:1,status:'unavailable',complete:false,[news?'events':'rows']:[]};
 try{data=safeKickGiftRelay146(JSON.parse(await fetchBounded(HOME_RANKING_ORIGIN+path,{headers:{accept:'application/json'}},131072)),news);}catch{}
 const result=json(data,200,'public, max-age=5');try{await caches.default.put(key,result.clone());}catch{}return result;
}

function safeKickEvents143(d,now=Date.now()){function kickEventDetails293(e){
 const text=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';
 const description=text(e?.description,1200),category=text(e?.category,100),hostName=text(e?.hostName,80);
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 return {...(description?{description}:{}),...(category?{category}:{}),...(hostName?{hostName}:{}),
  ...(e?.phase==='live'&&count(e.officialViewCount)?{officialViewCount:e.officialViewCount}:{}),
  ...(e?.phase==='live'&&count(e.officialLivestreamCount)?{officialLivestreamCount:e.officialLivestreamCount}:{})};
}
const out={};for(const phase of ['live','upcoming']){const x=d?.[phase],age=now-x?.checkedAt;if(!x||!['ok','stale'].includes(x.status)||!Number.isSafeInteger(x.checkedAt)||age<0||age>3600000||!Array.isArray(x.rows)||x.rows.length>100){out[phase]={status:'unavailable',checkedAt:null,rows:[]};continue;}const rows=x.rows.filter(e=>e?.phase===phase&&typeof e.title==='string'&&e.title.length<=250&&/^https:\/\/kick\.com\/(?:events\/[a-z0-9_-]{1,150}|[a-z0-9_-]{1,40})$/.test(e.url||'')).map(e=>({id:typeof e.id==='string'&&e.id.length<=350&&e.id?e.id:e.url+'|'+e.title,title:e.title,phase,url:e.url,japanDomestic:e.japanDomestic===true,japanLocation:e.japanDomestic===true?'domestic':e.japanLocation==='foreign'?'foreign':'unknown',host:/^[a-z0-9_-]{1,40}$/.test(e.host||'')?e.host:null,liveChannels:phase==='live'&&Array.isArray(e.liveChannels)?e.liveChannels.filter(s=>/^[a-z0-9_-]{1,40}$/.test(s)).slice(0,50):[],...(e.japaneseLanguage===true?{japaneseLanguage:true}:{}),...(typeof e.thumbnailUrl==='string'&&/^https:\/\/content\.kick\.com\/public\/events\/[a-zA-Z0-9_/-]+\.(?:png|jpe?g|webp)$/i.test(e.thumbnailUrl)?{thumbnailUrl:e.thumbnailUrl}:{}),...(Number.isFinite(e.startAt)&&e.startAt>0?{startAt:e.startAt}:{}),...(Number.isFinite(e.endAt)&&e.endAt>0&&(!Number.isFinite(e.startAt)||e.endAt>=e.startAt)?{endAt:e.endAt}:{}),...kickEventDetails293(e)}));out[phase]={status:x.status==='ok'&&age<=180000?'ok':'stale',checkedAt:x.checkedAt,rows,...(x.source==='Kick公式イベントページ・公開データ'?{source:x.source}:{}) ,...(x.sourceMode367==='official-browse-api'?{sourceMode367:x.sourceMode367}:{}),...(x.partial367===true?{partial367:true}:{})};}return out;}
function parseKickEvents143(html,phase){
 const source='https://kick.com/events/browse/'+phase;
 if(!['live','upcoming'].includes(phase)||typeof html!=='string'||html.length>6000000||!/<\/html\s*>\s*$/i.test(html))return null;
 const clean=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 const decode=v=>String(v||'').replace(/&(?:amp|quot|apos|lt|gt|nbsp|#39);/g,x=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&lt;':'<','&gt;':'>','&nbsp;':' '})[x]);
 const attr=(tag,key)=>{const m=tag.match(new RegExp('(?:^|\\s)'+key+'\\s*=\\s*(["\'])([\\s\\S]*?)\\1','i'));return m?decode(m[2]):'';};
 const plain=v=>decode(v.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
 const canonical=[...clean.matchAll(/<link\b[^>]*>/gi)].filter(m=>attr(m[0],'rel')==='canonical').map(m=>attr(m[0],'href'));
 if(canonical.length!==1||canonical[0].replace(/\/$/,'')!==source)return null;
 const rows=[],seen=new Set();
 for(const m of clean.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article\s*>/gi)){
  const cls=attr(m[1],'class');if(m[2].length>200000||/<article\b/i.test(m[2]))continue;
  // The upcoming page also embeds a 'live events' recommendation rail. Never mix these phases.
  if(phase==='upcoming'&&/(?:^|\s)group\/live-event(?:\s|$)/.test(cls)||phase==='live'&&/(?:^|\s)group\/upcoming-event(?:\s|$)/.test(cls))continue;
  const knownClass=/(?:^|\s)(?:group\/(?:live|upcoming)-event|group\/event)(?:\s|$)/.test(cls);
  const reminder=/<button\b[^>]*>[\s\S]{0,500}?(?:Remind me|リマインダー|リマインドする|通知する)[\s\S]{0,500}?<\/button>/i.test(m[2])||[...m[2].matchAll(/<button\b[^>]*>/gi)].some(x=>/remind|リマインダー|リマインドする|通知する/i.test(attr(x[0],'aria-label')+' '+attr(x[0],'data-testid')));
  const eventImage=[...m[2].matchAll(/<img\b[^>]*>/gi)].some(x=>/^https:\/\/content\.kick\.com\/[^<>\s]{1,2048}$/i.test(attr(x[0],'src')));
  const participantLabel=/(?:Participating channels|参加チャンネル)/i.test(m[2].replace(/<[^>]*>/g,' '));
  const explicitEventCard=/^(?:upcoming-event(?:-card)?|event-card|live-event(?:-card)?)$/i.test(attr(m[1],'data-testid'));
  if(!knownClass&&!explicitEventCard&&!(phase==='upcoming'&&reminder&&eventImage)&&!(phase==='live'&&participantLabel&&eventImage))continue;
  const title=plain(m[2].match(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/i)?.[1]||'');if(!title||title.length>250||/[<>\u0000-\u001f]/.test(title))continue;
  const eventHref=value=>{const raw=value.startsWith('https://kick.com/')?value.slice('https://kick.com'.length):value;return /^\/(?!\/)[a-z0-9_/?=&-]+$/i.test(raw)?raw.replace(/\/(?=\?|$)/,''):'';};
  const links=[...m[2].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)].map(a=>({href:eventHref(attr(a[1],'href')),label:attr(a[1],'aria-label'),text:plain(a[2])}));
  const roots=[...new Set(links.map(a=>a.href).filter(a=>/^\/events\/[a-z0-9_-]{1,150}$/.test(a)))];
  if(roots.length!==1&&phase==='live'||roots.length>1)continue;
  const root=roots[0]||null,id=root?.slice(8)||null;
  const liveEvidence=phase==='live'&&[...m[2].matchAll(/<[^>]+>/g)].some(t=>attr(t[0],'data-testid')==='live-status-dot');
  if(phase==='live'&&!liveEvidence&&!(participantLabel&&eventImage&&root))continue;
  const hosts=phase==='upcoming'?[...new Set(links.filter(a=>/^\/[a-z0-9_-]{1,40}$/i.test(a.href)&&a.href.slice(1).toLowerCase()===a.text.toLowerCase()&&!['events','browse','home','following'].includes(a.href.slice(1).toLowerCase())).map(a=>a.href.slice(1).toLowerCase()))]:[];
  if(!root&&hosts.length!==1)continue;
  let channels=[];
  if(phase==='live'&&id&&liveEvidence){channels=[...new Set(links.map(a=>{const k=/^\/events\/([a-z0-9_-]{1,150})\?no-embedded-player=1&c=([a-z0-9_-]{1,40})$/.exec(a.href);return k&&k[1]===id&&a.label.toLowerCase()===k[2]&&a.text.toLowerCase()===k[2]?k[2]:null;}).filter(Boolean))];if(channels.length!==1||links.some(a=>/参加チャンネル|participating channels/i.test(a.label+' '+a.text)))channels=[];}
  const locationTags=[m[1],...Array.from(m[2].matchAll(/<[^>]+>/g),x=>x[0])].filter(tag=>tag===m[1]||/data-(?:event-)?(?:venue|location|country|region)|itemprop=["'](?:location|addressCountry)["']/i.test(tag));
  const locations=locationTags.flatMap(tag=>['data-event-country','data-country','data-event-region','data-region','data-event-location','data-location','data-venue','data-event-venue','content'].map(key=>attr(tag,key))).filter(Boolean);
  const description=plain(Array.from(m[2].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi),x=>x[1]).join(' '));
  const thumbnailUrl=[...m[2].matchAll(/<img\b[^>]*>/gi)].map(x=>attr(x[0],'src').split('?')[0]).find(v=>/^https:\/\/content\.kick\.com\/public\/events\/[a-zA-Z0-9_/-]+\.(?:png|jpe?g|webp)$/i.test(v));
  const startAt=[...m[2].matchAll(/<time\b[^>]*>/gi)].map(x=>attr(x[0],'datetime')).filter(x=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/.test(x)).map(x=>Date.parse(x)).find(x=>Number.isFinite(x)&&x>0);
  const category=links.find(a=>/^\/category\/[a-z0-9_-]{1,80}$/i.test(a.href)&&a.text)?.text;

  const local=locations.some(v=>/^(?:JP|JPN|Japan|日本|日本国内)$/i.test(v)||/^(?:Tokyo|Osaka|Kyoto|Yokohama|Nagoya|Sapporo|Fukuoka|東京都|大阪府|京都府|神奈川県|愛知県|北海道|福岡県)(?:[,、\s]|$)/i.test(v));
  const foreign=locations.some(v=>/^(?:KR|KOR|Korea|South Korea|韓国|TH|THA|Thailand|Singapore|US|USA|United States|Malta|Bahamas|Argentina|Los Angeles|Miami|Bangkok|Pattaya|タイ|シンガポール|米国|アメリカ)$/i.test(v))||/\b(?:in|from|to|takes over|live from)\s+(?:Thailand|Bangkok|Pattaya|Singapore|Malta|Miami|Los Angeles|Argentina|the Bahamas)\b/i.test(description)||/(?:韓国|ソウル|タイ|バンコク|パタヤ|シンガポール|アメリカ|海外)(?:にいる|に行く|へ行く|で開催|から配信|を出発|へ移動)/.test(title+' '+description);
  const explicitJapan=/(?:\b(?:held|taking place|live from|takes place|hosted)\s+(?:in|from)\s+(?:Japan|Tokyo|Osaka|Kyoto|Yokohama|Nagoya|Sapporo|Fukuoka)\b|(?:日本国内|東京都|東京|大阪府|大阪|京都府|京都|横浜|名古屋|札幌|福岡)(?:で開催|から配信|にて開催))/i.test(description);
  const japanDomestic=!foreign&&(local||explicitJapan);
  const japanLocation=japanDomestic?'domestic':foreign?'foreign':'unknown';
  const key=id||hosts[0]+':'+title;if(seen.has(key))continue;
  // The featured carousel and upcoming list can show the same card. Prefer its canonical event URL,
  // and deduplicate only when host, start time and exact official artwork match.
  const duplicate=phase==='upcoming'&&hosts.length===1&&startAt&&thumbnailUrl?rows.findIndex(x=>x.host===hosts[0]&&x.startAt===startAt&&x.thumbnailUrl===thumbnailUrl):-1;
  if(duplicate>=0){if(!root||rows[duplicate].url.includes('/events/'))continue;seen.delete(rows[duplicate].id);rows.splice(duplicate,1);}
  seen.add(key);
  rows.push({id:key,title,phase,url:root?'https://kick.com'+root:'https://kick.com/'+hosts[0],host:hosts.length===1?hosts[0]:null,liveChannels:channels,japanDomestic,japanLocation,...kickEventDetails293({description,category,phase}),...(thumbnailUrl?{thumbnailUrl}:{}),...(startAt?{startAt}:{} )});
  if(rows.length>=100)break;
 }
 return rows.length?rows:null;
}
// Additional metadata from the same official Kick event card/query, with unknowns left absent.
function kickEventDetails293(e){
 const text=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';
 const description=text(e?.description,1200),category=text(e?.category,100),hostName=text(e?.hostName,80);
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 return {...(description?{description}:{}),...(category?{category}:{}),...(hostName?{hostName}:{}),
  ...(e?.phase==='live'&&count(e.officialViewCount)?{officialViewCount:e.officialViewCount}:{}),
  ...(e?.phase==='live'&&count(e.officialLivestreamCount)?{officialLivestreamCount:e.officialLivestreamCount}:{})};
}
// Read the structured event list served in Kick's public Next.js page, not translated card text.
// Accept only the matching canonical page and browse query; never evaluate script content.
function parseKickEventPage284(html,phase,now=Date.now()){
 if(!['live','upcoming'].includes(phase)||typeof html!=='string'||html.length>6000000||!/<\/html\s*>\s*$/i.test(html))return null;
 const canonical=[...html.matchAll(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi)].map(m=>m[0].match(/\bhref=["']([^"']+)["']/i)?.[1]);
 if(canonical.length!==1||canonical[0]?.replace(/\/$/,'')!=='https://kick.com/events/browse/'+phase)return null;
 let chunks='';for(const m of html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)){try{const payload=JSON.parse(m[1]);if(payload[0]===1&&typeof payload[1]==='string')chunks+=payload[1];}catch{}if(chunks.length>3000000)return null;}
 let events=null;
 for(const line of chunks.split('\n')){if(!line.includes('"queryKey":["WebEvents","browse"'))continue;try{const data=JSON.parse(line.slice(line.indexOf(':')+1));const queries=data?.[3]?.state?.queries;if(!Array.isArray(queries))continue;const q=queries.find(x=>x?.queryKey?.[0]==='WebEvents'&&x.queryKey[1]==='browse'&&x.queryKey[2]?.status===phase&&x.queryKey[3]==='pages');const pages=q?.state?.data?.pages;if(!Array.isArray(pages)||!pages.length||pages.some(p=>!Array.isArray(p?.data?.events)))continue;events=pages.flatMap(p=>p.data.events);break;}catch{}}
 return parseKickEventRows367(events,phase,now);
}
function parseKickEventRows367(events,phase,now=Date.now()){
 if(!['live','upcoming'].includes(phase)||!Array.isArray(events)||events.length>100)return null;
 const out=[],seen=new Set();for(const e of events){
  const slug=e?.slug,title=typeof e?.title==='string'?e.title.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,250):'',start=Date.parse(e?.start_time),end=Date.parse(e?.end_time);
  if(typeof slug!=='string'||! /^[a-z0-9_-]{1,150}$/.test(slug)||seen.has(slug)||!title||e.is_draft!==false||e.phase!==(phase==='live'?'live':'pre')||!Number.isFinite(start)||start<=0||(Number.isFinite(end)&&end<start))continue;
  const description=String(e.description||'').slice(0,2000),location=String(e.location?.country_code??e.location?.country??e.country_code??e.country??'');
  const language=e.default_language==='ja'||Array.isArray(e.languages)&&e.languages.includes('ja');
  const foreign=/^(?:KR|KOR|Korea|South Korea|TH|THA|Thailand|USA|US|Singapore|Malta|Bahamas|Argentina)$/i.test(location)||/(?:韓国|ソウル|タイ|バンコク|パタヤ|シンガポール|米国|アメリカ|海外)(?:にいる|に行く|へ行く|で開催|から配信|へ移動)/.test(title+' '+description)||/\b(?:held|taking place|live from|trip to|visit my dad in)\s+(?:Korea|Thailand|Bangkok|Singapore|Miami|Malta)\b/i.test(title+' '+description);
  const local=/^(?:JP|JPN|Japan|日本|日本国内)$/i.test(location)||/(?:日本国内|東京都|東京|大阪府|大阪|京都府|京都|横浜|名古屋|札幌|福岡)(?:で開催|から配信|にて開催)/.test(description)||/\b(?:held|taking place|live from)\s+(?:in\s+)?(?:Japan|Tokyo|Osaka|Kyoto|Yokohama|Nagoya|Sapporo|Fukuoka)\b/i.test(description);
  const japanDomestic=local&&!foreign,host=e.organiser?.channel?.slug,thumbnailUrl=[e.assets?.promo_banner,e.assets?.banner,e.assets?.promo_poster,e.assets?.thumbnail].find(v=>typeof v==='string'&&/^https:\/\/content\.kick\.com\/public\/events\/[a-zA-Z0-9_/-]+\.(?:png|jpe?g|webp)$/i.test(v));
  seen.add(slug);out.push({id:slug,title,phase,url:'https://kick.com/events/'+slug,host:typeof host==='string'&&/^[a-z0-9_-]{1,40}$/.test(host)?host:null,liveChannels:phase==='live'&&Array.isArray(e.streams)?[...new Set(e.streams.flatMap(stream=>{const slug=stream?.channel?.slug,id=stream?.livestream?.id;return typeof slug==='string'&&/^[a-z0-9_-]{1,40}$/.test(slug)&&(typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id)||Number.isSafeInteger(id)&&id>0)?[slug]:[];}))].slice(0,50):[],japanDomestic,japanLocation:foreign?'foreign':japanDomestic?'domestic':'unknown',...(language?{japaneseLanguage:true}:{}),...(thumbnailUrl?{thumbnailUrl}:{}),startAt:start,...(Number.isFinite(end)?{endAt:end}:{}),...kickEventDetails293({phase,description:e.description,category:e.category?.name,hostName:e.organiser?.user?.username,officialViewCount:e.view_count,officialLivestreamCount:e.num_livestreams})});
 }
 // A nonempty malformed list is unavailable, not a confirmed empty list.
 return events.length&&!out.length?null:out;
}

// The public site now loads browse results client-side; the canonical HTML contains
// skeletons only. Use the same documented-by-the-site public GET, not a third-party feed.
function kickEventApiPage367(d){const data=d?.data;if(!data||!Array.isArray(data.events)||data.events.length>100)return null;const cursor=data.next_cursor??'';if(typeof cursor!=='string'||cursor.length>512||/[\x00-\x1f\x7f]/.test(cursor))return null;return {events:data.events,cursor};}
async function kickEventsApi367(phase,read=fetchBounded){
 if(!['live','upcoming'].includes(phase))return null;
 let cursor='',events=[],seen=new Set(),partial=false;
 for(let i=0;i<3;i++){const u=new URL('https://web.kick.com/api/v1/events/browse');u.searchParams.set('status',phase);u.searchParams.set('sort_by','default');u.searchParams.set('cursor',cursor);
  let p;try{p=kickEventApiPage367(JSON.parse(await read(u.href,{headers:{accept:'application/json','x-app-platform':'web',referer:'https://kick.com/','accept-language':'en'}},1500000)));}catch{return null;}
  if(!p||p.cursor&&seen.has(p.cursor))return null;
  events.push(...p.events);if(events.length>100){events=events.slice(0,100);partial=true;break;}
  if(!p.cursor)break;seen.add(p.cursor);cursor=p.cursor;if(i===2)partial=true;
 }
 const rows=parseKickEventRows367(events,phase);return rows===null?null:{status:'ok',checkedAt:Date.now(),rows,source:'Kick公式イベントページ・公開データ',sourceMode367:'official-browse-api',...(partial?{partial367:true}:{})};
}
let kickEventsPending308=null;
async function kickEventsDirect308(phase,read=fetchBounded){
 const api=await kickEventsApi367(phase,read);if(api)return api;
 try{const raw=await read('https://kick.com/events/browse/'+phase,{headers:{accept:'text/html'}},6000000),structured=parseKickEventPage284(raw,phase),rows=structured??parseKickEvents143(raw,phase);return rows?{status:'ok',checkedAt:Date.now(),rows,...(structured?{source:'Kick公式イベントページ・公開データ'}:{})}:null;}catch{return null;}
}
async function cfKickEvents143(request){
 if(request.method!=='GET')return json({status:'error'},405,'no-store');
 const origin=new URL(request.url).origin,key=new Request(origin+'/__cache/kick-events367'),lastKey=new Request(origin+'/__cache/kick-events-last284');
 try{const hit=await caches.default.match(key);if(hit)return json(safeKickEvents143(await hit.json()),200,'public, max-age=15');}catch{}
 if(kickEventsPending308)return json(await kickEventsPending308,200,'public, max-age=15');
 kickEventsPending308=(async()=>{
  let last=null;
  try{const hit=await caches.default.match(lastKey);if(hit)last=await hit.json();}catch{}
  const directPromise=Promise.all(['live','upcoming'].map(k=>kickEventsDirect308(k)));
  const homePromise=fetchBounded(HOME_RANKING_ORIGIN+'/api/kick-events',{headers:{accept:'application/json'}},262144).then(JSON.parse).catch(()=>null);
  const [direct,remote]=await Promise.all([directPromise,homePromise]);
  const now=Date.now(),home=safeKickEvents143(remote,now),previous=safeKickEvents143(last,now),out={};
  for(const [i,k] of ['live','upcoming'].entries()){
   const candidates=[home[k],direct[i],{...previous[k],status:previous[k].status==='unavailable'?'unavailable':'stale'}].filter(x=>x&&x.status!=='unavailable'&&Number.isSafeInteger(x.checkedAt)&&x.checkedAt<=now&&now-x.checkedAt<=3600000);
   candidates.sort((a,b)=>(a.status==='ok'?0:1)-(b.status==='ok'?0:1)||(a.source==='Kick公式イベントページ・公開データ'?0:1)-(b.source==='Kick公式イベントページ・公開データ'?0:1)||b.checkedAt-a.checkedAt);
   out[k]=candidates[0]||{status:'unavailable',checkedAt:null,rows:[]};if(out[k].status==='ok'){const confirmed=new Map(candidates.filter(x=>x.status==='ok').flatMap(x=>x.rows.filter(e=>e.japanDomestic===true).map(e=>[e.id,e])));out[k]={...out[k],rows:out[k].rows.map(e=>e.japanLocation==='unknown'&&confirmed.get(e.id)?.url===e.url?{...e,japanDomestic:true,japanLocation:'domestic'}:e)};}
  }
  const result=safeKickEvents143(out,now);
  try{await caches.default.put(key,json(result,200,'public, max-age=30'));if(Object.values(result).some(x=>x.rows.length))await caches.default.put(lastKey,json(result,200,'public, max-age=3600'));}catch{}
  return result;
 })();
 try{return json(await kickEventsPending308,200,'public, max-age=15');}finally{kickEventsPending308=null;}
}

async function cfThumbHistory175(request){
 const u=new URL(request.url),kind=u.searchParams.get('platform'),id=u.searchParams.get('id')||'',image=u.pathname==='/api/thumb-history-image',frame=u.searchParams.get('frame')||'',startRaw=u.searchParams.get('start'),beforeRaw=u.searchParams.get('before'),afterRaw=u.searchParams.get('after'),order=u.searchParams.get('order'),startRequested=startRaw===null?null:Number(startRaw),before=beforeRaw===null?null:Number(beforeRaw),after=afterRaw===null?null:Number(afterRaw);
 const stamp=s=>/^\d{13}$/.test(s||'')&&Number.isSafeInteger(Number(s))&&Number(s)>0;
 if(request.method!=='GET')return new Response(null,{status:405});
 if(!(kind==='niconico'?/^lv\d{5,15}$/.test(id):kind==='kick'&&/^[a-z0-9_-]{1,40}$/.test(id))||image&&!/^[a-f0-9]{32}$/.test(frame)||startRaw!==null&&(!stamp(startRaw)||startRequested>Date.now())||beforeRaw!==null&&(!stamp(beforeRaw)||image)||afterRaw!==null&&(!stamp(afterRaw)||image)||before!==null&&after!==null||order!==null&&(!['asc','desc'].includes(order)||image||before!==null||after!==null))return new Response(null,{status:400});
 const path=u.pathname+'?platform='+kind+'&id='+encodeURIComponent(id)+(startRequested!==null?'&start='+startRequested:'')+(image?'&frame='+frame:before!==null?'&before='+before:after!==null?'&after='+after:order!==null?'&order='+order:'');
 try{
  if(image){
   // Use the same fixed-origin manual relay as current ranking thumbnails.
   // Redirects are not followed; every returned byte is still verified.
   const response=await fetch(HOME_RANKING_ORIGIN+path,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(8000),headers:{accept:'image/webp,image/jpeg,image/png'}});
   const result=await readHomeImage(response,524288);
   return result?new Response(result.bytes,{headers:{'Content-Type':result.type,'Cache-Control':'private, max-age=60','X-Content-Type-Options':'nosniff'}}):new Response(null,{status:response.status===404?404:503,headers:{'Cache-Control':'no-store'}});
  }
  const d=JSON.parse(await fetchBounded(HOME_RANKING_ORIGIN+path,{headers:{accept:'application/json'}},32768));
  if(d?.schema!==1||!Array.isArray(d.frames)||d.frames.length>120)throw Error('invalid history');
  const now=Date.now(),start=d.startedAt,seen=new Set();
  if(!Number.isSafeInteger(start)||start<=0||start>now||startRequested!==null&&start!==startRequested)throw Error('invalid start');
  const frames=d.frames.map(f=>{if(!/^[a-f0-9]{32}$/.test(f?.id||'')||seen.has(f.id)||!Number.isSafeInteger(f.at)||f.at<start||f.at>now+30000||before!==null&&f.at>=before||after!==null&&f.at<=after||f.elapsed!==Math.floor((f.at-start)/1000))throw Error('invalid frame');seen.add(f.id);return {id:f.id,at:f.at,elapsed:f.elapsed,...((kind==='niconico'&&['official-channel-thumbnail','official-storyboard'].includes(f.sourceKind)||f.sourceKind==='official-live-thumbnail')?{sourceKind:f.sourceKind}:{})};}).sort((a,b)=>a.at-b.at);
  if(frames.some((f,i)=>i&&f.at===frames[i-1].at))throw Error('duplicate timestamp');
  const total=Number.isSafeInteger(d.total)&&d.total>=frames.length?d.total:null;
  const olderBefore=Number.isSafeInteger(d.olderBefore)&&d.olderBefore>0&&frames.length&&d.olderBefore===frames[0].at&&(before===null||d.olderBefore<before)?d.olderBefore:null;
  const newerAfter=Number.isSafeInteger(d.newerAfter)&&d.newerAfter>0&&frames.length&&d.newerAfter===frames[frames.length-1].at&&(after===null||d.newerAfter>after)?d.newerAfter:null;
  const bound=t=>Number.isSafeInteger(t)&&t>=start&&t<=now+30000;
  const bounds=bound(d.firstAt)&&bound(d.lastAt)&&d.firstAt<=d.lastAt&&frames.every(f=>f.at>=d.firstAt&&f.at<=d.lastAt);
  // Legacy home deployments may not yet have chronological cursors. Return
  // explicit unknown bounds rather than implying exact coverage.
  if((order==='asc'||after!==null)&&(!Object.hasOwn(d,'newerAfter')||!Object.hasOwn(d,'firstAt')))throw Error('home update required');
  return json({schema:1,startedAt:start,frames,total,olderBefore,newerAfter,firstAt:bounds?d.firstAt:null,lastAt:bounds?d.lastAt:null,unlimited:d.unlimited===true,storageError:!!d.storageError},200,'no-store');
 }catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});}
}
