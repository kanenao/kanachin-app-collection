const assert=require("node:assert/strict"),fs=require("node:fs"),w=fs.readFileSync("worker.js","utf8"),h=fs.readFileSync("rankings/index.html","utf8");
const f=new Function(w.slice(w.indexOf("function safeNextProfile("),w.indexOf("function homeThumbnailTarget("))+";return enhancedHomeFrames")();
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

const teamOut=f({...d,kick:[{...k,kickTeams:["キッカーズ","イルカの輪","キッカーズ",null,{}],kickTeamOfficial:["キッカーズ","無法地帯"]}]},now).frames.kick.entries[0].publicProfile.teams;assert.deepEqual(teamOut,[{name:"キッカーズ",official:true},{name:"イルカの輪",official:false}]);assert.deepEqual(out.frames.kick.entries[0].publicProfile.teams,[]);console.log("Kick team adapter preserves reported affiliation and only marks matched official roster names");

assert.equal(f({...d,niconico:[{...n,nicoGiftEnabled:false}]},now).frames.nico.entries[0].nicoGiftEnabled,false);assert.equal(f({...d,niconico:[{...n,nicoGiftEnabled:true}]},now).frames.nico.entries[0].nicoGiftEnabled,true);assert.equal(out.frames.nico.entries[0].nicoGiftEnabled,undefined);

// Numeric session starts must survive the adapter; AI matching and LIVE cruise use the same session identity.
const startedAt=now-120000,assessment={schema:1,source:'kanachin-ai',status:'estimated',startedAt,observedAt:now-1000,baseViewers:100,suspectedInflated:20,raidAdjustment:10,confidence:80,model:'fixture',evidence:['chat-activity','raid-signal']};
const fresh={...d,kickFetchedAt:stamp,kick:[{...k,startedAt,viewerAssessment:assessment,chatPartial:true,receivedComments:12}]};
const sessionRow=f(fresh,now).frames.kick.entries[0];assert.equal(Date.parse(sessionRow.startedAt),startedAt);assert.equal(sessionRow.viewerAssessment.startedAt,startedAt);assert.equal(sessionRow.chatPartial,true);assert.deepEqual(sessionRow.chatCounts,{});
const zeroRow=f({...fresh,kick:[{...fresh.kick[0],chatPartial:false,receivedComments:0}]},now).frames.kick.entries[0];assert.equal(zeroRow.chatPartial,false);assert.equal(zeroRow.chatCounts[60],0);
assert.equal(f({...fresh,kick:[{...fresh.kick[0],startedAt:now+1}]},now).frames.kick.entries[0].startedAt,'');
console.log('Numeric session identity, partial chat and observed zero regression passed');
