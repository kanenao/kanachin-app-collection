'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function testV23(browser){
 await import('./kick-observations-287.mjs');
 await import('./kick-raid-archive-288.mjs');
 await import('./kick-growth-archive-289.mjs');
 await import('./kick-estimates-290.mjs');
 await import('./kick-candles-291.mjs');
 await import('./kick-followers-286.mjs');
 await import('./ai-desk.test.mjs');
 await import('./live-reporter.test.mjs');
 const html=fs.readFileSync('rankings/v23.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
 assert.ok(worker.includes('rankingAudienceHtml(festivalPage448(rankingV23Html,festivalFeed416(kouhakuSetlist404),"ranking"),await rankingAnalyticsEnv(env),"next")'));
 assert.doesNotMatch(html,/KANACHIN TV|テレビ中継モード|window\.fetch\s*=|window\.previewRankingWatch|sample_streamer_|id="broadcast|id="independentTvPreviewCard/);
 for(const token of ['ranking-masthead','large-thumb-patch','v9-kick-appearance','NICO_HEADER_MARKS','officialEventCenterFactory','supportRankingCenterFactory','programGuideFactory','featuredLiveFactory','kickIntelligenceFactory','platformLegendFactory','nicoEventCarouselFactory','liveBulletins','savedLedgerPanel','discoveryQuery'])assert.ok(html.includes(token),token);
 const vm=require('node:vm');
 const {TEAM_SOURCES,INITIAL_ROSTERS,parseTeamRoster,teamScriptPath,teamRosterResponse,legacyTeamReference538}=await import('../rankings/kick-team-roster.mjs');
 assert.ok(INITIAL_ROSTERS.kickers.teams['キッカーズ'].includes('toro72'));assert.ok(INITIAL_ROSTERS.kickers.teams['キッカーズ2'].includes('orehareowakiga'));
 assert.ok(!INITIAL_ROSTERS.kickers.teams['キッカーズ'].includes('orehareowakiga'));assert.ok(INITIAL_ROSTERS.yukickers.teams['ユキッカーズ'].includes('yami8311'));
 const legacyNow538=Date.now(),legacyRow538={id:'fixture',kickBroadcasterId:'123',kickTeamSource:'参考掲載情報（公式未確認）',kickTeams:['無法地帯','キッカーズ','イルカの輪','無法地帯']};assert.deepEqual(legacyTeamReference538(legacyRow538,legacyNow538,legacyNow538)?.teams,['無法地帯','イルカの輪']);assert.equal(legacyTeamReference538({...legacyRow538,kickOfficialId:456},legacyNow538,legacyNow538),null);assert.equal(legacyTeamReference538({...legacyRow538,held:true},legacyNow538,legacyNow538),null);assert.equal(legacyTeamReference538(legacyRow538,legacyNow538-180001,legacyNow538),null);assert.equal(legacyTeamReference538({...legacyRow538,kickTeamSource:'other'},legacyNow538,legacyNow538),null);
 const h285='<html><head><title>メンバー | キッカーズ公式サイト</title><script type="module" src="/assets/index-fixture.js"></script></head></html>';
 const fixture285=(id,team)=>'{id:"'+id+'",name:"配信者",romanName:"NAME",role:"MEMBER",image:"/image/members/test.webp",socials:{kick:"https://kick.com/'+id+'"},description:"test",team:["'+team+'"]}';
 const script285=Object.entries({'1st':5,'2nd':4,'3rd':4,'manager':2}).flatMap(([t,n])=>Array.from({length:n},(_,i)=>fixture285(t+'_'+i,t))).join(',');
 assert.equal(parseTeamRoster('kickers',h285,script285)['キッカーズ'].length,5);assert.equal(parseTeamRoster('kickers',h285,script285.replace('kick.com/1st_0','kick.com/wrong')),null);
 assert.equal(teamScriptPath('kickers',h285),'https://kickers.tokyo/assets/index-fixture.js');
 const stamp285=Math.max(...Object.values(INITIAL_ROSTERS).map(x=>x.checkedAt))+1000,mem285=new Map();const oldKickers538={checkedAt:INITIAL_ROSTERS.kickers.checkedAt-1000,teams:{...INITIAL_ROSTERS.kickers.teams,'キッカーズ3':[...INITIAL_ROSTERS.kickers.teams['キッカーズ3'],'dodonchan']}};mem285.set('https://fixture.local/__cache/kick-team-roster285/kickers',new Response(JSON.stringify(oldKickers538)));
 const res285=await teamRosterResponse(new Request('https://fixture.local/api/kick-team-rosters'),{read:()=>{throw Error('weekly seed should not cause fetch')},cache:{match:async key=>mem285.get(key.url)?.clone(),put:async(key,val)=>mem285.set(key.url,val.clone())},json:(data,status=200,cc='no-store')=>new Response(JSON.stringify(data),{status,headers:{'cache-control':cc}}),now:stamp285});
 const official538=await res285.json();assert.equal(official538.sources.length,5);assert.ok(!official538.sources.find(x=>x.kind==='kickers').teams['キッカーズ3'].includes('dodonchan'));assert.ok(official538.sources.find(x=>x.kind==='skippers').teams['スキッパーズ2'].includes('yutsuokundesu'));
 const avatar285=vm.runInNewContext(worker.slice(worker.indexOf('function kickAvatar285('),worker.indexOf('function homeThumbnailTarget('))+';kickAvatar285',{URL});
 const photo285='https://files.kick.com/images/user/123/profile_image/conversion/actual-medium.webp';assert.equal(avatar285(photo285,'123'),photo285);assert.equal(avatar285(photo285,'456'),'');assert.equal(avatar285(photo285.replace('files.kick.com','evil.invalid'),'123'),'');

 const newsRelay275=vm.runInNewContext(worker.slice(worker.indexOf('function safeGiftNews180('),worker.indexOf('async function cfGiftNews180('))+';safeGiftNews180',{validGiftImage184:()=>null});
 const eventsParser284=vm.runInNewContext(worker.slice(worker.indexOf('function safeKickEvents143('),worker.indexOf('let kickEventsPending308'))+';({parseKickEventPage284,safeKickEvents143,kickEventsApi367,kickEventApiPage367})',{URL,Date,JSON,Set,Map});
 const event284={id:'fixture',slug:'japan-event',title:'日本語のイベント',description:'東京都で開催',phase:'pre',is_draft:false,default_language:'ja',languages:['ja'],start_time:new Date(Date.now()+86400000).toISOString(),end_time:new Date(Date.now()+2*86400000).toISOString(),category:{name:'Pachinko'},view_count:0,num_livestreams:0,assets:{promo_banner:'https://content.kick.com/public/events/promo/banners/fixture.png'},organiser:{channel:{slug:'host'},user:{username:'公式主催者'}}};
 const html284=(phase,events)=>'<html><head><link rel="canonical" href="https://kick.com/events/browse/'+phase+'"></head><body><script>self.__next_f.push('+JSON.stringify([1,'a:'+JSON.stringify(['$','$L',null,{state:{queries:[{queryKey:['WebEvents','browse',{status:phase},'pages'],state:{data:{pages:[{data:{events}}]}}}]}}])+'\n'])+')</script></body></html>';
 const parsed284=eventsParser284.parseKickEventPage284(html284('upcoming',[event284,{...event284,slug:'japan-unknown',description:'特別企画'},{...event284,slug:'foreign',description:'韓国にいる友達に会いに行く'},{...event284,slug:'draft',is_draft:true}]),'upcoming');
 assert.equal(parsed284.length,3);assert.equal(parsed284[0].japanDomestic,true);assert.equal(parsed284[1].japanLocation,'unknown');assert.equal(parsed284[1].japaneseLanguage,true);assert.equal(parsed284[2].japanLocation,'foreign');assert.equal(eventsParser284.parseKickEventPage284(html284('live',[]),'live').length,0);
 assert.equal(eventsParser284.parseKickEventPage284(html284('live',[event284]),'live'),null);
 const safe284=eventsParser284.safeKickEvents143({upcoming:{status:'ok',checkedAt:Date.now(),rows:parsed284}},Date.now());
 assert.equal(safe284.upcoming.rows[0].thumbnailUrl,event284.assets.promo_banner);
 assert.equal(safe284.upcoming.rows[0].category,'Pachinko');assert.equal(safe284.upcoming.rows[0].description,'東京都で開催');assert.equal(safe284.upcoming.rows[0].hostName,'公式主催者');assert.equal(safe284.upcoming.rows[0].endAt,Date.parse(event284.end_time));assert.equal(safe284.upcoming.rows[0].officialViewCount,undefined);
 const live293=eventsParser284.parseKickEventPage284(html284('live',[{...event284,phase:'live',view_count:0,num_livestreams:3}]),'live');
 const safe293=eventsParser284.safeKickEvents143({live:{status:'ok',checkedAt:Date.now(),rows:live293}},Date.now());assert.equal(safe293.live.rows[0].officialViewCount,0);assert.equal(safe293.live.rows[0].officialLivestreamCount,3);
 const unsafe293=eventsParser284.safeKickEvents143({live:{status:'ok',checkedAt:Date.now(),rows:[{...live293[0],officialViewCount:-1,officialLivestreamCount:'3'}]}},Date.now());assert.equal(unsafe293.live.rows[0].officialViewCount,undefined);assert.equal(unsafe293.live.rows[0].officialLivestreamCount,undefined);
assert.equal(safe284.upcoming.rows[1].japaneseLanguage,true);
 const eventApi367={...event284,phase:'live',num_livestreams:1,streams:[{channel:{slug:'host'},livestream:{id:'fixture-live',view_count:100}},{channel:{slug:'bad'},livestream:null}]};let apiCalls367=0;
 const eventApiResult367=await eventsParser284.kickEventsApi367('live',async(url,options)=>{apiCalls367++;assert.match(url,/^https:\/\/web\.kick\.com\/api\/v1\/events\/browse\?/);assert.equal(new URL(url).searchParams.get('status'),'live');assert.equal(options.headers['x-app-platform'],'web');return JSON.stringify({data:{available_languages:['ja'],events:[eventApi367]}});});
 assert.equal(eventApiResult367.sourceMode367,'official-browse-api');assert.equal(apiCalls367,1);assert.deepEqual([...eventApiResult367.rows[0].liveChannels],['host']);assert.equal(eventsParser284.safeKickEvents143({live:eventApiResult367}).live.sourceMode367,'official-browse-api');
 assert.equal(eventsParser284.kickEventApiPage367({data:{}}),null);
 const empty367=await eventsParser284.kickEventsApi367('upcoming',async()=>JSON.stringify({data:{events:[]}}));assert.equal(empty367.rows.length,0);

 const now275=Date.now(),adReceipt={id:'lv123456',key:'ad-fixture',at:now275-1000,points:500,delta:100,name:'広告配信者',userId:'123',source:'公式一覧'};
 const relayed275=newsRelay275({status:'ok',checkedAt:now275,rows:[],events:[],adNews:{status:'ok',events:[adReceipt,{...adReceipt,key:'unknown',source:'not-verified'}],history:[adReceipt]}},now275);
 assert.equal(relayed275.adNews.events[0].source,'公式一覧');assert.equal(relayed275.adNews.events[1].source,null);assert.equal(relayed275.adNews.history[0].source,'公式一覧');
 const compare275=vm.runInNewContext(worker.slice(worker.indexOf('function activeEventChanges275('),worker.indexOf('async function activeEventRanks266('))+';activeEventChanges275');
 const prev275={key:'202612-nicoadevent-fixture',title:'広告イベント',metric:'advertising',status:'ok',period:'active',fetchedAt:now275-60000,rows:[{userId:'123',name:'広告配信者',rank:2,points:400},{userId:'456',name:'変化なし',rank:1,points:600}]};
 const cur275={...prev275,fetchedAt:now275,rows:[{userId:'123',name:'広告配信者',rank:1,points:700},{userId:'456',name:'変化なし',rank:2,points:600},{userId:'789',name:'初取得',rank:3,points:100}]};
 const changes275=compare275(prev275,cur275,now275);assert.equal(changes275.length,2);assert.equal(changes275[0].previousRank,2);assert.equal(changes275[0].deltaPoints,300);assert.equal(changes275[1].deltaPoints,0);assert.equal(compare275(null,cur275,now275).length,0);assert.equal(compare275({...prev275,key:'other'},cur275,now275).length,0);
 const retained275=compare275({...cur275,changes:changes275},{...cur275,fetchedAt:now275+60000},now275+60000);assert.equal(retained275.length,2);

 const clockCode=html.slice(html.indexOf('function durationText272('),html.indexOf('function detailMetricData('));
 const clock272=vm.runInNewContext(clockCode+';durationClock272',{Date,Number,Math,String});
 const testNow=Date.now(),started=testNow-3605000,observed=testNow-5000,stream={startedAt:started};
 const tick=clock272(stream,observed,false,testNow,180000);
 assert.equal(tick.value,'01:00:00');assert.equal(tick.clockStart,started);assert.equal(tick.clockUntil,observed+180000);
 assert.equal(clock272({...stream,held:true},observed,false,testNow).clockStart,undefined);
 assert.equal(clock272(stream,observed,true,testNow).clockStart,undefined);
 assert.equal(clock272(stream,testNow-180001,false,testNow,180000).clockStart,undefined);
 assert.equal(clock272({duration:'01:05:20'},observed,false,testNow).value,'01:05:20');
 assert.equal(clock272({duration:'01:05:20'},observed,false,testNow).clockStart,undefined);
 assert.equal(clock272({startedAt:testNow+5000},observed,false,testNow).value,null);

 const start=worker.indexOf('function safeOfficialEventCards257('),end=worker.indexOf('async function publicEventCards257(',start);
 const imageStart=worker.indexOf('function eventImage257('),imageEnd=worker.indexOf('function eventCards257(',imageStart);
 const parse=vm.runInNewContext(worker.slice(imageStart,imageEnd)+worker.slice(start,end)+';safeOfficialEventCards257',{URL,clean:(v,n)=>v.slice(0,n)});
 // Production used to reject all 120-frame pages and discard olderBefore.
 const now267=Date.now(),start267=now267-24*3600000;
 const history267=Array.from({length:247},(_,i)=>({id:(i+1).toString(16).padStart(32,'0'),at:start267+1000+i*60000,elapsed:1+i*60}));
 const historyPath='/api/thumb-history?platform=niconico&id=lv123456';
 const calls267=[];
 const proxy267=vm.runInNewContext(worker.slice(worker.indexOf('async function cfThumbHistory175('))+';cfThumbHistory175',{URL,Request,Response,Date,HOME_RANKING_ORIGIN:'https://home.example',json:(x,status)=>new Response(JSON.stringify(x),{status}),fetchBounded:async url=>{calls267.push(url);const before=Number(new URL(url).searchParams.get('before'))||Infinity;const eligible=history267.filter(f=>f.at<before),frames=eligible.slice(-120);return JSON.stringify({schema:1,startedAt:start267,frames,total:history267.length,olderBefore:eligible.length>120?frames[0].at:null,unlimited:true,storageError:null});}});
 let cursor267=null;const all267=[];
 for(let i=0;i<3;i++){const res=await proxy267(new Request('https://fixture.local'+historyPath+(cursor267?'&before='+cursor267:'')));assert.equal(res.status,200);const d=await res.json();assert.equal(d.total,247);assert.equal(d.unlimited,true);assert.equal(d.frames.length,i===2?7:120);all267.push(...d.frames.map(f=>f.id));cursor267=d.olderBefore;}
 assert.equal(cursor267,null);assert.equal(new Set(all267).size,247);assert.ok(calls267[1].includes('&before='));
 assert.equal((await proxy267(new Request('https://fixture.local'+historyPath+'&before=bad'))).status,400);
 const image267=Uint8Array.from([255,216,255,224,0,16,74,70,73,70,0,1,255,217]);
 const imgStart=worker.indexOf('function homeImageType('),imgEnd=worker.indexOf('const AUTO_GIFT_KINDS',imgStart);
 const imageProxy267=vm.runInNewContext(worker.slice(imgStart,imgEnd)+worker.slice(worker.indexOf('async function cfThumbHistory175('))+';cfThumbHistory175',{URL,Request,Response,Uint8Array,AbortSignal,HOME_RANKING_ORIGIN:'https://home.example',fetch:async(url,options)=>{assert.equal(options.redirect,'manual');assert.equal(options.method,'GET');assert.ok(url.startsWith('https://home.example/api/thumb-history-image?'));return new Response(image267,{headers:{'Content-Type':'image/jpeg'}});}});
 const img=await imageProxy267(new Request('https://fixture.local'+historyPath.replace('history?','history-image?')+'&frame='+history267[0].id));
 assert.equal(img.status,200);assert.equal(img.headers.get('Content-Type'),'image/jpeg');assert.equal((await img.arrayBuffer()).byteLength,image267.length);

 const current=Date.now(),banner='https://nicolive-img.cdn.nimg.jp/s/nicolive/program-pictures/prod-signpost_banner_wide_picture-883/event-banner-wide_1796692163667.png/r1280x720l.png?key=abc';
 const card=(id,state,url,image)=>({id,displayName:'公式イベント '+id,currentStatus:state,links:{url},schedule:{endTime:new Date(current+60000).toISOString()},images:[{imageType:'WIDE',url:image}]});
 const raw={meta:{status:200},data:{eventBanners:[card(1,'ACTIVE','https://blog.nicovideo.jp/niconews/17825',banner),card(2,'ENDED','https://blog.nicovideo.jp/niconews/16422',banner),card(3,'ACTIVE','https://bad.example/x',banner),card(4,'ACTIVE','https://blog.nicovideo.jp/niconews/18369','https://bad.example/x.png')]}};
 const begin=worker.indexOf('function nicoPublicSns265('),finish=worker.indexOf('function homeThumbnailTarget(',begin);
 const {proof,profileParse,identity}=vm.runInNewContext(worker.slice(begin,finish)+';({proof:nicoPublicProof265,profileParse:parseNicoPublic265,identity:nicoPublicIdentity265})',{URL,Date});
 const profilePage=(user,id='36867326')=>'<div id="js-initial-userpage-data" data-initial-data="'+JSON.stringify({state:{userDetails:{userDetails:{type:'user',user:{id,...user}}}}}).replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"></div>';
 const user={isPremium:true,followerCount:1234,sns:[{type:'twitter',url:'https://twitter.com/fixture_user'},{type:'youtube',url:'https://youtube.com/@fixture_user'},{type:'instagram',url:'https://instagram.com/fixture_user'}],userChannel:{id:'ch123',url:'https://ch.nicovideo.jp/ch123'}};
 const verified=profileParse(profilePage(user),'36867326',current);
 assert.equal(verified.premium,true);assert.equal(verified.socials.twitter,'https://x.com/fixture_user');assert.equal(verified.socials.youtube,'https://www.youtube.com/@fixture_user');assert.equal(verified.socials.instagram,'https://www.instagram.com/fixture_user');assert.equal(verified.channel.url,'https://ch.nicovideo.jp/ch123');
 assert.equal(profileParse(profilePage(user),'999999',current),null);
 const missing=profileParse(profilePage({isPremium:false,sns:[{type:'twitter',url:'https://evil.example/user'},{type:'youtube',url:'https://youtube.com/watch?v=bad'}],userChannel:null}),'36867326',current);
 assert.equal(missing.premium,false);assert.equal(Object.keys(missing.socials).length,0);assert.equal(missing.channel,null);
 assert.equal(proof({id:'36867326',checkedAt:current-86400000,premium:true},'36867326',current),null);
 assert.equal(identity({userId:'36867326',channelId:'123'}),'');
 assert.equal(identity({userId:'36867326',profileUrl:'https://www.nicovideo.jp/user/2000'}),'');
 const activeStart=worker.indexOf('const officialActiveSeeds266='),activeEnd=worker.indexOf('// An individual campaign',activeStart);
 const active=vm.runInNewContext(worker.slice(activeStart,activeEnd)+';({key:activeRankKey266,page:activeRankPage266,bottle:bottleFallback580})',{URL,Date,clean:(v,n)=>v.slice(0,n)});
 const currentCard={source:'ニコニコ公式イベント一覧',period:'active',url:'https://blog.nicovideo.jp/niconews/16422'};
 assert.equal(active.key(currentCard),'202612-giftevent-ccvtuber');assert.equal(active.key({...currentCard,period:'ended'}),null);
 const bottleStart=Date.parse("2026-12-28T12:00:00+09:00"),bottleEnd=Date.parse("2027-01-12T00:00:00+09:00");
 assert.equal(active.bottle(bottleStart-1),null);assert.equal(active.bottle(bottleEnd),null);assert.equal(active.bottle(bottleStart).period,'active');assert.equal(active.bottle(bottleEnd-1).end,bottleEnd);assert.equal(active.key(active.bottle(bottleStart)),'202612-giftevent-bottle');assert.equal(active.key({...active.bottle(bottleStart),period:'ended'}),null);
 const newCard={...currentCard,url:'https://blog.nicovideo.jp/niconews/999999'};
 assert.equal(active.key(newCard,'<script src="https://audition.nicovideo.jp/web-components/entries/ranking.js?key=202612-giftevent-future&amp;max_item_size=24"></script>'),'202612-giftevent-future');
 const rank=active.page({meta:{status:200},data:{total_count:2,entry_items:[{item_type:'user',status:'enable',item_id:'123456',rank:1,total_score:25000,name:'実測',thumbnail_url:'https://img.nicoprofile.nimg.jp/usericon/12/123456.jpg?12345'},{item_type:'user',status:'enable',item_id:'123457',rank:2,total_score:0,name:'ゼロ'}]}});
 assert.equal(rank.rows.length,2);assert.equal(rank.rows[0].points,25000);assert.equal(rank.rows[1].points,0);
 const campaignStart=worker.indexOf('function campaignPeriod259('),campaignEnd=worker.indexOf('async function campaignDetails259(',campaignStart);
 const campaign=vm.runInNewContext(worker.slice(campaignStart,campaignEnd)+';campaignPeriod259',{URL,Date,clean:(v,n)=>v.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,n),eventImage257:()=>null});
 const resultArticle='<title>【12/7(月)〜12/20(日)ギフトイベント】ネオ登竜門 結果発表｜ニコニコインフォ</title>';
 assert.equal(campaign(resultArticle,'https://blog.nicovideo.jp/niconews/16537').period,'ended');
 assert.equal(campaign('<title>【ギフトイベント】結果発表予定｜ニコニコインフォ</title>','https://blog.nicovideo.jp/niconews/16537').period,undefined);
 const period=campaign('<p>ニコニコでは2026年12月7日（月）12:00～12月20日（日）23:59の期間に「イベント」を実施します。</p>','https://blog.nicovideo.jp/niconews/16537');
 assert.equal(period.start,Date.parse('2026-12-07T12:00:00+09:00'));assert.equal(period.end,Date.parse('2026-12-21T00:00:00+09:00'));
 const cross=campaign('<p>開催期間：2026年12月21日（月）12:00～1月4日（月）23:59</p>','https://blog.nicovideo.jp/niconews/17735');assert.equal(cross.end,Date.parse('2027-01-05T00:00:00+09:00'));
 const rows=parse(raw,current);assert.equal(rows.length,2);assert.equal(rows[0].bannerUrl,banner);assert.equal(rows[0].source,'ニコニコ公式イベント一覧');assert.equal(rows[1].bannerUrl,null);
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>{errors.push(err.message);console.log('Stack',String(err.stack).slice(0,600));});
  const now=Date.now(),stamp=new Date(now).toISOString(),startedAt=new Date(now-600000).toISOString();
  const row={home:true,userId:'36867326',id:'lv123456',overallScore:980,name:'配信者A',title:'テスト番組',visitors:950,comments:641,advertising:300,gift:300,startedAt,followers:998,followersAt:now,nicoProfile157:{id:'36867326',legend159:true,achievement:'累計来場者 20,000,000 達成'}};
  const frame={home:true,fetchedAt:stamp,stale:false,status:'ok',entries:[row,...Array.from({length:19},(_,i)=>({...row,id:'lv'+(200000+i),name:'配信者B'+i,userId:String(2000+i),overallScore:900-i,comments:500-i,visitors:600-i,nicoProfile157:null}))]};
  row.publicProfile={...verified,profileCheckedAt:now,checkedAt:now};frame.entries[1].publicProfile=undefined;frame.entries[1].nicoProfile157={id:'2000',legend159:false,achievement:'ニコニコ生放送 累計来場者数 90,000 達成'};frame.entries[2].publicProfile={...missing,id:'2001',profileCheckedAt:now,checkedAt:now};frame.entries[2].channelId='123';frame.entries[2].providerKind='channel';
  for(const [i,r] of frame.entries.slice(3,11).entries())r.publicProfile={...verified,id:r.userId,followers:12345-i*123,profileCheckedAt:now,checkedAt:now,premium:false};
  const kick={...frame,entries:[{id:'kicktest',kickOfficialId:123,title:'生配信テスト',name:'Kick配信者',overallScore:880,viewers:99,kickVerified:true,profilePicture:photo285,home:true,startedAt,followers:999,followersAt:now,chatSubscriptionVerified:true,webhookChatReceived:12,webhookChatWindowSeconds:30,webhookChatSampledAt:stamp,webhookActiveReceived:34,webhookActiveWindowSeconds:600}]};
  kick.entries.push({...kick.entries[0],name:'Kick配信者2',id:'kicksecond',kickOfficialId:456,profilePicture:'https://files.kick.com/images/user/456/profile_image/conversion/other-medium.webp',viewers:55,kickVerified:false,webhookChatWindowSeconds:null,webhookActiveWindowSeconds:null});
  const key='202612-giftevent-test',event={key,period:'active',metric:'gift',title:'確認イベント',url:'https://audition.nicovideo.jp/embedded/ranking?key='+key,rows:frame.entries.map((r,i)=>({name:r.name,userId:r.userId,rank:i+1,points:100-i})),status:'ok',fetchedAt:stamp};
  const large=Array.from({length:1180},(_,i)=>({rank:21+i,points:0,userId:String(80000+i),name:'参加者 '+(21+i)}));
  const events=Array.from({length:6},(_,i)=>({...event,key:key+i,url:event.url+i,title:event.title+i,rows:event.rows.concat(large)}));
  const data={'/api/home-ranking-data':{status:'ok',frames:{nico:frame,kick}},'/api/nico-gift-events':{status:'ok',events},'/api/nico-gift-news':{status:'ok',checkedAt:now,revenueRankings:[],adRankings:[],events:[],rows:[],eventNews:{standings:[],changes:[]}}};
  data['/api/kick-followers']={status:'ok',profiles:[{slug:'kicktest',count:4321,checkedAt:now,source:'Kick公式チャンネルページ'},{slug:'kicksecond',count:0,checkedAt:now,source:'Kick公式チャンネルページ'},{slug:'unrelated',count:42,checkedAt:now,source:'Kick公式チャンネルページ'}]};
  const raidAt=now-2*3600000,raidStart=raidAt-100000,raidKey='kick-raid-archive-288:'+raidAt+':archive-receiver:'+raidStart;
  const raidSaved={key:raidKey,id:'archive-receiver',name:'保存済み受信先',start:raidStart,at:raidAt,beforeAt:raidAt-20000,before:50,after:180,delta:130,kind:'viewer-surge',confirmed:false,sourceStatus:'correlated',senderCandidate:{id:'archive-sender',name:'保存済み送信元候補',start:raidStart,beforeAt:raidAt-20000,at:raidAt,before:200,after:70,drop:130}};
  raidSaved.reference={kind:'provided-public-reference',source:'提供資料',sender:'archive-sender',senderName:'保存済み送信元候補',reportedAt:'01:59 JST',reportedCount:140,confirmed:false,url:'https://shobon-ranking.com/jp/graph?tab=raidchain'};
  const growthAt=now-3*86400000,growthKey='kick-growth-archive-289:'+String(Math.floor(growthAt/15000)*15000);
  const growthRow={kind:'viewer-growth',confirmed:false,id:'growth-old',name:'3日前の増加記録',start:growthAt-60000,beforeAt:growthAt-15000,at:growthAt,before:10,after:15,delta:5};
  data['/api/kick-raid-archive']={status:'ok',retention:'no-expiry',rows:[raidSaved],nextCursor:raidKey,commands319:{status:'ok',retention:'no-expiry',rows:[{id:'7'.repeat(64),at:raidAt-5000,from:'archive-sender',to:'archive-receiver',kind:'raid',targetVerified:true,confirmed:false}],nextCursor:null},growth:{status:'ok',retention:'no-expiry',rows:[growthRow],nextCursor:growthKey}};

  data['/api/kick-viewer-rank-archive']={status:'ok',retention:'no-expiry',rows:[{recordedAt:now,kind:'rank',rows:[{id:'kicktest',creator:'skicktest',name:'Kick配信者',start:Date.parse(startedAt),at:now,raw:99,real:95,power:87,rawRank:1,realRank:2,powerRank:3}]}],nextCursor:null};
  data['/api/kick-viewer-observations']={status:'ok',observedAt:now,tracks:[{id:'kicksecond',start:Date.parse(startedAt),points:[[now-120000,40],[now-60000,45],[now-1000,55]]}],events:[{id:'earlier-stream',name:'共有観測テスト',start:now-500000,at:now-10000,before:20,after:45,delta:25}]};
  data['/api/kick-team-rosters']={status:'ok',sources:[{kind:'kickers',source:TEAM_SOURCES.kickers.url,checkedAt:now,teams:{'キッカーズ':['kicktest'],'キッカーズ2':['kicksecond'],'キッカーズ3':['unrelated'],'キッカーズマネ':['unrelated2']}},{kind:'rhap',source:TEAM_SOURCES.rhap.url,checkedAt:now,teams:{'ラプッカーズ':['kicktest']}},{kind:'asukkers',source:'https://evil.invalid',checkedAt:now,teams:{'アスッカーズ':['kicktest']}}]};
  data['/api/kick-events']={live:{status:'ok',checkedAt:now,rows:[]},upcoming:{status:'ok',checkedAt:now,rows:[{id:'japan-event',title:'日本語公式イベント284',phase:'upcoming',url:'https://kick.com/events/japan-event',japaneseLanguage:true,japanLocation:'unknown',japanDomestic:false,thumbnailUrl:'https://content.kick.com/public/events/promo/banners/fixture.png',startAt:now+86400000,endAt:now+2*86400000,host:'host',hostName:'公式主催者293',category:'Pachinko',description:'公式イベント説明293'},{id:'foreign-event',title:'海外開催イベント284',phase:'upcoming',url:'https://kick.com/events/foreign-event',japaneseLanguage:true,japanLocation:'foreign',japanDomestic:false}]}};

  const ledgerRows=Array.from({length:8},(_,i)=>({owner:'user:'+String(2000+i),rank:i+1,name:i===1?'長い配信者名を含む累計ランキングのテスト配信者'+i:'累計配信者'+i,points:900000-i*8000,since:now-86400000}));
  data['/api/nico-gift-news'].revenueRankings=ledgerRows;
  data['/api/nico-gift-news'].adRankings=ledgerRows.map(r=>({...r,points:r.points/2}));
  const plan=id=>({at:now,home:true,edited:now,model:'Granite 4.0 H Micro',picks:[{id,start:Date.parse(startedAt),axis:'V'}]});
  data['/api/live-ai-desk']={status:'ok',plans:{nico:plan(row.id),kick:plan('kicktest')},changes:{}};
  const reviewedTail=frame.entries.at(-1);
  data['/api/live-ai-reviewed']={schema:1,status:'ok',publication:'human-reviewed',generatedAt:now,expiresAt:now+90000,rows:[{platform:'nico',id:reviewedTail.id,key:'nico|'+reviewedTail.id+'|'+Date.parse(startedAt),startedAt:Date.parse(startedAt),observedAt:now,generatedAt:now,approvedAt:now,expiresAt:now+300000,model:'verified-fixture',scope:'metadata-only',title:reviewedTail.title,summary:'確認済みの個別分析',reason:'コメント観測',scores:{content:null,comments:12,interaction:null,viewers:null,change:null,support:null},coverage:['comments'],points:12,maxPoints:20}]};

  events[1].metric='advertising';events[1].category='ad-campaign';
  data['/api/nico-gift-news'].adNews={status:'ok',events:[{id:'lv123456',key:'ad-real',at:now-1000,delta:100,points:500,source:'公式一覧',name:'配信者A',userId:'36867326'}]};

  events[2].period='upcoming';events[3].period='ended';events[4].period='unknown';
  const photo='https://secure-dcdn.cdn.nimg.jp/event/now.webp';
  data['/api/nico-event-cards']={status:'ok',checkedAt:now,cards:events.filter(e=>['active','upcoming'].includes(e.period)).map((e,i)=>({source:'ニコニコ公式イベント一覧',period:e.period,url:e.url,title:e.title,bannerUrl:i?'https://secure-dcdn.cdn.nimg.jp/event/'+i+'.webp':photo}))};
  const savedFrames=Array.from({length:127},(_,i)=>({id:(i+1).toString(16).padStart(32,'0'),at:Date.parse(startedAt)+1000+i*4000,elapsed:1+i*4}));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),path=u.pathname;
   if(path==='/assets/christmas-music-334.mp3')return route.abort();
   if(path==='/api/thumb-history'){const q=new URL(route.request().url()).searchParams,before=Number(q.get('before'))||Infinity,after=Number(q.get('after'))||0,asc=q.get('order')==='asc'||after>0,eligible=savedFrames.filter(f=>f.at<before&&f.at>after),frames=asc?eligible.slice(0,120):eligible.slice(-120);return route.fulfill({json:{schema:1,startedAt:Date.parse(startedAt),frames,total:savedFrames.length,firstAt:savedFrames[0].at,lastAt:savedFrames.at(-1).at,olderBefore:frames[0]?.at>savedFrames[0].at?frames[0].at:null,newerAfter:frames.at(-1)?.at<savedFrames.at(-1).at?frames.at(-1).at:null,unlimited:true}});}
   if(path==='/api/kick-growth-archive'){const at=growthAt-86400000;return route.fulfill({json:{status:'ok',retention:'no-expiry',rows:[{...growthRow,id:'growth-older',name:'4日前の増加記録',start:at-60000,beforeAt:at-15000,at}],nextCursor:null}});}
   if(path==='/api/kick-raid-archive'&&new URL(route.request().url()).searchParams.has('before')){const at=raidAt-86400000;return route.fulfill({json:{status:'ok',retention:'no-expiry',rows:[{key:'kick-raid-archive-288:'+at+':older-receiver:'+(at-100000),id:'older-receiver',name:'さらに古い保存記録',start:at-100000,at,before:30,after:70,delta:40,kind:'viewer-surge',confirmed:false,sourceStatus:'unknown'}],nextCursor:null}});}
   if(/^\/rankings\/next(?:\/(?:niconico|nico|kick)\/?)?$/.test(path))return route.fulfill({contentType:'text/html',body:html});
   if(path==='/api/nico-public-profiles'){const ids=new URL(route.request().url()).searchParams.get('ids').split(',');return route.fulfill({json:{status:'ok',profiles:ids.includes('2000')?[{...verified,id:'2000',url:'https://www.nicovideo.jp/user/2000',profileCheckedAt:Date.now(),checkedAt:Date.now()}]:[]}});}
   if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="68"><rect width="120" height="68" fill="teal"/></svg>'});
   return route.fulfill({json:data[path]||{status:'unavailable',rows:[]}});
  });
  try{
   await page.addInitScript(()=>{if(self!==top)return;const now=Date.now();localStorage.setItem('kanachin-observed-programs-v1',JSON.stringify([{p:'nico',id:'lv987654',channel:'5000',name:'過去配信者',title:'観測した番組',start:now-240000,seen:now-120000}]));});
   await page.addInitScript(()=>{
    if(self!==top)return;const now=Date.now(),rows=[];
    for(const [m,group,title,old] of [['revenue','revenue','保存累計ギフト',false],['adTotal','adTotal','保存累計ニコニ広告',false],['events','period-gift','公式ギフトの観測',true],['events','period-ad','公式広告の観測',true]]){
     const at=now-(old?90:10)*60000,first=now-(old?120:30)*60000;
     for(let i=0;i<8;i++)rows.push({p:'nico',m,group,title,id:'user:'+String(7000+i),name:'期間別配信者'+i,at,epoch:now-86400000,unit:'pt',points:[[first,1000],[at,2000-i*30]]});
    }
    localStorage.setItem('kanachin-support-period-v1',JSON.stringify({schema:1,rows}));localStorage.setItem('kanachin-support-period-choice-v1','24');
   });
   await page.goto('https://fixture.local/rankings/next');
   await page.locator('#rows .account-identity a').first().waitFor();
   assert.match(await page.locator('#rows .account-identity a').first().getAttribute('href'),/rankings\/creator\?platform=nico&id=u/);
   assert.equal(await page.locator('#rows>li').count(),width===1480?20:10);
   assert.ok(await page.locator('#rows .nico-legend-achievement').count());
   assert.equal(await page.locator('iframe').count(),0,'official live player deferred and BGM audio-only');
   assert.equal(await page.locator('.official-player-controls').count(),0);
   const profileA=page.locator('#rows>li').filter({hasText:'配信者A'}).first();
   const tickLocator=p=>p.locator('#rows [data-metric-label="配信時間"][data-clock-start272]:visible').first();
   const verifyClock=async()=>{const line=tickLocator(page);await line.waitFor();const first=await line.locator('[data-clock-value272]').innerText();await page.waitForFunction(({first})=>{const n=[...document.querySelectorAll('#rows [data-metric-label="配信時間"][data-clock-start272] [data-clock-value272]')].find(el=>el.getClientRects().length);if(!n)return false;const seconds=v=>v.split(':').map(Number).reduce((a,b)=>a*60+b,0);return seconds(n.textContent)>=seconds(first)+1;},{first},{timeout:4000});};
   await verifyClock();

   await profileA.locator('.nico-premium-badge').waitFor();
   assert.equal(await profileA.locator('.card-program-title').innerText(),'テスト番組');
   assert.equal(await profileA.locator('.card-program-title + div .account-identity a').innerText(),'配信者A');
   const achievement=profileA.locator('.nico-legend-achievement');assert.ok(await achievement.evaluate(n=>n.getBoundingClientRect().width>=n.parentElement.getBoundingClientRect().width-2));
   await profileA.locator('.event-kind-gift').first().waitFor();await profileA.locator('.event-kind-ad').first().waitFor();
   const historyButton=profileA.locator('.thumb-button');if(width===1480)await historyButton.click();else await historyButton.dispatchEvent('pointerdown',{pointerType:'touch'}).then(()=>historyButton.click());
   await page.locator('#thumbDialog[open]').waitFor();
   await page.getByText('120 / 127枚表示', {exact:false}).waitFor();
   assert.ok((await page.locator('#thumbLarge').getAttribute('src')).includes(savedFrames.at(-1).id));
   await page.getByRole('button',{name:'最初の保存画像へ'}).click();await page.waitForFunction(x=>document.getElementById('thumbLarge').getAttribute('src')?.includes(x),savedFrames[0].id);
   await page.getByRole('button',{name:'次の画像一覧'}).click();
   await page.getByText('7 / 127枚表示',{exact:false}).waitFor();
   assert.equal(await page.locator('#thumbGrid>button[aria-pressed]').count(),7);
   assert.ok((await page.locator('#thumbLarge').getAttribute('src')).includes(savedFrames[120].id));
   await page.getByRole('button',{name:'最後の保存画像へ'}).click();
   await page.waitForFunction(x=>document.getElementById('thumbLarge').getAttribute('src')?.includes(x),savedFrames.at(-1).id);
   await page.getByRole('button',{name:'最初の保存画像へ'}).click();
   await page.waitForFunction(x=>document.getElementById('thumbLarge').getAttribute('src')?.includes(x),savedFrames[0].id);
   await page.locator('#thumbGrid>button[aria-pressed]').first().click();
   assert.ok(await page.locator('#thumbLarge').getAttribute('src'));
   await page.locator('#thumbClose').click();

   assert.equal(await profileA.locator('[data-social-kind="twitter"]').getAttribute('href'),'https://x.com/fixture_user');
   assert.equal(await profileA.locator('[data-social-kind="youtube"]').getAttribute('href'),'https://www.youtube.com/@fixture_user');
   assert.equal(await profileA.locator('[data-social-kind="instagram"]').getAttribute('href'),'https://www.instagram.com/fixture_user');
   assert.equal(await profileA.locator('[data-social-kind="channel"]').getAttribute('href'),'https://ch.nicovideo.jp/ch123');
   await page.locator('#rows>li').filter({hasText:'配信者B0'}).locator('.nico-premium-badge').waitFor();
   const normal=page.locator('#rows>li').filter({hasText:'配信者B0'}).first(),ordinaryAchievement=normal.locator('.nico-achievement-box269');
   await ordinaryAchievement.waitFor();
   assert.equal(await ordinaryAchievement.locator('.nico-achievement-text269').innerText(),'ニコニコ生放送 累計来場者数 90,000 達成');
   assert.equal(await ordinaryAchievement.locator('[data-symbol="trophy"]').count(),1);
   assert.equal(await normal.locator('.nico-legend-avatar').count(),0,'ordinary achievement must not imply legendary account');
   const gold=await ordinaryAchievement.evaluate(n=>[getComputedStyle(n).backgroundColor,n.getBoundingClientRect().width,n.parentElement.getBoundingClientRect().width]);
   assert.equal(gold[0],'rgb(252, 245, 219)');assert.ok(gold[1]>=gold[2]-2);
   await page.locator('button[data-card-layout="horizontal-compact"]').click();assert.ok(await ordinaryAchievement.isVisible());
   await page.locator('button[data-card-layout="horizontal-full"]').click();

   assert.equal(await page.locator('#rows>li').filter({hasText:'配信者B1'}).first().locator('.nico-premium-badge').count(),0);

   assert.equal(await page.locator('#rows .public-event-badge342').count(),0);await page.locator('#rows .account-avatar').first().waitFor({state:'attached'});
   assert.equal(await page.locator('#cardLayoutControls button[data-card-layout]').count(),4);
   const geometry=async()=>page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,...['.nav','main','.side'].map(c=>Math.round(document.querySelector(c).getBoundingClientRect().x))]);
   const bounds=await geometry();console.log('v23 bounds',bounds);
   if(width===1480)assert.ok(bounds[2]<bounds[3]&&bounds[3]<bounds[4]);
   assert.ok(bounds[0]<=bounds[1]+1,'Nico overflow');
   const start=page.locator('#nicoStartLeft .ns-row');
   assert.equal(await start.count(),20);
   assert.ok(await page.locator('#nicoStartLeft').evaluate(n=>n.parentElement.firstElementChild===n&&n.nextElementSibling?.querySelector('h2')?.textContent==='ランキング'));
   assert.ok(await page.locator('#nicoStartLeft .ns-feed').evaluate(n=>n.scrollHeight>n.clientHeight&&['auto','scroll'].includes(getComputedStyle(n).overflowY)));
   assert.match(await page.locator('#nicoStartLeft .ns-status').innerText(),width===1480?/10秒ごと/:/15秒ごと/);
   assert.equal(await start.first().getAttribute('href'),'https://live.nicovideo.jp/watch/lv123456');
   assert.equal(await start.first().getAttribute('target'),'_blank');
   assert.equal(await start.first().locator('.ns-name').innerText(),'配信者A');
   assert.equal(await start.first().locator('.ns-title').innerText(),'テスト番組');
   assert.match(await start.first().getAttribute('aria-label'),/配信者A｜テスト番組/);
   assert.match(await start.first().locator('time').innerText(),/開始/);
   assert.ok(await start.first().locator('.ns-avatar img').count());
   const ledgerBoards=page.locator('#ledgerPanel [data-ledger-three281]');
   await page.waitForFunction(()=>document.querySelectorAll('#ledgerPanel [data-ledger-three281] > li').length===32);
   assert.equal(await ledgerBoards.count(),4);
   for(const board of await ledgerBoards.all()){
    await board.evaluate(n=>{n.scrollTop=0;});
    const dims=await board.evaluate(n=>{const row=n.children,top=row[0].offsetTop;return {height:n.clientHeight,three:row[2].offsetTop-top+row[2].offsetHeight,four:row[3].offsetTop-top,all:n.scrollHeight,overflow:getComputedStyle(n).overflowY};});
    assert.ok(Math.abs(dims.height-dims.three)<=2,JSON.stringify(dims));
    assert.ok(Math.abs(dims.height-dims.four)<=2,JSON.stringify(dims));
    assert.ok(dims.all>dims.height);assert.equal(dims.overflow,'auto');
   }
   for(let i=0;i<4;i++){
    await ledgerBoards.nth(i).evaluate(n=>{n.scrollTop=100;});
    assert.ok(await ledgerBoards.nth(i).evaluate(n=>n.scrollTop>0));
    for(let j=i+1;j<4;j++)assert.equal(await ledgerBoards.nth(j).evaluate(n=>n.scrollTop),0);
   }
   const ledgerScroll=await ledgerBoards.evaluateAll(ns=>ns.map(n=>n.scrollTop));
   await page.locator('button[data-metric="momentum"]').click();
   await page.locator('button[data-metric="ai"]').click();
   assert.deepEqual(await ledgerBoards.evaluateAll(ns=>ns.map(n=>n.scrollTop)),ledgerScroll);
   await page.evaluate(()=>{const ids=['#ledgerRows [data-board]','#savedLedgerRows [data-saved-ledger]','#extraRows [data-active-support] [data-board]','#followerMovementRows','#giftMovementRows'];window.right354=ids.flatMap(q=>[...document.querySelectorAll(q)]).map(n=>({n,row:n.children[0],avatar:n.children[0]?.querySelector('img')?.naturalWidth>0?n.children[0].querySelector('img'):null}));});
   ledgerRows[0].points+=100;data['/api/nico-gift-news'].checkedAt=Date.now();await page.locator('#refresh').click();await page.waitForTimeout(300);
   const preserved354=await page.evaluate(()=>window.right354.map(x=>({id:x.n.id||x.n.dataset.board||x.n.dataset.savedLedger,n:x.n.isConnected,row:!x.row||x.row.isConnected,avatar:!x.avatar||x.avatar.isConnected})));assert.ok(preserved354.length>=5&&preserved354.every(x=>x.n&&x.row&&x.avatar),JSON.stringify(preserved354));
   ledgerRows[0].points-=100;
   await ledgerBoards.evaluateAll(ns=>ns.forEach(n=>{n.scrollTop=0;}));
   const recentBoards=page.locator('#followerMovementRows[data-ledger-three281],#giftMovementRows[data-ledger-three281],#supportPeriodRows [data-ledger-three281]');
   await page.waitForFunction(()=>document.querySelectorAll('#followerMovementRows[data-ledger-three281],#giftMovementRows[data-ledger-three281],#supportPeriodRows [data-ledger-three281]').length===6&&[...document.querySelectorAll('#followerMovementRows,#giftMovementRows,#supportPeriodRows [data-ledger-three281]')].every(n=>n.children.length>3));
   const checkThree=async(board)=>{let dims=null;for(let i=0;i<60;i++){dims=await board.evaluate(n=>{n.scrollTop=0;const row=n.children;if(!n.isConnected||row.length<4)return null;const top=row[0].offsetTop;return {height:n.clientHeight,three:row[2].offsetTop-top+row[2].offsetHeight,four:row[3].offsetTop-top,all:n.scrollHeight,overflow:getComputedStyle(n).overflowY};}).catch(()=>null);if(dims&&dims.height>0&&Math.abs(dims.height-dims.three)<=2&&Math.abs(dims.height-dims.four)<=2&&dims.all>dims.height&&dims.overflow==='auto')break;await page.waitForTimeout(50);}assert.ok(dims&&dims.height>0,JSON.stringify(dims));assert.ok(Math.abs(dims.height-dims.three)<=2,JSON.stringify(dims));assert.ok(Math.abs(dims.height-dims.four)<=2,JSON.stringify(dims));assert.ok(dims.all>dims.height,JSON.stringify(dims));assert.equal(dims.overflow,'auto');};
   assert.equal(await recentBoards.count(),6);
   for(const board of await recentBoards.all())await checkThree(board);
   // Check independent scrolling atomically so a scheduled paint cannot replace a node between two Playwright calls.
   const movements=await recentBoards.evaluateAll(nodes=>nodes.map(n=>{
    n.scrollTop=100;return nodes.map(x=>x.scrollTop);
   }));
   assert.equal(movements.length,6);
   for(const [i,positions] of movements.entries()){
    assert.ok(positions.slice(0,i+1).every(v=>v>0),JSON.stringify(movements));
    assert.ok(positions.slice(i+1).every(v=>v===0),JSON.stringify(movements));
   }
   await page.locator('button[data-metric="momentum"]').click();
   await page.locator('button[data-metric="ai"]').click();
   await page.waitForFunction(()=>document.querySelectorAll('#supportPeriodRows [data-ledger-three281]').length===4);
   assert.deepEqual(await recentBoards.evaluateAll(ns=>ns.map(n=>n.scrollTop)),movements.at(-1));
   assert.equal(await page.locator('#giftMovementRows>li').count(),ledgerRows.length);
   await page.locator('[data-support-period="1"]').click();
   assert.equal(await page.locator('#supportPeriodRows [data-ledger-three281]').count(),2);
   for(const board of await page.locator('#supportPeriodRows [data-ledger-three281]').all())await checkThree(board);
   await page.locator('[data-support-period="24"]').click();
   assert.equal(await page.locator('#supportPeriodRows [data-ledger-three281]').count(),4);
   for(const board of await page.locator('#supportPeriodRows [data-ledger-three281]').all())await checkThree(board);
   await recentBoards.evaluateAll(ns=>ns.forEach(n=>{n.scrollTop=0;}));


   assert.deepEqual(await page.locator('.side > section:visible').evaluateAll(nodes=>nodes.slice(0,5).map(n=>n.id)),['officialBannerPanel','extraPanel','giftUsageNews338','liveBulletins','ledgerPanel']);
   assert.equal(await page.locator('#nicoAward369').count(),0);
   const locations=await page.evaluate(()=>['officialBannerPanel','extraPanel','liveBulletins','ledgerPanel'].map(id=>document.getElementById(id).getBoundingClientRect().top));
   assert.ok(locations[0]<locations[1]&&locations[1]<locations[2]&&locations[2]<locations[3],'Nico official rankings must be directly below the banner, and live bulletins remain before cumulative ledger');
   assert.equal(await page.locator('#aiOverview380 #extraPanel').count(),0);
   assert.equal(await page.locator('#rankingRightRail384 #extraPanel:visible').count(),1);
   assert.equal(await page.locator('#extraRows [data-active-gift]').count(),2);
   for(const phase of ['entry','upcoming','ended','unknown']){const phaseBoard=page.locator('#extraRows [data-event-phase390="'+phase+'"]');assert.equal(await phaseBoard.count(),1);assert.equal(await phaseBoard.locator(':scope > .history-scroll393').count(),1);assert.equal(await phaseBoard.locator(':scope > .history-scroll393').evaluate(n=>getComputedStyle(n).overflowY),'auto');assert.equal(await phaseBoard.locator('[data-active-support]').count(),0);}
   assert.equal(await page.locator('#currentEvents393 .history-scroll393').count(),0);
   assert.equal(await page.locator('#otherEvents393 .history-scroll393').count(),4);
   const adLive=page.locator('#bulletinLanes [data-bulletin-type="nicoAd"] .bulletin-entry');await adLive.waitFor();assert.match(await adLive.innerText(),/500 pt/);assert.match(await adLive.innerText(),/100 pt/);

   assert.equal(await page.locator('#extraHeading').innerText(),'ニコニコ｜公式イベント・累計支援ランキング');
   assert.equal(await page.locator('#extraRows .extra-section:visible').count(),events.length);
   assert.equal(await page.locator('#extraRows [data-active-ad]:visible').count(),1);
   assert.equal(await page.locator('#extraRows details').count(),0,'all Nico event groups are always open');
   assert.match(await page.locator('#extraRows .active-gift-heading266').innerText(),/開催中の公式ギフトイベント/);assert.match(await page.locator('#extraRows .active-ad-heading270').innerText(),/開催中の公式ニコニ広告イベント（1件）/);
   await page.locator('#officialBannerRows img').waitFor();
   const firstBanner=page.locator('#officialBannerPanel .official-banner-dot').first();if(await firstBanner.isVisible())await firstBanner.click();
   assert.equal(await page.locator('#officialBannerRows img').getAttribute('src'),photo);
   assert.match(await page.locator('#officialBannerRows').innerText(),/開催中/);
   assert.equal(await page.locator('#officialBannerPage').innerText(),'1 / 4'); // three active and one upcoming card
   const verifyAI=async()=>{
    await page.locator('button[data-metric="ai"]').click();
    await page.locator('.auto-reason258').first().waitFor();
    assert.equal(await page.locator('#aiOverview380').evaluate(n=>n.tagName),'SECTION');
    assert.match(await page.locator('#featuredLiveTop').innerText(),/第1位/);
    await page.locator('#deskStatus[data-active="true"]').waitFor({state:'attached'});
    assert.match(await page.locator('#deskStatus').innerText(),/Granite/);
    if(await page.locator('button[data-platform="nico"]').getAttribute('aria-pressed')==='true'){
     await page.locator('#aiReviewedToggle').waitFor();
     assert.equal(await page.locator('#known').innerText(),String(frame.entries.length));
     assert.ok(await page.locator('#rows').isVisible());
     await page.locator('#aiReviewedToggle').click();
     await page.locator('#aiRows').getByText('確認済みの個別分析',{exact:true}).waitFor();
     assert.ok(!(await page.locator('#rows').isVisible()));
     await page.locator('#aiReviewedToggle').click();
     assert.equal(await page.locator('#known').innerText(),String(frame.entries.length));
     assert.ok(await page.locator('#rows').isVisible());
    }

    await page.locator('button[data-metric="aiArticle"]').click();
    await page.locator('#editorialRows .content-masthead534').waitFor();
    assert.equal(await page.locator('#editorialRows .desk-article,.paper-article,.observation-card520').count(),0);
    assert.match(await page.locator('#editorialRows').innerText(),/許可済み素材の確認待ち/);
    await page.locator('button[data-metric="recommend"]').click();
    await page.locator('#editorialRows .editorial-card').first().waitFor();
    assert.match(await page.locator('#editorialRows').innerText(),/評価に使用/);
    await page.locator('button[data-metric="aiNews"]').click();
    await page.locator('#editorialRows .observation-card520').first().waitFor();
    assert.equal(await page.locator('#editorialRows .news-report').count(),0,'fixture has no verified comparison interval');
    if(await page.locator('button[data-platform="nico"]').getAttribute('aria-pressed')==='true'){
     const more=page.locator('#editorialRows .observations520 button').filter({hasText:'観測カードの続きを表示'});
     if(await more.count())await more.click();
     assert.equal(await page.locator('#editorialRows .observation-card520').count(),frame.entries.length);
     await page.locator('#discoveryQuery').fill('lv200018');
     assert.equal(await page.locator('#editorialRows .observation-card520').count(),1);
     await page.locator('#discoveryQuery').fill('');
    }
    await page.locator('button[data-metric="aiPaper"]').click();
    await page.locator('#editorialRows .paper-masthead').waitFor();
    assert.equal(await page.locator('#editorialRows .paper-article,.content-article534,.observation-card520').count(),0);
    assert.doesNotMatch(await page.locator('#editorialRows').innerText(),/管理者確認済み|1970年/);
    const b=await geometry();console.log('AI newspaper bounds',b);assert.ok(b[0]<=width+1,'paper overflow');
   };
   await verifyAI();
   await page.locator('button[data-metric="events"]').click();
   await page.locator('#officialEventCenter ul li').first().waitFor();
   const batch=width===1480?20:10;
   const list=page.locator('#officialEventCenter ul');
   assert.equal(await list.locator('li').count(),batch);
   assert.equal(await page.locator('#extraRows ul li').count(),6*batch);
   await page.locator('#officialEventCenter').getByRole('button',{name:'さらに'+batch+'件表示',exact:true}).click();
   assert.equal(await list.locator('li').count(),2*batch);
   assert.equal(await page.locator('#extraRows ul li').count(),7*batch);
   const boards=page.locator('#extraRows [data-active-support] .tv-board');
   assert.equal(await boards.count(),3);
   const box=await boards.first().evaluate(n=>({height:n.clientHeight,row:n.firstElementChild.getBoundingClientRect().height,overflow:getComputedStyle(n).overflowY,scrollHeight:n.scrollHeight}));
   assert.ok(box.height>=box.row*2.9&&box.height<=box.row*3.1,JSON.stringify(box));assert.equal(box.overflow,'auto');assert.ok(box.scrollHeight>box.height);
   const independent=await boards.nth(1).evaluate(n=>n.scrollTop);
   await boards.first().evaluate(n=>{n.scrollTop=n.scrollHeight;n.dispatchEvent(new Event('scroll'));});
   assert.equal(await boards.nth(1).evaluate(n=>n.scrollTop),independent);
   const adBoard=page.locator('#extraRows [data-active-ad] .tv-board');
   const adBox=await adBoard.evaluate(n=>({height:n.clientHeight,row:n.firstElementChild.getBoundingClientRect().height,scrollHeight:n.scrollHeight,overflow:getComputedStyle(n).overflowY}));
   assert.ok(adBox.height>=adBox.row*2.9&&adBox.height<=adBox.row*3.1,JSON.stringify(adBox));assert.equal(adBox.overflow,'auto');assert.ok(adBox.scrollHeight>adBox.height);
   const giftTop=await boards.first().evaluate(n=>n.scrollTop);await adBoard.evaluate(n=>{n.scrollTop=n.scrollHeight;n.dispatchEvent(new Event('scroll'));});
   assert.equal(await boards.first().evaluate(n=>n.scrollTop),giftTop);


   assert.equal(await page.locator('[data-signature], [data-lane-sig]').count(),0);
   console.log('7200 event standings, matching profile and independent pagination passed',width);
   await page.locator('button[data-metric="programGuide"]').click();
   await page.locator('#programGuideCenter').waitFor();
   assert.match(await page.locator('#programGuideCenter').innerText(),/最大7日・400件/);
   assert.ok(await page.locator('#programGuideCenter .epg-live').count());
   // Previously observed stream remains visible without claiming it ended.
   await page.getByRole('button',{name:'過去の観測',exact:true}).click();
   assert.ok(await page.locator('#programGuideCenter .epg-observed').count());
   assert.match(await page.locator('#programGuideCenter').innerText(),/終了確定ではなく/);
   assert.equal(await page.locator('#programGuideCenter .epg-tv-program.epg-ended').count(),0);
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('kanachin-observed-programs-v1')));
   assert.ok(saved.some(x=>x.id==='lv987654'));assert.ok(saved.some(x=>x.id==='lv123456'));

   // A new real observation must be picked up automatically, without page reload.
   frame.entries.push({...row,id:'lv987653',userId:'987653',name:'新着の配信者283',title:'新着番組283',publicProfile:null,startedAt:new Date(Date.now()-1000).toISOString()});
   frame.fetchedAt=new Date().toISOString();
   await page.waitForFunction(()=>document.querySelector('#nicoStartLeft .ns-row')?.dataset.program==='lv987653',null,{timeout:40000});
   assert.equal(await start.first().locator('.ns-name').innerText(),'新着の配信者283');
   assert.equal(await start.first().locator('.ns-title').innerText(),'新着番組283');
   assert.equal(await start.first().locator('.ns-new').innerText(),'NEW');
   assert.equal(await start.count(),21);
   if(width===1480){
    // Keep the expanded observation-card list as the live roster grows.
    await page.locator('button[data-metric="aiNews"]').click();
    await page.locator('#editorialRows .observations520 button').filter({hasText:'観測カードの続きを表示'}).click();
    const articles=page.locator('#editorialRows .observation-card520');
    await articles.nth(20).waitFor();
    assert.equal(await articles.count(),21);
    const ids=()=>articles.evaluateAll(nodes=>nodes.map(n=>n.querySelector('a[href*="/watch/lv"]')?.href.split('/').pop()).sort());
    assert.deepEqual(await ids(),frame.entries.map(r=>r.id).sort());
    frame.entries.push({...row,id:'lv987652',userId:'987652',name:'追加番組の配信者',title:'自動更新時の追加番組',publicProfile:null,startedAt:new Date(Date.now()-1000).toISOString()});
    frame.fetchedAt=new Date().toISOString();
    await page.locator('#refresh').click();
    await articles.nth(21).waitFor();
    assert.equal(await articles.count(),22);
    assert.deepEqual(await ids(),frame.entries.map(r=>r.id).sort());
    assert.equal(await page.locator('#editorialRows .observations520 button').filter({hasText:'観測カードの続きを表示'}).count(),0);
    frame.entries.pop();
   }
   frame.entries.pop();frame.fetchedAt=new Date().toISOString();
   await page.locator('#refresh').click();
   await page.waitForFunction(()=>document.querySelector('#nicoStartLeft .ns-row')?.dataset.program==='lv123456',null,{timeout:40000});

   await page.locator('button[data-metric="momentum"]').click();
   // New official fixture sample at the time of switching, rather than an expired 45s chat sample from the Nico test.
   kick.fetchedAt=new Date().toISOString();kick.entries[0].webhookChatSampledAt=kick.fetchedAt;
   await page.locator('button[data-platform="kick"]').click();
   await page.locator('#rows .kick-verified-badge').first().waitFor();
   // #295: a nested vertical Kick menu used to stretch all horizontal mobile tabs to ~400px.
   await page.locator('#kiNav').waitFor();
   const menu295=await page.evaluate(()=>{const n=document.querySelector('.nav'),k=document.querySelector('#kiNav');return {height:n.offsetHeight,button:n.querySelector('button').offsetHeight,scroll:n.scrollWidth,width:n.clientWidth,kickHeight:k.offsetHeight,kickScroll:k.scrollWidth,kickWidth:k.clientWidth,kickDisplay:getComputedStyle(k).display,sibling:n.nextElementSibling===k};});
   assert.ok(menu295.sibling,JSON.stringify(menu295));
   if(width<=650){assert.ok(menu295.height<=64&&menu295.button<=64&&menu295.kickHeight<=75,JSON.stringify(menu295));assert.ok(menu295.scroll>menu295.width&&menu295.kickScroll>menu295.kickWidth,JSON.stringify(menu295));}
   else assert.equal(menu295.kickDisplay,'grid');

   const kickCard=page.locator('#rows>li').filter({has:page.locator('a[href="https://kick.com/kicktest"]')}).first();
   assert.match(await kickCard.locator('.account-identity>a').getAttribute('href'),/rankings\/creator\?platform=kick&id=skicktest/);
   await kickCard.locator('.ki-symbol-stat[data-symbol-label="フォロワー"] b').filter({hasText:'4,321'}).waitFor();
   // The desktop may first paint a cached frame while its next 10s poll is pending.
   await kickCard.locator('.ki-symbol-stat[data-symbol-label="コメント"] b').filter({hasText:'12件 / 30秒（受信）'}).waitFor({timeout:20000});
   assert.match(await kickCard.locator('.ki-symbol-stat[data-symbol-label="コメント"] b').innerText(),/12件 \/ 30秒（受信）/);
   assert.match(await kickCard.locator('.ki-symbol-stat[data-symbol-label="アクティブ"] b').innerText(),/34人（受信）/);
   const kickSecond=page.locator('#rows>li').filter({has:page.locator('a[href="https://kick.com/kicksecond"]')}).first();
   assert.equal(await kickSecond.locator('.ki-symbol-stat[data-symbol-label="コメント"] b').innerText(),'未取得');
   assert.equal(await kickSecond.locator('.ki-symbol-stat[data-symbol-label="フォロワー"] b').innerText(),'0人');

   await kickCard.locator('.kick-team-badge').first().waitFor();assert.match(await kickCard.locator('.kick-team-badges').innerText(),/キッカーズ/);assert.match(await kickCard.locator('.kick-team-badges').innerText(),/ラプッカーズ/);assert.doesNotMatch(await kickCard.locator('.kick-team-badges').innerText(),/アスッカーズ/);
   assert.equal(await kickCard.locator('.account-avatar img').getAttribute('src'),photo285);
   assert.equal(await kickCard.locator('.kick-team-badge').first().getAttribute('href'),TEAM_SOURCES.kickers.url);
   const kickStart=page.locator('#kickStartLeft .ns-row');
   await kickStart.first().waitFor();assert.equal(await kickStart.count(),2);
   assert.ok(await page.locator('#kickStartLeft').evaluate(n=>n.parentElement.firstElementChild===n&&n.nextElementSibling?.querySelector('h2')?.textContent==='ランキング'));
   assert.equal(await kickStart.first().getAttribute('href'),'https://kick.com/kicksecond');
   assert.equal(await kickStart.first().locator('.ns-title').innerText(),'生配信テスト');assert.ok(await kickStart.first().locator('.ns-avatar img').count());
   assert.match(await page.locator('#kickStartLeft .ns-status').innerText(),width===1480?/10秒ごと/:/15秒ごと/);
   const kickEvent=page.locator('#kickOfficialEventPreview');
   await kickEvent.getByText('開催予定：日本語公式イベント284').waitFor();
   assert.match(await kickEvent.innerText(),/開催地未確認/);
   assert.doesNotMatch(await kickEvent.innerText(),/海外開催イベント284/);
   assert.equal(await kickEvent.locator('img').getAttribute('src'),'https://content.kick.com/public/events/promo/banners/fixture.png');
   assert.match(await kickEvent.innerText(),/主催：公式主催者293/);assert.match(await kickEvent.innerText(),/カテゴリ：パチンコ/);assert.match(await kickEvent.innerText(),/公式イベント説明293/);assert.match(await kickEvent.innerText(),/開始.*終了.*日本時間/);
   assert.equal(await kickEvent.getByRole('link',{name:'公式主催者293'}).getAttribute('href'),'https://kick.com/host');
   await page.getByRole('button',{name:'公式イベント',exact:true}).click();const detail293=page.locator('#officialEventCenter .event-center-result');await detail293.getByText('公式イベント説明293').waitFor();
   assert.match(await detail293.innerText(),/カテゴリ：パチンコ/);assert.match(await detail293.innerText(),/開始.*終了.*日本時間/);
   await page.locator('button[data-metric="momentum"]').click();

   await page.locator('#kiSide [data-side-key354="raid-saved543"] > summary').click();await page.locator('#kiSide [data-side-key354="raid-growth543"] > summary').click();assert.match(await page.locator('#kiSide').innerText(),/レイド実行・移動人数は公式APIで確認できません/);

   assert.equal(await page.locator('#followerMovementRows').getAttribute('data-ledger-three281'),null);
   assert.equal(await page.locator('#giftMovementRows').getAttribute('data-ledger-three281'),null);
   assert.equal(await page.locator('#supportPeriodRows [data-ledger-three281]').count(),0);

   await verifyClock();
   await page.waitForTimeout(8200);
   kick.fetchedAt=new Date().toISOString();kick.entries[0].viewers=303;kick.entries[1].startedAt=new Date(Date.now()-1000).toISOString();
   await page.locator('#refresh').click();
   await page.waitForFunction(()=>document.querySelector('#rows').innerText.includes('303'));
   const liveCandidate=page.locator('#kiSide .ki-growth287 .raid-card499').filter({hasText:'204人'}).first();await liveCandidate.waitFor();assert.match(await liveCandidate.innerText(),/実測増加/);assert.equal(await kickStart.first().getAttribute('href'),'https://kick.com/kicksecond');assert.equal(await kickStart.first().locator('.ns-new').innerText(),'NEW');
   // Shared event is present without a previous page visit; the estimates are honest provisional or observation-based.
   assert.match(await page.locator('#kiSide').innerText(),/共有観測テスト/);
   const savedRaid288=page.locator('#kiSide .ki-raid-candidate284').filter({hasText:'保存済み受信先'}).first();await savedRaid288.waitFor();assert.match(await savedRaid288.innerText(),/保存済み送信元候補.*⇢.*保存済み受信先/s);assert.match(await savedRaid288.innerText(),/レイド実行未確認/);
   assert.doesNotMatch(await savedRaid288.innerText(),/提供資料の参考値/);assert.equal(await page.locator('#kiSide .ki-raid-feed284 a[href*="shobon-ranking.com"]').count(),0,'external BAN-reference links must not appear as raid evidence');
   const savedGrowth=page.locator('#kiSide .ki-growth287').getByText('3日前の増加記録',{exact:true});await savedGrowth.waitFor();await page.locator('#kiSide [data-growth-older289]').click();await page.locator('#kiSide .ki-growth287').getByText('4日前の増加記録',{exact:true}).waitFor();assert.ok(await savedGrowth.count());
   await page.locator('#kiSide [data-raid-older288]').click();const older=page.locator('#kiSide .ki-growth287 .raid-card499').filter({hasText:'さらに古い保存記録'});await older.waitFor();assert.match(await older.innerText(),/実測増加/);assert.equal(await page.locator('#kiSide .ki-raid-feed284').getByText('さらに古い保存記録',{exact:true}).count(),0);assert.ok(await savedRaid288.count());
   await page.locator('[data-ki-metric=raidIn]').click();assert.match(await page.locator('#kiCenter').innerText(),/受信先候補/);await page.locator('[data-ki-metric=raidOut]').click();assert.match(await page.locator('#kiCenter').innerText(),/送信元候補/);await page.locator('button[data-metric=ai]').click();

   for(const m of ['real','power']){await page.locator('[data-ki-metric="'+m+'"]').click();const line=page.locator('#kiCenter .ki-viewer-rank-row[data-id="kicktest"]');await line.waitFor();assert.equal(await line.getAttribute('data-rank'),'unknown');assert.equal(await line.getAttribute('data-value'),'');assert.match(await line.innerText(),/未判定/);}
   // The graph renders actual distinct observations.

   await page.locator('[data-ki-metric="raw"]').click();
   await page.locator('[data-viewer-archive297]').click();const saved297=page.locator('#kick-rank-archive297');await saved297.getByText('99人').waitFor();assert.equal(await saved297.getByText('87人',{exact:true}).count(),0);await saved297.getByLabel('保存履歴の指標').selectOption('all');await saved297.getByText('87人').waitFor();assert.match(await saved297.innerText(),/99人.*1位.*95人.*2位.*87人.*3位/s);assert.ok(await saved297.evaluate(n=>n.scrollWidth<=n.clientWidth+1));await saved297.getByRole('button',{name:'閉じる ×'}).click();await saved297.waitFor({state:'detached'});
   await page.locator('#kiCenter').getByRole('button',{name:'視聴者推移・AI分析'}).first().click();
   assert.match(await page.locator('.ki-dialog').innerText(),/同時視聴者の観測推移/);
   assert.match(await page.locator('.ki-dialog').innerText(),/現在の推定・観測平均・最大/);assert.match(await page.locator('.ki-dialog').innerText(),/レイド候補補正/);assert.match(await page.locator('.ki-dialog').innerText(),/この配信のレイド受送信候補・保存履歴/);
   assert.match(await page.locator('.ki-dialog').innerText(),/人・[2-9][0-9]*観測/);
   const stock=page.locator('.ki-stock291');await stock.locator('[data-line-point296]').first().waitFor();
   assert.equal(await stock.getAttribute('data-chart-mode296'),'line');
   assert.match(await stock.locator('.ki-note').allTextContents().then(x=>x.join(' ')),/最高.*最低/);
   await stock.locator('[data-line-point296]').first().focus();assert.match(await stock.locator('.ki-stock-readout291').innerText(),/\d{2}:\d{2}:\d{2}.*人/);
   assert.ok(await stock.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'line chart overflow');
   await stock.locator('button[data-chart-mode296="candle"]').click();await stock.locator('[data-candle291]').first().waitFor();
   assert.equal(await stock.locator('[data-candle-minutes291="1"]').getAttribute('aria-pressed'),'true');
   for(const m of [3,5,1]){await stock.locator('[data-candle-minutes291="'+m+'"]').click();assert.equal(await stock.locator('[data-candle-minutes291="'+m+'"]').getAttribute('aria-pressed'),'true');
    const candles=await stock.locator('[data-candle291]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.open,n.dataset.high,n.dataset.low,n.dataset.close,n.dataset.count].map(Number)));
    assert.ok(candles.length);for(const [o,h,l,c,n] of candles){assert.ok(l<=Math.min(o,c)&&h>=Math.max(o,c)&&n>=1);if(n===1)assert.equal(o,h),assert.equal(h,l),assert.equal(l,c);}
   }
   await stock.locator('[data-candle291]').first().focus();assert.match(await stock.locator('.ki-stock-readout291').innerText(),/始 .*高 .*安 .*終 .*観測/);
   assert.ok(await stock.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'stock chart overflow');
   await stock.locator('button[data-chart-mode296="line"]').click();await stock.locator('[data-line-point296]').first().waitFor();

   await page.locator('.ki-dialog').getByRole('button',{name:'閉じる ×'}).click();
   await page.locator('button[data-metric="momentum"]').click();

   await page.locator('#kickRankMovementPanels').waitFor();
   await page.evaluate(()=>{window.rightKick354=[...document.querySelectorAll('#kickRankMovementPanels .krm-list354,#kiSide .ki-raid-feed284,#kiSide .ki-growth287')].map(n=>({n,row:n.children[0]}));});await page.locator('#refresh').click();await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>window.rightKick354.length>=4&&window.rightKick354.every(x=>x.n.isConnected&&(!x.row||x.row.isConnected))),'Kick right-side lists and unchanged rows survive refresh');

   const k=await geometry();console.log('Kick bounds',k);assert.ok(k[0]<=k[1]+1,'Kick overflow');
   assert.doesNotMatch(await page.locator('body').innerText(),/KANACHIN TV|確認用サンプル|テレビ中継モード|架空の|見本/);
   assert.equal(await page.locator('#nicoStartLeft').isVisible(),false);
   assert.equal(await page.locator('#officialBannerPanel').isVisible(),false);assert.equal(await page.locator('#extraPanel').evaluate(n=>n.nextElementSibling?.id),'ledgerPanel');
   await verifyAI();
   await page.locator('button[data-metric="momentum"]').click();
   await page.locator('button[data-platform="nico"]').click();
   await page.locator('#rows .nico-legend-achievement').waitFor();
   // Unconfirmed events must stay isolated, including when only point changes are known.
   for(const e of events)e.period='unknown';
   data['/api/nico-event-cards'].cards=[];
   data['/api/nico-gift-news'].eventNews.history=[{at:now,scope:'event',key:events[0].key,metric:'gift',points:20,deltaPoints:5,period:'unknown'}];
   await page.reload();
   await page.locator('#extraRows [data-recent-gift]').first().waitFor({state:'attached'});
   assert.equal(await page.locator('#extraRows [data-active-gift]').count(),0);
   assert.match(await page.locator('#extraNote').innerText(),/期間未確認/);
   assert.equal(await page.locator('#officialBannerRows img').count(),0,'never use a participant image as a banner');
   assert.equal(await page.locator('#officialBannerPanel').isVisible(),true);assert.equal(await page.locator('#extraPanel').evaluate(n=>n.previousElementSibling?.id),'officialBannerPanel');
   assert.match(await page.locator('#officialBannerStatus').innerText(),/取得待ち/);
   const campaignNow354=Date.now();data['/api/nico-campaign-details']={status:'ok',checkedAt:campaignNow354,items:[{key:events[0].key,start:campaignNow354-50000,end:campaignNow354+80000,bannerUrl:photo}]};
   await page.locator('#refresh').click();
   await page.locator('#extraRows [data-active-gift]').first().waitFor();
   assert.equal(await page.locator('#extraRows [data-recent-gift]').count(),0);
   assert.equal(await page.locator('#officialBannerRows img').count(),0,'do not substitute a campaign or participant image');
   data['/api/nico-event-cards'].cards=[{source:'ニコニコ公式イベント一覧',period:'active',title:'公式画像復旧',url:events[0].url,bannerUrl:photo}];
   await page.locator('#refresh').click();
   await page.locator('#officialBannerRows img').waitFor();
   const recoveredBanner=page.locator('#officialBannerPanel .official-banner-dot').first();if(await recoveredBanner.isVisible())await recoveredBanner.click();
   assert.equal(await page.locator('#officialBannerRows img').getAttribute('src'),photo);
   assert.doesNotMatch(await page.locator('#officialBannerRows').innerText(),/参加者の配信画像/);
   console.log('Unknown periods, no participant fallback, official banner recovery passed',width);
   const vtuber={key:'202612-giftevent-ccvtuber',title:'VTuber配信チャレンジ',category:'gift',metric:'gift',period:'active',source:'ニコニコ公式イベントランキング',url:'https://blog.nicovideo.jp/niconews/16422',articleUrl163:'https://blog.nicovideo.jp/niconews/16422',status:'ok',fetchedAt:Date.now(),totalCount:1,rows:[{rank:1,userId:'36867326',name:'配信者A',points:59030}]};
   const ads={...vtuber,key:'202612-nicoadevent-newyear',title:'年またぎニコニ広告',category:'ad-campaign',metric:'advertising',url:'https://blog.nicovideo.jp/niconews/17735',articleUrl163:'https://blog.nicovideo.jp/niconews/17735',rows:[{...vtuber.rows[0],points:1353400}]};
   ads.changes=[{key:ads.key,metric:'advertising',period:'active',source:'ニコニコ公式イベントランキング',userId:'36867326',name:'配信者A',rank:1,previousRank:2,points:1353400,priorPoints:1353000,deltaPoints:400,priorAt:Date.now()-60000,at:Date.now()-1000}];

   data['/api/nico-active-event-rankings']={status:'ok',checkedAt:Date.now(),events:[vtuber,ads]};
   data['/api/nico-event-cards']={status:'ok',checkedAt:Date.now(),cards:[{source:'ニコニコ公式イベント一覧',period:'active',title:vtuber.title,url:vtuber.url,bannerUrl:photo}]};
   await page.reload();
   const directGift=page.locator('#extraRows [data-group="nico|202612-giftevent-ccvtuber"]');
   await directGift.waitFor();assert.match(await directGift.innerText(),/59,030 pt/);
   assert.equal(await directGift.getAttribute('data-active-gift'),'true');
   assert.equal(await page.locator('#extraRows [data-group="nico|202612-nicoadevent-newyear"]').count(),1);
   assert.equal(await page.locator('#extraRows [data-group="nico|202612-nicoadevent-newyear"]').isVisible(),true);assert.equal(await page.locator('#extraRows [data-group="nico|202612-nicoadevent-newyear"]').getAttribute('data-active-ad'),'true');
   const adMove=page.locator('#bulletinLanes [data-bulletin-type="ad"] .bulletin-entry');await adMove.waitFor();assert.match(await adMove.innerText(),/2位 → 1位/);assert.match(await adMove.innerText(),/400 pt/);

   await page.locator('#allEvents257').click();
   await page.locator('#officialEventCenter').waitFor();
   const newEvent=page.locator('#officialEventCenter .event-choices').getByRole('button',{name:/VTuber配信チャレンジ/});
   await newEvent.click();
   assert.match(await page.locator('#officialEventCenter .event-center-result').innerText(),/59,030 pt/);
   console.log('Active event direct standings and central selection passed',width);
   const allGifts=Array.from({length:9},(_,i)=>({...vtuber,key:'202612-giftevent-all'+i,title:'開催中 '+i,url:'https://blog.nicovideo.jp/niconews/'+(100000+i),rows:i===8?[]:vtuber.rows,status:i===8?'pending':'ok'}));
   const allAds=Array.from({length:7},(_,i)=>({...ads,key:'202612-nicoadevent-all'+i,title:'広告開催中 '+i,url:'https://blog.nicovideo.jp/niconews/'+(200000+i),rows:i===6?[]:ads.rows,status:i===6?'pending':'ok'}));
   data['/api/nico-active-event-rankings']={status:'ok',checkedAt:Date.now(),events:[...allGifts,...allAds,ads]};
   await page.reload();await page.waitForFunction(()=>document.querySelectorAll('#extraRows [data-active-gift][data-group*=giftevent-all]').length===9);
   assert.equal(await page.locator('#extraRows [data-active-gift][data-group*="giftevent-all"]').count(),9);assert.equal(await page.locator('#extraRows [data-active-gift][data-group*="giftevent-all"]:visible').count(),9);
   assert.match(await page.locator('#extraRows [data-group="nico|202612-giftevent-all8"]').innerText(),/順位未取得/);
   await page.waitForFunction(()=>document.querySelectorAll('#extraRows [data-active-ad][data-group*=nicoadevent-all]').length===7);
   assert.equal(await page.locator('#extraRows [data-active-ad][data-group*="nicoadevent-all"]:visible').count(),7);
   assert.match(await page.locator('#extraRows [data-group="nico|202612-nicoadevent-all6"]').innerText(),/順位未取得/);


   assert.deepEqual(errors,[]);console.log('Production v23 passed at',width);
  }catch(e){console.log((await page.locator('body').innerText()).slice(0,650),errors.slice(0,2));throw e;}
  finally{await page.close();}
 }
 await require('./live-reporter-browser.cjs')(browser);
};
