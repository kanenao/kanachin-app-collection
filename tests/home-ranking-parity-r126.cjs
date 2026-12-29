const assert=require("node:assert/strict"),fs=require("node:fs"),w=fs.readFileSync("worker.js","utf8"),h=fs.readFileSync("rankings/index.html","utf8");
(async()=>{
 const {publicIndependentEvents625}=await import("../rankings/independent-event-observations-625.mjs");
 const {legacyTeamReference538}=await import("../rankings/kick-team-roster.mjs");
 const f=new Function("publicIndependentEvents625","legacyTeamReference538",w.slice(w.indexOf("function enhancedHomeFrames("),w.indexOf("function homeThumbnailTarget("))+";return enhancedHomeFrames")(publicIndependentEvents625,legacyTeamReference538);
const now=Date.parse("2026-11-28T11:24:24Z"),stamp=new Date(now).toISOString(),old=new Date(now-300000).toISOString();
const n={id:"lv351886366",name:"fixture",momentumScore:96.3,momentum:963,momentumDelta:-6,scoreUsed:3,scoreTotal:5,scoreConfidence:65,visitors:10427,comments:12815,advertising:null,gift:13245,active10m:0,activitySampleEnd:Math.floor(now/1000)-300,previousRank:1,thumbnail:"https://img.cdn.nimg.jp/live/fixture.jpg",recentRankHistory:[{at:now-2000,rank:1}]};
const k={id:"fixture",momentumScore:40,scoreUsed:4,scoreTotal:7,scoreConfidence:50,viewers:100,receivedComments:12,chatWindowSeconds:60,chatSampledAt:old,activeUsers:3,activeWindowSeconds:600,activeSampledAt:old,webhookChatReceived:0,webhookChatSampledAt:old};
const d={server:"LIVE Ranking Server",mode:"hybrid-v0.5.16",status:"OK",updatedAt:stamp,niconicoSource:"ニコニコ生放送・公式直接取得",kickSource:"Kick公式API",niconicoFetchedAt:old,kickFetchedAt:old,niconicoStale:true,kickStale:false,niconicoScoreMetrics:["visitors","comments","gift"],kickScoreMetrics:["viewers"],scoreMethod:"Nico adaptive",niconico:[n,{...n,id:"lv123456789",momentumScore:100}],kick:[k]};
const out=f(d,now);assert.equal(out.snapshotAt,stamp);assert.equal(out.frames.nico.stale,true);assert.equal(out.frames.nico.fetchedAt,old);assert.equal(out.frames.nico.entries[0].id,n.id);assert.equal(out.frames.nico.entries[0].overallScore,96.3);assert.equal(out.frames.nico.entries[0].overallConfidence,65);assert.equal(out.frames.nico.entries[0].advertising,null);assert.equal(out.frames.nico.entries[0].active10m,0);assert.equal(out.frames.nico.entries[0].gift,13245);assert.equal(out.frames.nico.entries[0].momentumDelta,-6);assert.equal(out.frames.kick.entries[0].overallTotal,7);assert.equal(out.frames.kick.entries[0].chatCounts[60],12);assert.equal(out.frames.kick.entries[0].activeUsers,3);assert.equal(out.frames.kick.entries[0].webhookChatReceived,0);assert.equal(f({...d,niconico:[]},now).frames.nico.entries.length,0);assert.equal(f({...d,updatedAt:old},now),null);
const adapter=w.slice(w.indexOf("async function enhancedHomeRanking("),w.indexOf("export default {async scheduled"));
assert.ok(!adapter.includes("home-gift-data"));assert.ok(h.includes("const prevActive=!data.home"));assert.ok(h.includes("サーバー集計"));assert.ok(h.includes("data.stale===true"));
// Verify actual candidate ordering rather than a literal assignment from r126.
const source=h.slice(h.indexOf("function enhancedThumbnail("),h.indexOf("function setEnhancedMode("));
const enhancedThumbs=new Map(),element=()=>({style:{},append(){},addEventListener(){},getAttribute(){return null;}});
const thumb=new Function("enhancedThumbs","element","enhancedChannelTarget121","enhancedNicoImages120","imageUrl","kickExplicitImage",source+";return enhancedThumbnail")(enhancedThumbs,element,()=>({only:false,url:""}),r=>[r.thumbnail],v=>v||null,()=>null);
thumb({id:"lv123456",thumbnail:"https://img.cdn.nimg.jp/live/x.jpg"},"nico");
thumb({id:"fixture",thumbnail:"https://images.kick.com/live/x.jpg"},"kick");
const nicoUrls=enhancedThumbs.get("nico:lv123456").urls,kickUrls=enhancedThumbs.get("kick:fixture").urls;
assert.equal(nicoUrls[0],"https://img.cdn.nimg.jp/live/x.jpg");assert.ok(nicoUrls[1].startsWith("/api/home-ranking-thumbnail?service=nico"));
assert.ok(kickUrls[0].startsWith("/api/home-ranking-thumbnail?service=kick"));assert.equal(kickUrls[1],"https://images.kick.com/live/x.jpg");
for(const m of h.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);
console.log("r126 home snapshot parity, order, null/zero, scores, timestamps, stale mode and image priority passed");

assert.ok(!h.includes("独自勢いpt"));assert.ok(h.includes('element("dt","","独自総合勢い")'));assert.ok(!h.includes("metric(metrics,data.home?"));
console.log("Unified momentum display checks passed");

// Also run on Worker changes, not only on home releases: the audience estimate crosses both.
require("./nico-audience-regression-162.cjs");


 const map=new Function("legacyTeamReference538","publicIndependentEvents625",w.slice(w.indexOf("function enhancedHomeFrames("),w.indexOf("function homeThumbnailTarget("))+";return enhancedHomeFrames")(legacyTeamReference538,publicIndependentEvents625);
 const oldRow={...k,kickBroadcasterId:'123',kickTeams:['無法地帯','キッカーズ'],kickTeamSource:'参考掲載情報（公式未確認）'};
 const input={...d,kickFetchedAt:stamp,kick:[oldRow]};
 const result=map(input,now),ref=result.frames.kick.entries[0].kickTeamReference538;
 assert.deepEqual(ref,{source:'legacy-home-reference',slug:'fixture',accountId:'123',observedAt:now,teams:['無法地帯'],membershipCheckedAt:null});
 const lite=new Function(w.slice(w.indexOf("function rankingLite("),w.indexOf("// The badge join"))+";return rankingLite")();
 assert.deepEqual(lite(result,'kick').frames.kick.entries[0].kickTeamReference538,ref);
 assert.equal(map({...input,kickStale:true},now).frames.kick.entries[0].kickTeamReference538,undefined);
 assert.equal(map({...input,kick:[{...oldRow,kickOfficialId:456}]},now).frames.kick.entries[0].kickTeamReference538,undefined);
 console.log('Kick team reference relay, fresh account ID binding and lite transfer PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
