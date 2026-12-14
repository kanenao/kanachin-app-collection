import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const tvHtml=readFileSync(new URL('../rankings/independent-tv.html',import.meta.url),'utf8'),rankHtml=readFileSync(new URL('../rankings/next.html',import.meta.url),'utf8');
assert.match(rankHtml,/id="independentTvLink" href="\/rankings\/tv"[^>]*>KANACHIN TV<\/a>/);
assert.match(rankHtml,/<aside class="side"><section id="kanachinTvCard"/);
assert.match(rankHtml,/class="kt-link" href="\/rankings\/tv"/);
assert.match(tvHtml,/<title>KANACHIN TV \| 視聴専用<\/title>/);
assert.ok(!rankHtml.match(/id="independentTvLink"[^>]*>独自テレビ/));
new Function(rankHtml.match(/<script id="kanachin-tv-card">([\s\S]*?)<\/script>/)[1]);
assert.match(tvHtml,/id="rankingBack"[^>]*href="\/rankings\/next"/);
assert.match(tvHtml,/max-width:1280px/);assert.match(tvHtml,/aspect-ratio:16\/9/);
assert.doesNotMatch(tvHtml,/class="ranking-masthead"|class="side"|id="aiTopNews"|data-metric=/);
for(const id of ['screen','startWatch','playerHost','watch','viewerCount','elapsed','schedule'])assert.ok(tvHtml.includes('id="'+id+'"'));
new Function(tvHtml.match(/<script>([\s\S]*?)<\/script>/)[1]);
import {validateTvState,tvWatchUrl,tvMediaOrigin,tvMediaPlayer,tvPagePolicy,independentTvRoute,buildCruisePlan,liveCruiseRoute,sharedLiveCruise,castLiveCruiseVote} from '../rankings/independent-tv.mjs';
const now=1800000000000,state={schema:1,observedAt:now,live:true,title:'ランキング速報',startedAt:now-100000,schedule:[{title:'気象情報',from:now+1000,to:now+60000}]};
assert.deepEqual(validateTvState(state,now),state);
const cruise={platform:'nico',id:'lv123456',name:'試験配信者',title:'試験番組',position:3,total:50,observedAt:now-1000};
const cruiseSchedule=[{title:'配信巡回',kind:'live-cruise',from:now-5000,to:now+30000}];
assert.deepEqual(validateTvState({...state,cruise,schedule:cruiseSchedule},now).cruise,cruise);
assert.deepEqual(validateTvState({...state,schedule:cruiseSchedule},now).schedule,cruiseSchedule);
assert.equal(validateTvState({...state,schedule:[{...cruiseSchedule[0],kind:'invalid'}]},now),null);
for(const patch of [{platform:'other'},{id:'https://bad.example'},{position:0},{position:51},{total:101},{name:'<img>'},{observedAt:now+1},{observedAt:now-16000}])assert.equal(validateTvState({...state,cruise:{...cruise,...patch}},now).cruise,undefined);
assert.equal(validateTvState({...state,live:false,cruise},now).cruise,undefined);
assert.equal(validateTvState({...state,cruise},now+44000).cruise,undefined);
assert.equal(validateTvState({...state,cruise:{...cruise,platform:'kick',id:'sample_channel'}},now).cruise.id,'sample_channel');
assert.match(tvHtml,/id="cruisePanel"/);assert.match(tvHtml,/id="cruiseProgress"/);
const viewerSessions={source:'mediamtx-hls-sessions',count:0,observedAt:now};
assert.deepEqual(validateTvState({...state,viewerSessions},now).viewerSessions,viewerSessions);
for(const patch of [{count:-1},{count:1.5},{source:'fake'},{observedAt:now+1},{observedAt:now-15001},{count:1000001}])assert.equal(validateTvState({...state,viewerSessions:{...viewerSessions,...patch}},now).viewerSessions,undefined);
assert.equal(validateTvState({...state,live:false,viewerSessions},now).viewerSessions,undefined);
for(const patch of [{observedAt:now+1},{observedAt:now-45000},{startedAt:now+1},{title:'<img>'},{schedule:[...state.schedule,...state.schedule]}])assert.equal(validateTvState({...state,...patch},now),null);
assert.equal(validateTvState({...state,live:false},now).startedAt,null);
assert.equal(tvWatchUrl('javascript:alert(1)'),null);assert.equal(tvWatchUrl('https://user:secret@example.com/'),null);assert.equal(tvWatchUrl('https://example.com/live'),'https://example.com/live');
for(const url of ['http://media.example.com','https://media.example.com/path','https://u:p@media.example.com','https://media.example.com:444','https://127.0.0.1','https://media.example.com/?a=b','https://x.localhost','https://media.example.com/#x'])assert.equal(tvMediaOrigin(url),null);
assert.equal(tvMediaPlayer('https://media.example.com'),'https://media.example.com/tv/?controls=true&autoplay=true&muted=true&playsInline=true');
assert.match(tvPagePolicy({}),/frame-src 'none'$/);
assert.match(tvPagePolicy({INDEPENDENT_TV_ENABLED:'1',INDEPENDENT_TV_MEDIA_ORIGIN:'https://media.example.com'}),/frame-src https:\/\/media\.example\.com$/);
let stored=null,at=0;const db={prepare(sql){return {bind(t,p){return {async run(){if(t<=at)return {meta:{changes:0}};at=t;stored=p;return {meta:{changes:1}};}}},async run(){return {}},async first(){return stored?{payload:stored}:null}}}};
const token='test-token-012345678901234567890123456789',env={INDEPENDENT_TV_ENABLED:'1',INDEPENDENT_TV_TOKEN:token,INDEPENDENT_TV_WATCH_URL:'https://example.com/live',INDEPENDENT_TV_MEDIA_ORIGIN:'https://media.example.com',KICK_GIFT_DB:db},get=()=>new Request('https://example.com/api/independent-tv'),post=(d,t=token)=>new Request(get().url,{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify(d)});
assert.equal((await (await independentTvRoute(get(),{},()=>now)).json()).status,'disabled');
assert.equal((await independentTvRoute(post(state,'wrong'),env,()=>now)).status,401);
assert.equal((await independentTvRoute(post({...state,viewerSessions:{...viewerSessions,count:12,observedAt:now-10000}}),env,()=>now)).status,200);
assert.equal((await independentTvRoute(post(state),env,()=>now)).status,409);
const live=await (await independentTvRoute(get(),env,()=>now)).json();assert.equal(live.status,'live');assert.equal(live.watchUrl,env.INDEPENDENT_TV_WATCH_URL);assert.equal(live.viewers,undefined);assert.equal(live.viewerSessions.count,12);assert.equal((await (await independentTvRoute(get(),env,()=>now+35000)).json()).viewerSessions,undefined);assert.equal(live.playerUrl,tvMediaPlayer(env.INDEPENDENT_TV_MEDIA_ORIGIN));
assert.equal((await (await independentTvRoute(get(),env,()=>now+45000)).json()).status,'unavailable');
assert.equal((await independentTvRoute(post({...state,observedAt:now+1,live:false}),env,()=>now+1)).status,200);const off=await (await independentTvRoute(get(),env,()=>now+1)).json();assert.equal(off.status,'offline');assert.equal(off.watchUrl,null);assert.equal(off.playerUrl,null);
console.log('Independent TV: auth, freshness, schedule, duplicate rejection, live/offline and watch link passed');

const rows=(p)=>[1,2].map((n)=>({id:p==='nico'?'lv12345'+n:'sample'+n,name:'試験'+n,title:'番組'+n,startedAt:now-10000,rank:n,overallScore:100-n}));
const frames=Object.fromEntries(['nico','kick'].map(p=>[p,{status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:rows(p)}]));
const reviewed={status:'ok',publication:'human-reviewed',generatedAt:now,expiresAt:now+30000,rows:[{platform:'kick',id:'sample2',key:'kick|sample2|'+(now-10000),startedAt:now-10000,observedAt:now-1000,expiresAt:now+30000,points:10,maxPoints:20,model:'test',scope:'metadata-only',coverage:['comments'],reason:'確認済み'}]};
const plan=buildCruisePlan(frames,reviewed,now,[reviewed.rows[0].key]);assert.equal(plan.items[0].id,'sample2');assert.equal(plan.items[0].source,'reviewed-ai');assert.equal(plan.items[0].playerUrl,'https://player.kick.com/sample2?autoplay=true&muted=true');assert.equal(plan.items.length,4);assert.equal(plan.items.find(x=>x.platform==='nico').playerUrl,null);
assert.equal(buildCruisePlan(frames,null,now).items[0].source,'ranking');assert.ok(buildCruisePlan(frames,null,now).items.every(x=>x.playerUrl===null));
assert.equal(buildCruisePlan(frames,reviewed,now+90000).items.length,0);
assert.equal(buildCruisePlan({...frames,kick:{...frames.kick,entries:[...frames.kick.entries,frames.kick.entries[1]]}},reviewed,now).items.some(x=>x.id==='sample2'),false);
assert.equal(buildCruisePlan(frames,{...reviewed,rows:[{...reviewed.rows[0],startedAt:now-20000}]},now).items[0].source,'ranking');
assert.match(tvPagePolicy({LIVE_CRUISE_ENABLED:'1'}),/frame-src https:\/\/player\.kick\.com$/);
import {DatabaseSync} from 'node:sqlite';
const cruiseSql=new DatabaseSync(':memory:');
const sharedCruiseDb={prepare(sql){let args=[];return {bind(...v){args=v;return this},async run(){return {meta:{changes:Number(cruiseSql.prepare(sql).run(...args).changes)}}},async first(){return cruiseSql.prepare(sql).get(...args)||null;}};}};
assert.equal((await (await liveCruiseRoute(get(),{})).json()).status,'disabled');
assert.equal((await (await liveCruiseRoute(get(),{LIVE_CRUISE_ENABLED:'1',WEB_TV_POLL_TOKEN:token,KICK_GIFT_DB:sharedCruiseDb},{readFrames:async()=>frames,readAi:async()=>reviewed,clock:()=>now,readSafety:async()=>({quakeHealthy:true,quake:null})})).json()).items[0].source,'reviewed-ai');
assert.match(tvHtml,/id="aiCruiseView" hidden/);new Function(tvHtml.match(/<script id="ai-live-cruise">([\s\S]*?)<\/script>/)[1]);
console.log('Independent ranking cruise: AI priority, expiry, duplicates, session match and explicit embed permission passed');

import {webStationSchedule,parseWebQuake,parseWebWeather,webStationState,parseWebNews} from '../rankings/web-tv-station.mjs';
const quarter=Math.floor(now/900000)*900000;
assert.equal(webStationSchedule(quarter).current.kind,'news');
assert.equal(webStationSchedule(quarter+360000).current.kind,'weather');
assert.equal(webStationSchedule(quarter+600000).current.kind,'ranking');
assert.equal(webStationSchedule(quarter+780000).current.kind,'bulletins');
assert.equal(webStationSchedule(quarter+900000).current.kind,'news');
const eq={eid:'20261213123456',rdt:new Date(now-1000).toISOString(),at:new Date(now-2000).toISOString(),ttl:'震源・震度情報',maxi:'5-',anm:'試験震源',mag:'5.2'};
assert.equal(parseWebQuake([eq],now).intensity,'5弱');
assert.equal(parseWebQuake([eq,{...eq,ift:'取消'}],now),null);
assert.equal(parseWebQuake([eq],now+900000),null);
assert.throws(()=>parseWebQuake({},now));
const w=await webStationState({clock:()=>now,fetcher:async()=>new Response(JSON.stringify([eq]))});assert.equal(w.mode,'web');assert.equal(w.quakeHealthy,true);assert.equal(w.quake.level,5);
const broken=await webStationState({clock:()=>now,fetcher:async()=>{throw Error('offline')}});assert.equal(broken.quakeHealthy,false);
assert.equal((await (await independentTvRoute(new Request('https://example.com/api/independent-tv?mode=web'),{},()=>now)).json()).status,'disabled');
assert.match(tvHtml,/id="webStation" hidden/);new Function(tvHtml.match(/<script id="web-independent-station">([\s\S]*?)<\/script>/)[1]);
console.log('Web station: shared schedule, quake cancellation, expiry and independent feature flag passed');

import {cleanTvComment,webTvCommentsRoute} from '../rankings/web-tv-comments.mjs';
assert.equal(cleanTvComment('  わこつ！  '),'わこつ！');
for(const bad of ['', '1 123456','<script>','https://example.com','a\nb','a'.repeat(81)])assert.equal(cleanTvComment(bad),null);
const commentsUrl='https://example.com/api/independent-tv?mode=comments';
assert.equal((await (await webTvCommentsRoute(new Request(commentsUrl),{})).json()).status,'disabled');
const commentsEnv={WEB_TV_ENABLED:'1',WEB_TV_COMMENTS_ENABLED:'1',WEB_TV_COMMENT_TOKEN:token,KICK_GIFT_DB:db};
assert.equal((await webTvCommentsRoute(new Request(commentsUrl+'&admin=1'),commentsEnv)).status,401);
assert.equal((await webTvCommentsRoute(new Request(commentsUrl,{method:'POST',headers:{origin:'https://other.example','content-type':'application/json'},body:'{"text":"test"}'}),commentsEnv)).status,403);
assert.match(tvHtml,/id="webCommentInput"/);
console.log('Web TV moderated comments: text validation, disabled flag, admin authentication and origin rejection passed');

const publicId='12345678-1234-4321-8765-123456789abc';
const commentRow={id:publicId,body:'確認済み',approved_at:now-1000,actor:'private-hmac',submitted_at:now-2000};
let revoked=false;
const commentDb={prepare(sql){return {bind(...args){return {async all(){assert.match(sql,/SELECT id,body,approved_at FROM/);assert.deepEqual(args,[now-20000,now]);return {results:revoked?[]:[commentRow]};},async run(){if(sql.includes('approved_at>0')){assert.equal(args[0],publicId);revoked=true;return {meta:{changes:1}};}return {meta:{changes:0}};}}},async run(){return {}}}}};
const cEnv={...commentsEnv,KICK_GIFT_DB:commentDb};
const getComments=()=>webTvCommentsRoute(new Request(commentsUrl),cEnv,()=>now);
const publicFeed=await (await getComments()).json();
assert.deepEqual(publicFeed,{schema:1,status:'ok',observedAt:now,items:[{id:publicId,text:'確認済み',approvedAt:now-1000}]});
const revoke=new Request(commentsUrl+'&admin=1',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({id:publicId,action:'revoke'})});
assert.equal((await webTvCommentsRoute(revoke,cEnv,()=>now)).status,200);
assert.deepEqual((await (await getComments()).json()).items,[]);
console.log('Web TV shared comment schema and authorized revocation passed');

import {pollResult,webTvPollRoute} from '../rankings/web-tv-poll.mjs';
const pollId='12345678-1234-4321-8765-123456789abc',pollRow={id:pollId,opened_at:now-1000,closes_at:now+19000,cancelled:0,yes:3,no:2};
assert.equal(pollResult(pollRow,now).phase,'open');
assert.equal(pollResult(pollRow,now+19000).outcome,'continue');
assert.equal(pollResult({...pollRow,yes:0,no:0},now+19000).outcome,'no-votes');
assert.equal(pollResult({...pollRow,yes:3,no:3},now+19000).outcome,'tie');
assert.equal(pollResult({...pollRow,cancelled:1},now).outcome,null);
assert.equal(pollResult(pollRow,now+34000),null);
assert.equal(pollResult({...pollRow,no:10000},now),null);
const pollUrl='https://example.com/api/independent-tv?mode=poll';
assert.equal((await (await webTvPollRoute(new Request(pollUrl),{})).json()).status,'disabled');
const pollEnv={WEB_TV_ENABLED:'1',WEB_TV_POLL_ENABLED:'1',WEB_TV_POLL_TOKEN:token,KICK_GIFT_DB:db};
assert.equal((await webTvPollRoute(new Request(pollUrl+'&admin=1'),pollEnv)).status,401);
assert.equal((await webTvPollRoute(new Request(pollUrl,{method:'POST',headers:{origin:'https://other.example','content-type':'application/json'},body:'{}'}),pollEnv)).status,403);
let cancelled=false;
const pollDb={prepare(sql){return {async first(){return {...pollRow,cancelled:Number(cancelled)};},async run(){return {}},bind(...args){return {async run(){assert.match(sql,/UPDATE web_tv_poll_v1 SET cancelled=1/);assert.deepEqual(args,[pollId,now]);cancelled=true;return {meta:{changes:1}};}}}}}};
const pEnv={...pollEnv,KICK_GIFT_DB:pollDb};
const pollGet=()=>new Request(pollUrl);
assert.equal((await (await webTvPollRoute(pollGet(),pEnv,()=>now,async()=>({quakeHealthy:true,quake:null}))).json()).poll.yes,3);
assert.equal((await (await webTvPollRoute(pollGet(),pEnv,()=>now,async()=>({quakeHealthy:false,quake:null}))).json()).status,'suspended');
assert.equal(cancelled,true);
assert.match(tvHtml,/id="sharedPollYes"/);
console.log('Shared TV poll: phase, result, expiry, auth, origin and safety suspension passed');

import {tvPageHtml} from '../rankings/independent-tv.mjs';
assert.match(tvPageHtml(tvHtml,{WEB_TV_ENABLED:'1'},new URL('https://example.com/rankings/tv')),/data-default-tv-mode="web"/);
assert.match(tvPageHtml(tvHtml,{WEB_TV_ENABLED:'1'},new URL('https://example.com/rankings/tv?mode=obs')),/data-default-tv-mode="obs"/);
assert.match(tvPageHtml(tvHtml,{},new URL('https://example.com/rankings/tv')),/data-default-tv-mode="obs"/);
for(const id of ['webOnAirClock','webWeatherCards','webNextProgram','webProgramLabel'])assert.ok(tvHtml.includes('id="'+id+'"'));
new Function(tvHtml.match(/<script id="web-independent-station">([\s\S]*?)<\/script>/)[1]);
console.log('OBS-free Web TV default and native broadcast graphics contracts passed');

/* OBS/Web news parity: fixed feed, bounded headline data, no stale or future entries. */
const rssNow=quarter+60000;
const rssItem=(title,at)=>'<item><title>'+title+'</title><pubDate>'+new Date(at).toUTCString()+'</pubDate></item>';
const rss='<rss version="2.0"><channel>'+rssItem('速報 &amp; 天気',rssNow-1000)+rssItem('速報 &amp; 天気',rssNow-2000)+rssItem('古い',rssNow-86400000)+rssItem('未来',rssNow+60000)+rssItem('&lt;script&gt;',rssNow-1000)+'</channel></rss>';
assert.deepEqual(parseWebNews(rss,rssNow).map(x=>x.title),['速報 & 天気']);
assert.throws(()=>parseWebNews('<!DOCTYPE rss><rss><channel></channel></rss>',rssNow));
assert.throws(()=>parseWebNews('<html>unavailable</html>',rssNow));
const newsUrls=[];
const newsState=await webStationState({clock:()=>rssNow,fetcher:async url=>{newsUrls.push(url);return new Response(url.endsWith('.xml')?rss:'[]');}});
assert.equal(newsState.newsHealthy,true);assert.equal(newsState.news[0].title,'速報 & 天気');assert.ok(newsUrls.includes('https://www.nhk.or.jp/rss/news/cat0.xml'));
const noNews=await webStationState({clock:()=>rssNow,fetcher:async url=>new Response(url.endsWith('.xml')?'bad rss':'[]')});
assert.equal(noNews.newsHealthy,false);assert.deepEqual(noNews.news,[]);assert.equal(noNews.quakeHealthy,true);
assert.match(tvHtml,/NHKニュース RSS/);

/* Web/OBS official event commentary parity. Execute the actual in-page pure helpers. */
const giftHelperPattern=/\/\/ BEGIN WEB GIFT COMMENTARY\r?\n([\s\S]*?)\/\/ END WEB GIFT COMMENTARY/;
const giftHelpers=tvHtml.match(giftHelperPattern);
// Git checkout can use CRLF on Windows; exercise both forms without weakening the helper assertions.
for(const eol of ['\n','\r\n'])assert.ok(tvHtml.replace(/\r?\n/g,eol).match(giftHelperPattern));
assert.ok(giftHelpers);
const {parseWebGiftStandings,webGiftPage}=new Function(giftHelpers[1]+';return {parseWebGiftStandings,webGiftPage};')();
const giftNow=quarter+600000, giftAt=giftNow-1000;
const giftRow={key:'event-a',userId:'123',name:'配信者A',title:'公式イベント',rank:1,points:1200,at:giftAt,period:'active',metric:'gift',scope:'event',stale:false,priorRank:3,priorPoints:1000,priorAt:giftAt-30000};
const giftPayload=(rows,extra={})=>({status:'ok',checkedAt:giftNow,eventNews:{latestStandings:rows,events:[{key:'event-a',period:'active'}],...extra}});
const gifts=parseWebGiftStandings(giftPayload([giftRow,{...giftRow,userId:'456',name:'配信者B',rank:2,points:1000}]),giftNow);
assert.equal(gifts.length,2);
const page=webGiftPage(gifts,giftNow,giftNow);
assert.match(page.lines[0],/UP 2/);assert.match(page.commentary,/200ポイント/);
assert.equal(webGiftPage(gifts,giftNow+30000,giftNow),null);
assert.equal(webGiftPage(gifts,giftNow+60000,giftNow),null);
for(const change of [{period:'unknown'},{period:'ended'},{stale:true},{metric:'advertising'},{scope:'audition-total'},{at:giftNow-180000},{at:giftNow+1}])assert.deepEqual(parseWebGiftStandings(giftPayload([{...giftRow,...change}]),giftNow),[]);
assert.deepEqual(parseWebGiftStandings(giftPayload([giftRow],{endedKeys:['event-a']}),giftNow),[]);
assert.deepEqual(parseWebGiftStandings({...giftPayload([giftRow]),status:'stale'},giftNow),[]);
assert.deepEqual(parseWebGiftStandings({...giftPayload([giftRow]),checkedAt:giftNow-60000},giftNow),[]);
assert.equal(parseWebGiftStandings(giftPayload([giftRow,{...giftRow}]),giftNow).length,1);


/* OBS/Web comment voice: never read existing, expired, unsafe or unapproved-shape items. */
const voiceHelpers=tvHtml.match(/\/\/ BEGIN WEB COMMENT SPEECH\r?\n([\s\S]*?)\/\/ END WEB COMMENT SPEECH/);
assert.ok(voiceHelpers);
const webSpeechCandidate=new Function(voiceHelpers[1]+';return webSpeechCandidate;')();
const voiceNow=quarter+123000,voiceItem={id:'12345678-1234-4321-8765-123456789abc',text:'こんにちは',approvedAt:voiceNow-1000};
assert.equal(webSpeechCandidate(voiceItem,voiceNow,voiceNow-2000),'こんにちは');
assert.equal(webSpeechCandidate(voiceItem,voiceNow,voiceNow-1000),null);
for(const change of [{id:'invalid'},{approvedAt:voiceNow+1},{approvedAt:voiceNow-10001},{text:'https://example.com'},{text:'123456 2'},{text:'<script>'},{text:'\n危険'},{text:'a'.repeat(81)}])assert.equal(webSpeechCandidate({...voiceItem,...change},voiceNow,voiceNow-20000),null);
assert.match(tvHtml,/id="webCommentAudio"[^>]*aria-pressed="false"/);
assert.match(tvHtml,/function clearFlow\(\)\{[^}]*stopCommentSpeech\(\)/);
assert.match(tvHtml,/speechSynthesis\.speaking\|\|speechSynthesis\.pending/);
new Function(tvHtml.match(/<script id="web-independent-station">([\s\S]*?)<\/script>/)[1]);
console.log('Web comment voice freshness, safe text, opt-in and priority contracts passed');


/* Japanese caster profiles: allowlisted voices, safe rates and emergency priority. */
const casterHelpers=tvHtml.match(/\/\/ BEGIN WEB CASTER SETTINGS\r?\n([\s\S]*?)\/\/ END WEB CASTER SETTINGS/);
assert.ok(casterHelpers);
const {webCasterOptions,webCasterProfile}=new Function(casterHelpers[1]+';return {webCasterOptions,webCasterProfile};')();
assert.deepEqual(webCasterOptions([{lang:'ja-JP',voiceURI:'ja',name:'日本語'},{lang:'en-US',voiceURI:'en',name:'English'},{lang:'japanese',voiceURI:'bad',name:'bad'}]).map(x=>x.voiceURI),['ja']);
assert.deepEqual(webCasterProfile('1.15','0.75','quake'),{rate:.85,volume:.75});
assert.deepEqual(webCasterProfile('1.15','1','weather'),{rate:1,volume:1});
assert.deepEqual(webCasterProfile('9','0','news'),{rate:1,volume:1});
assert.deepEqual(webCasterProfile('1.15','0.5','comment'),{rate:1.15,volume:.5});
assert.equal(webSpeechCandidate({...voiceItem,text:'\r\nこんにちは'},voiceNow,voiceNow-20000),null);
for(const id of ['webCasterVoice','webCasterRate','webCasterVolume','webCasterTest'])assert.ok(tvHtml.includes('id="'+id+'"'));
new Function(tvHtml.match(/<script id="web-independent-station">([\s\S]*?)<\/script>/)[1]);
console.log('Web Japanese caster voice selection and programme speed passed');


/* LIVE cruise: personal in-player choice and server-side disaster preemption. */
const sharedPlan=buildCruisePlan(frames,reviewed,now);
const [viewerA,viewerB]=await Promise.all([sharedLiveCruise(sharedCruiseDb,sharedPlan,()=>now),sharedLiveCruise(sharedCruiseDb,{...sharedPlan,items:[...sharedPlan.items].reverse()},()=>now)]);
assert.equal(viewerA.status,'ok');assert.equal(viewerA.current.key,viewerB.current.key);assert.equal(viewerA.poll.id,viewerB.poll.id);
const late=await sharedLiveCruise(sharedCruiseDb,sharedPlan,()=>now+1000);assert.equal(late.current.key,viewerA.current.key);
const fresh={...sharedPlan,items:sharedPlan.items.map(v=>({...v,expiresAt:now+300000}))};
const input={id:viewerA.poll.id,session:'a'.repeat(32),choice:1};
assert.equal(await castLiveCruiseVote(sharedCruiseDb,token,input,()=>now+39999),false);
assert.equal(await castLiveCruiseVote(sharedCruiseDb,token,input,()=>now+40000),true);
assert.equal(await castLiveCruiseVote(sharedCruiseDb,token,input,()=>now+41000),false);
assert.equal(await castLiveCruiseVote(sharedCruiseDb,token,{...input,session:'b'.repeat(32)},()=>now+41000),true);
assert.equal(await castLiveCruiseVote(sharedCruiseDb,token,{...input,session:'c'.repeat(32),choice:2},()=>now+42000),true);
const tally=await sharedLiveCruise(sharedCruiseDb,fresh,()=>now+45000);assert.equal(tally.poll.yes,2);assert.equal(tally.poll.no,1);
assert.equal(await castLiveCruiseVote(sharedCruiseDb,token,{...input,session:'d'.repeat(32)},()=>now+60000),false);
const [extended,extendedB]=await Promise.all([sharedLiveCruise(sharedCruiseDb,fresh,()=>now+60000),sharedLiveCruise(sharedCruiseDb,fresh,()=>now+60000)]);
assert.equal(extended.current.key,viewerA.current.key);assert.equal(extended.poll.id,extendedB.poll.id);assert.equal(extended.previousResult.outcome,'continue');assert.equal(extended.slotEndsAt,now+120000);
assert.equal(await castLiveCruiseVote(sharedCruiseDb,token,{...input,id:extended.poll.id,choice:2},()=>now+100000),true);
const next=await sharedLiveCruise(sharedCruiseDb,fresh,()=>now+120000);assert.notEqual(next.current.key,extended.current.key);assert.equal(next.previousResult.outcome,'next');
const noVotes=await sharedLiveCruise(sharedCruiseDb,fresh,()=>now+180000);assert.equal(noVotes.previousResult.outcome,'no-votes');assert.notEqual(noVotes.current.key,next.current.key);
const removed=await sharedLiveCruise(sharedCruiseDb,{...fresh,items:fresh.items.filter(x=>x.key!==noVotes.current.key)},()=>now+181000);assert.equal(removed.previousResult.outcome,'unavailable');assert.notEqual(removed.current.key,noVotes.current.key);
assert.equal((await sharedLiveCruise(null,sharedPlan,()=>now)).status,'waiting');
const voteEnv={LIVE_CRUISE_ENABLED:'1',WEB_TV_POLL_TOKEN:token,KICK_GIFT_DB:sharedCruiseDb};
const voteReq=(origin='https://example.com')=>new Request('https://example.com/api/live-cruise',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({...input,id:removed.poll.id})});
assert.equal((await liveCruiseRoute(voteReq('https://wrong.example'),voteEnv,{clock:()=>now+221000,readSafety:async()=>({quakeHealthy:true,quake:null})})).status,403);
assert.equal((await liveCruiseRoute(voteReq(),voteEnv,{clock:()=>now+221000,readSafety:async()=>({quakeHealthy:true,quake:{}})})).status,409);
assert.equal((await liveCruiseRoute(voteReq(),voteEnv,{clock:()=>now+221000,readSafety:async()=>({quakeHealthy:true,quake:null})})).status,200);
assert.equal(await castLiveCruiseVote(sharedCruiseDb,token,{...input,id:removed.poll.id,session:'e'.repeat(32),choice:2},()=>now+222000),true);
const tieResult=await sharedLiveCruise(sharedCruiseDb,fresh,()=>now+241000);assert.equal(tieResult.previousResult.outcome,'tie');

for(const safety of [{quakeHealthy:false,quake:null},{quakeHealthy:true,quake:{id:'test'}}]){
 const result=await (await liveCruiseRoute(get(),{LIVE_CRUISE_ENABLED:'1'},{clock:()=>now,readSafety:async()=>safety,readFrames:async()=>{throw Error('must not read frames during suspension');}})).json();
 assert.equal(result.status,'suspended');assert.deepEqual(result.items,[]);
}
for(const id of ['crMedia','crStart','crFull','crCountdown','crPoll','crPollYes','crPollNo','crPollTime'])assert.ok(tvHtml.includes('id="'+id+'"'));
new Function(tvHtml.match(/<script id="ai-live-cruise">([\s\S]*?)<\/script>/)[1]);


/* Video cruise feedback is scoped to a specific common broadcast occurrence. */
import {videoPollWindow,videoPollRoute} from '../rankings/web-tv-video-poll.mjs';
import {sharedFeaturePlan as videoPollPlan} from '../rankings/web-tv-shared-feature.mjs';
const vpEpoch=now-40000,vpPlan=videoPollPlan(JSON.stringify({schema:1,epoch:vpEpoch,version:'vp-test',items:[{platform:'youtube',id:'abcdefghijk',title:'動画A',person:'試験',durationSeconds:60,approved:true}]}));
assert.equal(await videoPollWindow(vpPlan,vpEpoch+39999),null);
const vp=await videoPollWindow(vpPlan,vpEpoch+40000);
assert.equal(vp.phase,'open');assert.equal(vp.closesAt,vpEpoch+60000);
const customTiming={delaySeconds:10,durationSeconds:15,extensionSeconds:30};
assert.equal((await videoPollWindow(vpPlan,vpEpoch+25000,customTiming)).phase,'closed');
assert.equal(await videoPollWindow(vpPlan,vpEpoch+60000),null);
assert.notEqual(vp.id,(await videoPollWindow({...vpPlan,version:'vp-next'},vpEpoch+40000)).id);
const vpReq=new Request('https://example.com/api/independent-tv?mode=video-cruise-poll');
assert.equal((await (await videoPollRoute(vpReq,{})).json()).status,'disabled');
for(const id of ['videoPoll','videoPollYes','videoPollNo','videoPollTime'])assert.ok(tvHtml.includes('id="'+id+'"'));
for(const x of tvHtml.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))new Function(x[1]);

assert.doesNotMatch(tvHtml,/id="crNext"|id="crSkip"|自分の視聴のみ・共通投票ではありません/);
console.log('Shared LIVE cruise selection, late join and fail-closed playback passed');


/* Approved request queue: fixed media identities, contiguous server slots and stable current occurrence. */
import {requestCatalog,requestQueuePlan,videoRequestRoute} from '../rankings/web-tv-shared-feature.mjs';
const rqVideo={platform:'youtube',id:'abcdefghijk',title:'動画A',person:'試験',durationSeconds:60,approved:true};
const rqOther={...rqVideo,id:'abcdefghij2',title:'動画B'};
const rqEnv={WEB_TV_CRUISE_REQUEST_CATALOG:JSON.stringify([rqVideo,rqOther])};
assert.equal(requestCatalog(rqEnv).length,2);
assert.equal(requestCatalog({WEB_TV_CRUISE_REQUEST_CATALOG:JSON.stringify([{...rqVideo,approved:false}])}),null);
const rqRows=[{id:'12345678-1234-4321-8765-123456789abc',starts_at:now,ends_at:now+60000,payload:JSON.stringify(rqVideo)},{id:'12345678-1234-4321-8765-123456789abd',starts_at:now+60000,ends_at:now+120000,payload:JSON.stringify(rqOther)}];
assert.equal(requestQueuePlan(rqRows,now).items.length,2);
assert.equal(requestQueuePlan(rqRows,now+60000).items[0].id,rqOther.id);
assert.equal(requestQueuePlan(rqRows,now+120000),null);
assert.throws(()=>requestQueuePlan([rqRows[0],{...rqRows[1],starts_at:now+61000}],now));
assert.equal(requestQueuePlan([rqRows[0]],now).version,requestQueuePlan(rqRows,now).version);
assert.equal((await (await videoRequestRoute(new Request('https://example.com/api/independent-tv?mode=video-cruise-request'),{})).json()).status,'disabled');
for(const id of ['videoColorBars','videoRequestControls','videoRequestSelect','videoRequestSend'])assert.ok(tvHtml.includes('id="'+id+'"'));
for(const x of tvHtml.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))new Function(x[1]);

// LIVE cruise poll is in the custom stage, never over the third-party iframe.
const cruiseMarkup=tvHtml.slice(tvHtml.indexOf('<section id="aiCruiseView"'),tvHtml.indexOf('<section id="sharedVideoView"'));
assert.match(cruiseMarkup,/<div id="crStage"[\s\S]*?<section id="crPoll"[\s\S]*?<\/section><\/div><div class="cr-tools">/);
assert.match(cruiseMarkup,/<div id="crPollDock"><\/div>/);
assert.match(tvHtml,/function placePoll\(embedded\)\{const host=by\(embedded\?'crPollDock':'crStage'\)/);
assert.match(tvHtml,/placePoll\(joined&&allowed\);paintPoll\(now\)/);
assert.match(tvHtml,/#crStage>#crPoll\{position:absolute;z-index:3;left:50%;top:50%;transform:translate\(-50%,-50%\)/);
assert.match(tvHtml,/#crPoll\[hidden\]\{display:none!important\}/);
console.log('LIVE cruise in-player poll and third-party player separation passed');

// Reference player design: distinct percentages, totals, countdown track and vote selection.
for(const id of ['crPollProgress','crYesPct','crNoPct','crPollTotal'])assert.ok(cruiseMarkup.includes('id="'+id+'"'));
assert.match(cruiseMarkup,/このまま見る<\/b><small id="crExtensionLabel">60秒延長/);
assert.match(cruiseMarkup,/次の配信へ<\/b><small>巡回を続ける/);
assert.match(tvHtml,/voteChoice\.set\(p.id,choice\)/);

// Settings are immutable for a programme already in progress.
const newClock=now+242000,changed={delaySeconds:10,durationSeconds:15,extensionSeconds:45};
const beforeChange=await sharedLiveCruise(sharedCruiseDb,{...fresh,items:fresh.items.map(x=>({...x,expiresAt:now+900000}))},()=>newClock,changed);
assert.equal(beforeChange.poll.id,tieResult.poll.id);assert.equal(beforeChange.poll.closesAt,tieResult.poll.closesAt);
const changedNext=await sharedLiveCruise(sharedCruiseDb,{...fresh,items:fresh.items.map(x=>({...x,expiresAt:now+900000}))},()=>tieResult.slotEndsAt,changed);
assert.equal(changedNext.poll.openedAt-changedNext.slotStartedAt,10000);assert.equal(changedNext.poll.closesAt-changedNext.poll.openedAt,15000);assert.equal(changedNext.poll.extensionSeconds,45);
const videoTimingDb=sharedCruiseDb;
assert.equal(await videoPollWindow(vpPlan,vpEpoch+1000,customTiming,videoTimingDb),null);
const pinnedVideo=await videoPollWindow(vpPlan,vpEpoch+10000,{delaySeconds:40,durationSeconds:20,extensionSeconds:60},videoTimingDb);
assert.equal(pinnedVideo.closesAt,vpEpoch+25000);
assert.equal(pollResult({...pollRow,closes_at:pollRow.opened_at+35000},now).phase,'open');


/* Ranking card uses a lightweight Web summary, preserving OBS fallback only when Web is disabled. */
import {webTvCardState} from '../rankings/independent-tv.mjs';
assert.equal((await webTvCardState({},()=>now)).status,'disabled');
const cardEnv={WEB_TV_ENABLED:'1'};
const cardState=await webTvCardState(cardEnv,()=>now,async()=>({quakeHealthy:true,quake:null}));
assert.equal(cardState.status,'scheduled');assert.equal(cardState.current.title,webStationSchedule(now).current.title);assert.equal(cardState.next.from,cardState.current.to);assert.equal(cardState.viewerSessions,null);assert.equal(cardState.expiresAt,now+15000);
assert.equal((await webTvCardState(cardEnv,()=>now,async()=>({quakeHealthy:false,quake:null}))).status,'safety-unavailable');
const quakeCard=await webTvCardState(cardEnv,()=>now,async()=>({quakeHealthy:true,quake:{intensity:'5弱',region:'試験地域',expiresAt:now+1000}}));
assert.equal(quakeCard.status,'quake');assert.equal(quakeCard.next,null);
assert.equal((await webTvCardState({...cardEnv,TV_ADMIN_WINDOWS:{web:{enabled:false}}},()=>now,async()=>{throw Error('outside hours')})).status,'waiting');
const publicDb={prepare(sql){assert.match(sql,/COUNT\(DISTINCT actor\)/);return {bind(){return {async first(){return {active:12};}}}}}};
const publicCard=await webTvCardState({...cardEnv,WEB_TV_PUBLIC_METRICS_ENABLED:'1',WEB_TV_METRICS_ENABLED:'1',WEB_TV_ADMIN_ENABLED:'1',WEB_TV_ADMIN_TOKEN:'a'.repeat(32),KICK_GIFT_DB:{prepare(sql){if(sql.includes('CREATE TABLE'))return {async run(){}};if(sql.includes('SELECT revision,payload'))return {async first(){return null;}};return publicDb.prepare(sql);}}},()=>now,async()=>({quakeHealthy:true,quake:null}));
assert.equal(publicCard.viewerSessions.count,12);
for(const id of ['ktNext','ktUpdated'])assert.ok(rankHtml.includes('id="'+id+'"'));
assert.match(rankHtml,/\/api\/independent-tv\?mode=web-card/);
new Function(rankHtml.match(/<script id="kanachin-tv-card">([\s\S]*?)<\/script>/)[1]);

// Shared video programme metadata precedes the player, in both cruise and feature modes.
assert.match(tvHtml,/<div id="sharedVideoHeader"[\s\S]*?id="sharedVideoTitle"[\s\S]*?id="sharedVideoHeaderStatus"[\s\S]*?id="sharedVideoHeaderRemain"[\s\S]*?<div class="stage" id="sharedVideoStage">/);
assert.match(tvHtml,/動画クルーズ｜リクエスト待ち/);

import {validRankingCommentRoom} from '../rankings/web-tv-comments.mjs';
assert.equal(validRankingCommentRoom('nico|lv12345678|'+now,now),true);
assert.equal(validRankingCommentRoom('kick|example|'+now,now),true);
assert.equal(validRankingCommentRoom('nico|example|'+now,now),false);
assert.equal(validRankingCommentRoom('kick|example|'+(now+60000),now),false);
assert.equal(validRankingCommentRoom('all',now),false);
const roomDb=new DatabaseSync(':memory:');
const roomAdapter={prepare(sql){let args=[];return {bind(...v){args=v;return this},async run(){return {meta:{changes:Number(roomDb.prepare(sql).run(...args).changes)}}},async all(){return {results:roomDb.prepare(sql).all(...args)}}};}};
const roomEnv={WEB_TV_COMMENTS_ENABLED:'1',RANKING_TV_COMMENTS_ENABLED:'1',WEB_TV_COMMENT_TOKEN:token,KICK_GIFT_DB:roomAdapter};
const roomA='nico|lv12345678|'+now,roomB='kick|example|'+now;
const roomRequest=(room,method='GET',body=null,admin=false)=>new Request('https://example.com/api/independent-tv?mode=comments&room='+encodeURIComponent(room)+(admin?'&admin=1':''),{method,headers:{origin:'https://example.com','cf-connecting-ip':'192.0.2.1','content-type':'application/json',...(admin?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
assert.equal((await independentTvRoute(roomRequest(roomA,'POST',{text:'こんにちは'}),roomEnv,()=>now)).status,202);
assert.equal((await independentTvRoute(roomRequest(roomB,'POST',{text:'別番組'}),roomEnv,()=>now)).status,429);
assert.equal((await (await independentTvRoute(roomRequest(roomA),roomEnv,()=>now)).json()).items.length,0);
const pendingRooms=await (await independentTvRoute(roomRequest('all','GET',null,true),roomEnv,()=>now)).json();
assert.equal(pendingRooms.items[0].room,roomA);
assert.equal((await independentTvRoute(roomRequest('all','POST',{id:pendingRooms.items[0].id,action:'approve'},true),roomEnv,()=>now)).status,200);
assert.equal((await (await independentTvRoute(roomRequest(roomA),roomEnv,()=>now)).json()).items[0].text,'こんにちは');
assert.equal((await (await independentTvRoute(roomRequest(roomB),roomEnv,()=>now)).json()).items.length,0);

const creatorA='creator|nico|user:123',creatorB='creator|nico|channel:123',creatorK='creator|kick|example';
for(const room of [creatorA,creatorB,creatorK]){assert.equal(validRankingCommentRoom(room,now),true);assert.equal(validRankingCommentRoom(room,now+365*86400000),true);}
for(const room of ['creator|nico|user:0','creator|nico|lv123456','creator|kick|../bad','creator|kick|Example'])assert.equal(validRankingCommentRoom(room,now),false);
const later=now+60000;
assert.equal((await independentTvRoute(roomRequest(creatorA,'POST',{text:'放送後も会話'}),roomEnv,()=>later)).status,202);
const pendingCreator=await(await independentTvRoute(roomRequest('all','GET',null,true),roomEnv,()=>later)).json();
const message=pendingCreator.items.find(x=>x.room===creatorA);assert.ok(message);
assert.equal((await independentTvRoute(roomRequest('all','POST',{id:message.id,action:'approve'},true),roomEnv,()=>later)).status,200);
assert.equal((await(await independentTvRoute(roomRequest(creatorA),roomEnv,()=>later)).json()).items[0].text,'放送後も会話');
assert.equal((await(await independentTvRoute(roomRequest(creatorB),roomEnv,()=>later)).json()).items.length,0);
assert.equal((await(await independentTvRoute(roomRequest(creatorA),roomEnv,()=>later+3600001)).json()).items.length,0);
console.log('Persistent creator comments: offline posting, moderation, room separation, expiry passed');
roomDb.close();


/* Web caster programme introductions: first 15s only, known programme names and exact next-slot binding. */
const introHelper=tvHtml.match(/\/\/ BEGIN WEB CASTER INTRO\r?\n([\s\S]*?)\/\/ END WEB CASTER INTRO/);
assert.ok(introHelper);
const webCasterIntro=new Function(introHelper[1]+';return webCasterIntro;')();
const introSlot={kind:'news',from:now,to:now+60000},introNext={kind:'weather',from:now+60000,to:now+120000};
assert.match(webCasterIntro(introSlot,introNext,now).text,/ニュースの時間です。.*全国の天気予報/);
assert.equal(webCasterIntro(introSlot,introNext,now+15000),null);
assert.equal(webCasterIntro(introSlot,introNext,now-1),null);
assert.equal(webCasterIntro({...introSlot,kind:'unknown'},introNext,now),null);
assert.doesNotMatch(webCasterIntro(introSlot,{...introNext,from:now+61000},now).text,/このあと/);
assert.match(tvHtml,/kind!=='quake'&&programmeSpeech/);
assert.match(tvHtml,/if\(rankingSlot\)\{void refreshGift\(d.observedAt\);void refreshArticle/);
new Function(tvHtml.match(/<script id="web-independent-station">([\s\S]*?)<\/script>/)[1]);


/* Shared cruise caster: bounded programme text, opt-in and vote-window priority. */
const cruiseCasterHelper=tvHtml.match(/\/\/ BEGIN CRUISE CASTER TEXT\r?\n([\s\S]*?)\/\/ END CRUISE CASTER TEXT/);
assert.ok(cruiseCasterHelper);
const {cruiseCasterText,cruiseCasterEligible}=new Function(cruiseCasterHelper[1]+';return {cruiseCasterText,cruiseCasterEligible};')();
assert.match(cruiseCasterText('live',{platform:'kick',name:'配信者A',title:'雑談'}),/配信者Aさんの配信です/);
assert.match(cruiseCasterText('video-cruise',{platform:'youtube',title:'動画A'}),/YouTubeの動画、動画A/);
assert.match(cruiseCasterText('feature',{platform:'nico',person:'人物A',title:'動画A'}),/人物Aの特集/);
assert.equal(cruiseCasterText('live',{platform:'youtube',name:'配信者A',title:'雑談'}),null);
assert.equal(cruiseCasterText('live',{platform:'nico',name:'配信者A',title:'https://example.com'}),null);
assert.equal(cruiseCasterText('video-cruise',{platform:'nico',title:'<script>'}),null);
assert.equal(cruiseCasterEligible(now,now+8000),true);
assert.equal(cruiseCasterEligible(now,now+7999),false);
assert.match(tvHtml,/id="crCasterAudio"[^>]*aria-pressed="false"/);
assert.match(tvHtml,/id="videoCasterAudio"[^>]*aria-pressed="false"/);
for(const x of tvHtml.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))new Function(x[1]);


/* All-channel guide follows JST overnight windows, common programme clock and disabled flags. */
import {tvGuideState,tvGuideWindows} from '../rankings/independent-tv.mjs';
const guideNow=Date.parse('2026-12-14T23:30:00+09:00');
const guideEnd=guideNow+21600000;
assert.deepEqual(tvGuideWindows({enabled:true,start:'22:00',end:'02:00'},guideNow,guideEnd),[{from:guideNow,to:Date.parse('2026-12-15T02:00:00+09:00')}]);
assert.deepEqual(tvGuideWindows({enabled:false,start:'00:00',end:'00:00'},guideNow,guideEnd),[]);
const guide=tvGuideState({WEB_TV_ENABLED:'1',LIVE_CRUISE_ENABLED:'1'},guideNow);
assert.equal(guide.channels.length,7);assert.equal(guide.channels.find(c=>c.id==='obs').status,'disabled');
assert.equal(guide.channels.find(c=>c.id==='live-cruise').status,'scheduled');
assert.equal(guide.programmes[0].title,webStationSchedule(guideNow).current.title);
assert.equal(guide.programmes[0].from,guideNow);assert.equal(guide.programmes.at(-1).to,guideEnd);
assert.equal(guide.programmes.filter(p=>p.inProgress).length,1);
const limitedGuide=tvGuideState({WEB_TV_ENABLED:'1',TV_ADMIN_WINDOWS:{web:{enabled:true,start:'00:00',end:'01:00'}}},guideNow);
assert.equal(limitedGuide.channels[0].status,'outside-hours');assert.equal(limitedGuide.programmes[0].from,Date.parse('2026-12-15T00:00:00+09:00'));assert.equal(limitedGuide.programmes.at(-1).to,Date.parse('2026-12-15T01:00:00+09:00'));
assert.equal(tvGuideState({},guideNow).programmes.length,0);
assert.equal((await (await independentTvRoute(new Request('https://example.com/api/independent-tv?mode=guide'),{WEB_TV_ENABLED:'1'},()=>guideNow)).json()).status,'ok');
for(const id of ['allTvGuide','allTvChannels','allTvProgrammes'])assert.ok(tvHtml.includes('id="'+id+'"'));
new Function(tvHtml.match(/<script id="all-tv-guide">([\s\S]*?)<\/script>/)[1]);


// All seven modes from the shared station navigation; selection channels have no fictional schedule.
for(const id of ['ranking-live','nico-official']){
 const entry=guide.channels.find(c=>c.id===id);assert.equal(entry.status,'on-demand');assert.deepEqual(entry.windows,[]);
}
assert.match(tvHtml,/id="rankingLiveMode"[^>]*|href="\/rankings\/next\?tv=1"/);
assert.match(tvHtml,/id="officialLiveMode"[^>]*|href="\/rankings\/next\?tv=official"/);
assert.match(rankHtml,/id="ranking-tv-heartbeat"/);
new Function(rankHtml.match(/<script id="ranking-tv-heartbeat">([\s\S]*?)<\/script>/)[1]);


/* Official-only channel: no unknown starts, held rows, general users, or replacement of a still-live selection. */
const officialHelper=rankHtml.match(/\/\/ BEGIN OFFICIAL CHANNEL SELECTION\r?\n([\s\S]*?)\/\/ END OFFICIAL CHANNEL SELECTION/);
assert.ok(officialHelper);
const {officialChannelRows,officialChannelChoice}=new Function(officialHelper[1]+';return {officialChannelRows,officialChannelChoice};')();
const offRow={id:'lv12345678',programKind:'official',startedAt:now-60000};
const laterOff={...offRow,id:'lv12345679',startedAt:now-1000};
const offRows=officialChannelRows([laterOff,offRow,{...offRow,id:'lv12345680',programKind:'user'},{...offRow,id:'lv12345681',held:true},{...offRow,id:'lv12345682',startedAt:now+1000},{...offRow,id:'lv12345683',startedAt:null},offRow],now);
assert.equal(offRows.length,2);assert.equal(officialChannelChoice(offRows,'').r.id,offRow.id);
assert.equal(officialChannelChoice(offRows,laterOff.id+'|'+laterOff.startedAt).r.id,laterOff.id);
assert.equal(officialChannelChoice([],offRow.id),null);
assert.match(rankHtml,/id="officialChannelAuto"[^>]*aria-pressed="false"/);
assert.match(rankHtml,/id="officialChannelSchedule"/);
assert.match(rankHtml,/テストパターン｜取得済み公式放送なし/);
for(const x of rankHtml.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))new Function(x[1]);
