'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),os=require('node:os');
const root=process.argv[2],dir=path.join(root,'.updates','event-list-test'),u=require(path.join(root,'updater.cjs'));
const raw=fs.readFileSync('live-ranking-updates/v0.5.173-candidate.json'),bundle=JSON.parse(raw),stable=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.172.json'));
assert.equal(bundle.version,'0.5.173');assert.equal(Object.keys(bundle.files).length,12);
for(const k of Object.keys(stable.files))if(!['server.cjs','details.cjs','dashboard.html','image-relay.cjs','thumbnails.cjs','test.cjs'].includes(k))assert.equal(bundle.files[k],stable.files[k],k+' must be preserved');
fs.mkdirSync(dir,{recursive:true});
for(const [k,v] of Object.entries(u.unpack(raw,u.manifest({schema:1,channel:'stable',version:bundle.version,bundle:'v0.5.173.json',sha256:u.sha(raw)}))))fs.writeFileSync(path.join(dir,k),v);
const doc=(phase,body)=>'<html><head><link rel="canonical" href="https://kick.com/events/browse/'+phase+'"></head><body>'+body+'</body></html>';
const live='<article class="group/live-event"><h3>Fixture</h3><i data-testid="live-status-dot"></i><a href="/events/fixture">Fixture</a><a href="/events/fixture?no-embedded-player=1&amp;c=host" aria-label="host">host</a></article>';
const up='<article class="group/upcoming-event"><h3>Future</h3><a href="/guest">guest</a></article>';
process.env.RANKING_OFFLINE_TEST='1';process.env.RANKING_DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kick-events-'));
const d=require(path.join(dir,'details.cjs'));
(async()=>{



 const tmp171=fs.mkdtempSync(path.join(os.tmpdir(),'broadcast171-'));const now171=1800000000000;let store171=d.createBroadcast171(tmp171,()=>now171);
 try{const a171={id:'fixture-a',name:'A',startedAt:now171-360000,momentumScore:300},b171={id:'fixture-b',name:'B',startedAt:now171-360000,momentumScore:200};const snap171=(at,rows)=>({updatedAt:at,kickFetchedAt:at,kickStale:false,kick:rows});
 assert.deepEqual(store171.frame(snap171(now171,[a171,b171]),'kick').rows.map(r=>r.rank),[1,2]);
 assert.equal(store171.record(snap171(now171,[a171,b171]),now171),true);
 assert.equal(store171.record(snap171(now171+15000,[a171,b171]),now171+15000),true);
 assert.equal(store171.history('kick','fixture-a').rows.length,1);
 assert.equal(store171.record(snap171(now171+30000,[{...b171,momentumScore:400},a171]),now171+30000),true);
 assert.deepEqual(store171.history('kick','fixture-a').rows.map(r=>r.rank),[2,1]);
 assert.equal(store171.record({...snap171(now171+45000,[a171]),kickStale:true},now171+45000),false);
 assert.equal(store171.frame(snap171(now171-240000,[a171]),'kick',now171).status,'stale');
 assert.equal(store171.frame(snap171(now171,[{...a171,momentumScore:null},b171]),'kick').rows[0].rank,2);
 assert.equal(store171.history('kick','../bad').status,'invalid');
 const page171=store171.history('kick','fixture-a',null,1);assert.ok(page171.nextBefore);assert.equal(store171.history('kick','fixture-a',page171.nextBefore,1).rows[0].rank,1);
 store171.close();store171=d.createBroadcast171(tmp171);assert.equal(store171.history('kick','fixture-a').rows.length,2);assert.equal(store171.history('kick','fixture-a').stats.best,1);
 }finally{store171.close();fs.rmSync(tmp171,{recursive:true,force:true});}
 console.log('Broadcast rank: persistence, stale exclusion, rank gaps, paging, validation and restart passed');
 const tmp172=fs.mkdtempSync(path.join(os.tmpdir(),'broadcast172-')),now172=1800000000000,store172=d.createBroadcast171(tmp172,()=>now172);
 try{
 const metric172=(value,extra={})=>({value,at:now172,status:'fresh',...extra});
 const kick172=(id,score,v,active)=>({id,name:id,startedAt:now172-600000,momentumScore:score,kickRealtime217:{metrics:{viewers:metric172(v,{source:'Kick公式API'}),activeUsers:metric172(active,{seconds:600})}}});
 const a172=kick172('alpha',900,100,20),b172=kick172('beta',300,200,0),c172=kick172('gamma',200,300,100);c172.kickRealtime217.metrics.viewers.status='cached';c172.kickRealtime217.metrics.activeUsers.partial=true;
 const n172=(id,userId,score,v,active)=>({id,userId,name:id,startedAt:now172-600000,momentumScore:score,nicoConcurrentEstimate:{low:v-1,value:v,high:v+1,at:now172},activeEstimate:active,activeEstimateAt:now172,activeEstimateSeconds:120});
 const na172=n172('lv123','12',300,10,40),nb172=n172('lv456','45',100,30,2),nc172=n172('lv789','78',50,90,100);nc172.nicoConcurrentEstimate.at=now172-181000;nc172.activeEstimateAt=now172-181000;
 const snap172={updatedAt:now172,kickFetchedAt:now172,niconicoFetchedAt:now172,kickStale:false,niconicoStale:false,kick:[a172,b172,c172],niconico:[na172,nb172,nc172]};
 assert.deepEqual(store172.frame(snap172,'kick',now172,'momentum').rows.map(x=>x.id),['alpha','beta','gamma']);
 assert.deepEqual(store172.frame(snap172,'kick',now172,'viewers').rows.map(x=>x.id),['beta','alpha']);
 assert.deepEqual(store172.frame(snap172,'kick',now172,'active').rows.map(x=>[x.id,x.points]),[['alpha',20],['beta',0]]);
 assert.deepEqual(store172.frame(snap172,'niconico',now172,'viewers').rows.map(x=>x.id),['lv456','lv123']);
 assert.deepEqual(store172.frame(snap172,'niconico',now172,'active').rows.map(x=>x.id),['lv123','lv456']);
 assert.equal(store172.frame(snap172,'niconico',now172,'viewers').estimated,true);
 assert.equal(store172.frame(snap172,'kick',now172,'bad').status,'unavailable');
 assert.equal(store172.record(snap172),true);
 assert.equal(store172.history('kick','alpha',null,100,'momentum').rows[0].points,900);
 assert.equal(store172.history('kick','alpha',null,100,'viewers').rows[0].points,100);
 assert.equal(store172.history('kick','alpha',null,100,'active').rows[0].points,20);
 assert.equal(store172.history('kick','gamma',null,100,'active').rows.length,0);
 assert.equal(store172.history('niconico','u12',null,100,'active').rows[0].points,40);
 assert.equal(store172.history('kick','alpha',null,100,'bad').status,'invalid');
 store172.close();const reopen172=d.createBroadcast171(tmp172);try{assert.equal(reopen172.history('kick','alpha',null,100,'viewers').stats.best,2);assert.equal(reopen172.history('kick','alpha').stats.best,1);}finally{reopen172.close();}
 }finally{store172.close();fs.rmSync(tmp172,{recursive:true,force:true});}
 console.log('TV metrics: separate rankings, zero, missing/stale exclusion, estimates, independent persistent history passed');
 const tmp173=fs.mkdtempSync(path.join(os.tmpdir(),'broadcast173-')),now173=1800000000000,store173=d.createBroadcast171(tmp173,()=>now173);
 try{
 const event173=(key,rows,extra={})=>({key,title:key,metric:'gift',scoreScope:'event',status:'api',checkedAt:new Date(now173).toISOString(),start:now173-3600000,end:now173+3600000,rows,...extra});
 const row173=(userId,rank,points)=>({userId:String(userId),name:'user'+userId,rank,points});
 const snap173={officialCampaigns142:[event173('gift-a',[row173(1,1,100),row173(2,1,100),row173(3,3,50)]),event173('ad-b',[row173(1,2,900)],{metric:'advertising'}),event173('future',[row173(1,1,10)],{start:now173+1000}),event173('ended',[row173(2,1,90)],{end:now173-1,finalConfirmed:true,stale:true,checkedAt:new Date(now173-86400000).toISOString()})],broadcastRevenue173:[{owner:'user:1',rank:1,name:'A',points:1000,checkedAt:now173},{owner:'ch:2',rank:2,name:'Channel',points:500,checkedAt:now173}],broadcastAdvertising173:[{owner:'user:1',rank:1,name:'A',points:2000,checkedAt:now173}],broadcastKickGift173:{status:'saved',rows:[{id:'42',displayName:'K',rank:1,usd:9.5,yen:1500,lastAt:now173}]}};
 assert.deepEqual(store173.frame(snap173,'niconico',now173,'event:gift-a').rows.map(x=>[x.rank,x.slot]),[[1,1],[1,2],[3,3]]);
 assert.equal(store173.frame(snap173,'niconico',now173,'event:ad-b').rows[0].points,900);
 assert.equal(store173.frame(snap173,'niconico',now173,'event:gift-a').event.qualificationRank,null);
 const withCut={...snap173,officialCampaigns142:snap173.officialCampaigns142.map(e=>e.key==='gift-a'?{...e,qualificationRank:3,qualificationRankSource:'official'}:e.key==='ad-b'?{...e,qualificationRank:10}:e)};
 assert.equal(store173.frame(withCut,'niconico',now173,'event:gift-a').event.qualificationRank,3);
 assert.equal(store173.frame(withCut,'niconico',now173,'event:ad-b').event.qualificationRank,null);

 assert.equal(store173.frame(snap173,'niconico',now173,'event:future').rows.length,0);
 assert.equal(store173.frame(snap173,'niconico',now173,'event:ended').recordable,false);
 assert.equal(store173.frame(snap173,'niconico',now173,'gift').rows[0].yen,400);
 assert.equal(store173.frame(snap173,'kick',now173,'gift').rows[0].points,950);
 assert.equal(store173.frame(snap173,'kick',now173,'advertising').status,'unavailable');
 const live173={updatedAt:now173,niconicoFetchedAt:now173,kickFetchedAt:now173,niconicoStale:false,kickStale:false,niconico:[{id:'lv123',userId:'1',startedAt:now173-600000,visitors:125,visitorsAt:now173,comments:0,commentsAt:now173,gift:50,giftAt:now173,advertising:40,advertisingAt:now173,nicoGiftIncomeEstimate:{jpy:20,at:now173}}],kick:[{id:'alpha',startedAt:now173-600000,kickRealtime217:{metrics:{viewerRate:{value:-1.25,at:now173,status:'fresh'},receivedComments:{value:8,at:now173,status:'fresh'},scoreKicks10m:{value:12,at:now173,status:'fresh'},scoreGiftSubs10m:{value:0,at:now173,status:'fresh'},giftedSubscriptions:{value:9,at:now173,status:'fresh'},kicksGift:{value:80,at:now173,status:'fresh'},giftedSubscriptionsReceived:{value:2,at:now173,status:'partial'}}}}]};
 for(const [metric,v] of [['visitors',125],['comments',0],['liveGift',50],['liveAdvertising',40],['liveIncome',20]])assert.equal(store173.frame(live173,'niconico',now173,metric).rows[0].points,v);
 for(const [metric,v] of [['viewerRate',-125],['receivedComments',8],['scoreKicks10m',12],['scoreGiftSubs10m',0],['giftedSubscriptions',9],['kicksGift',80]])assert.equal(store173.frame(live173,'kick',now173,metric).rows[0].points,v);
 assert.equal(store173.frame(live173,'kick',now173,'giftedSubscriptionsReceived').rows.length,0);
 assert.equal(store173.record(live173),true);assert.equal(store173.history('kick','alpha',null,100,'viewerRate').rows[0].points,-125);
 assert.equal(store173.record(snap173),true);
 assert.equal(store173.history('niconico','u1',null,100,'gift').rows[0].points,1000);
 assert.equal(store173.history('niconico','u1',null,100,'advertising').rows[0].points,2000);
 assert.equal(store173.history('niconico','u1',null,100,'event:gift-a').rows[0].points,100);
 assert.equal(store173.history('niconico','u1',null,100,'event:ad-b').rows[0].points,900);
 assert.equal(store173.history('niconico','ch2',null,100,'gift').rows[0].points,500);
 assert.equal(store173.history('kick','b42',null,100,'gift').rows[0].points,950);
 assert.equal(store173.history('niconico','u2',null,100,'event:ended').rows.length,0);
 assert.equal(store173.history('niconico','u1',null,100,'event:../x').status,'invalid');
 }finally{store173.close();fs.rmSync(tmp173,{recursive:true,force:true});}
 console.log('TV extra rankings: event ties, per-event history, archived and upcoming events, saved gift and ad totals passed');
 const fixture161='<h1>しすたー (sister_kawaii)</h1><p>しすたー（sister_kawaii）は、Kickで配信している日本の配信者です。 Kickのフォロワーは10,884人です（12月5日時点）。</p>';
 const at161=1800000000000;
 assert.deepEqual(d.kickReference161(fixture161,'sister_kawaii',at161),{slug:'sister_kawaii',name:'しすたー',followers:10884,observedLabel:'12月5日時点',checkedAt:at161,source:'KickTrends JP'});
 assert.equal(d.kickReference161(fixture161,'other',at161),null);
 assert.equal(d.kickReference161(fixture161.replace('10,884','0'),'sister_kawaii',at161).followers,0);
 assert.equal(d.kickDecode161('how&amp;#x27;s &quot;it&quot;'),"how's \"it\"");
 let time161=at161,calls161=0,fail161=false;
 const refs161=d.createKickReference161({clock:()=>time161,read:async()=>{calls161++;if(fail161)throw Error('reference HTTP 429');return fixture161;}});
 await refs161.run(['sister_kawaii']);await refs161.run(['sister_kawaii']);assert.equal(calls161,1);
 time161+=21600001;fail161=true;await refs161.run(['sister_kawaii']);assert.equal(refs161.get('sister_kawaii').followers,10884);
 time161+=86400001;assert.equal(refs161.get('sister_kawaii'),null);
 const event161={id:'fixture',host:'sister_kawaii',title:'Tea party how&#x27;s it going? -ALL STARS~',description:'English source'};
 const translated161=d.kickEventDisplay161(event161);
 assert.match(translated161.titleJa161,/お茶会/);assert.equal(translated161.hostDisplay161,'しすたー');assert.equal(translated161.title,"Tea party how's it going? -ALL STARS~");
 assert.equal(d.kickEventDisplay161({...event161,title:'Unknown event'}).titleJa161,undefined);
 console.log('Kick profile source identity, zero, cache, HTML entities, event Japanese labels passed');
 const now157=1800000000000,id157='123456789',u157={id:Number(id157),nickname:'fixture',isPremium:true,registeredVersion:'(Re)',followeeCount:54,followerCount:20679,userLevel:{currentLevel:79},sns:[{type:'twitter',url:'https://x.com/fixture'},{type:'youtube'},{type:'invalid'}]};
 const doc157=(u)=>'<div id="js-initial-userpage-data" data-environment="{&quot;viewer&quot;:{&quot;id&quot;:99}}" data-initial-data="'+JSON.stringify({state:{userDetails:{userDetails:{type:'user',user:u,followStatus:{isFollowing:true}}}}}).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'"></div>';
 const result157=d.parseNicoProfile157(doc157(u157),id157,now157);
 assert.deepEqual(result157,{id:id157,level:79,followers:20679,following:54,premium:true,version:'(Re)',socials:['twitter','youtube'],socialLinks:{twitter:'https://x.com/fixture'},achievement:null,achievementStatus:'unavailable',checkedAt:now157});
 assert.equal(d.parseNicoProfile157(doc157(u157),'999',now157),null);
 assert.equal(d.parseNicoProfile157('<div id="js-initial-userpage-data" data-initial-data="bad"></div>',id157,now157),null);
 assert.equal(d.parseNicoProfile157(doc157({...u157,followerCount:0,isPremium:false}),id157,now157).followers,0);

 const legend159='<a class="UserDetailsRepresentedAchievement UserDetailsRepresentedAchievement_legend" href="/user/'+id157+'/achievement"><div class="UserDetailsRepresentedAchievement-result">累計来場者数 10,000,000 達成</div></a>';
 const owner159={...u157,userChannel:{id:'ch123',name:'Fixture channel',url:'https://ch.nicovideo.jp/fixture?ref=profile'}};
 const full159=d.parseNicoProfile157(doc157(owner159)+legend159,id157,now157);
 assert.equal(full159.legend159,true);assert.equal(full159.achievement,'累計来場者数 10,000,000 達成');
 assert.deepEqual(full159.userChannel159,{status:'present',name:'Fixture channel',id:'ch123',url:'https://ch.nicovideo.jp/fixture'});
 assert.equal(d.parseNicoProfile157(doc157(owner159)+legend159.replace('_legend','_star'),id157,now157).legend159,undefined);
 assert.equal(d.parseNicoProfile157(doc157(owner159)+legend159.replace('/user/'+id157,'/user/999'),id157,now157).legend159,undefined);
 assert.deepEqual(d.nicoChannel159(null),{status:'none'});
 assert.equal(d.nicoChannel159({name:'Bad',url:'https://ch.nicovideo.jp.evil.test/fixture'}),null);

 assert.deepEqual(d.nicoChannel159({id:123}),{status:'present',id:'123',url:'https://ch.nicovideo.jp/ch123'});
 assert.equal(d.nicoChannel159({channelId:'ch456'}).url,'https://ch.nicovideo.jp/ch456');
 assert.equal(d.nicoChannel159({}),null);
 assert.equal(d.nicoChannel159({url:'https://ch.nicovideo.jp/search'}),null);
 assert.equal(d.nicoChannel159({name:'only name'}),null);
 const makeButton160=mode=>({dataset:{mode},pressed:false,getAttribute(){return String(this.pressed);}});
 const buttons160=['all','niconico','kick','events'].map(makeButton160);let onChange160;
 const section160={hidden:false,style:{setProperty(k,v,p){assert.equal(k,'display');assert.equal(p,'important');this.display=v;}}};
 const doc160={getElementById(id){return id==='kick-extra172'?section160:null;},querySelectorAll(){return buttons160;},querySelector(){return null;}};
 new Function('document','MutationObserver','('+d.kickScope160.toString()+')();')(doc160,class{constructor(fn){onChange160=fn;}observe(){}});
 assert.equal(section160.hidden,true,'fail closed before any tab selected');
 for(const mode of ['niconico','kick','events','all','kick','niconico']){
  for(const b of buttons160)b.pressed=b.dataset.mode===mode;
  onChange160();assert.equal(section160.hidden,mode!=='kick');assert.equal(section160.style.display,mode==='kick'?'block':'none');
 }
 assert.match(d.kickScopeDashboard316('<html><head></head><body><section id="kick-extra172" style="display:block"></section></body></html>'),/id="kick-extra172" hidden/);
 const standby160=fs.readFileSync('rankings/index.html','utf8');
 assert.match(standby160,/id="kick-extra172" hidden/);
 assert.match(standby160,/kickExtra160.hidden=view!=="kick"/);
 console.log('v160 clickable channel ID fallback, absent channel and initial/tab Kick scope passed');
 const old159=d.mergeNicoProfile159(full159,d.parseNicoProfile157(doc157(owner159),id157,now157+1800001),now157+1800001);
 assert.equal(old159.achievement,full159.achievement);assert.equal(old159.achievementStatus,'stale');assert.equal(old159.legend159,true);
 assert.equal(d.mergeNicoProfile159(full159,d.parseNicoProfile157(doc157(owner159),id157,now157+86400001),now157+86400001).achievement,null);
 const canonical159='<link rel="canonical" href="https://www.nicovideo.jp/user/'+id157+'/achievement">';
 assert.equal(d.nicoAchievementPage159(canonical159+legend159,id157,now157).achievement,full159.achievement);
 assert.equal(d.nicoAchievementPage159(canonical159+legend159,'999',now157),null);
 assert.equal(d.nicoAchievementPage159(canonical159+doc157({...u157,id:999})+legend159,id157,now157),null);
 let tick159=now157,show159=true;
 const cache159=d.createNicoProfiles157({clock:()=>tick159,read:async()=>doc157(owner159)+(show159?legend159:''),readAchievement:async()=>''});
 const rows159=[{userId:id157}];await cache159.run(rows159);await cache159.run(rows159);
 show159=false;tick159+=1800001;await cache159.run(rows159);cache159.attach(rows159);
 assert.equal(rows159[0].nicoProfile157.achievementStatus,'stale');assert.equal(rows159[0].nicoProfile157.achievement,full159.achievement);
 console.log('v159 legend class, user channel, verified page identity, stale retention passed');

 const section164='<div class="AchievementContainer-representedAchievement extra"><div class="RepresentedAchievement"><div class="AchievementItem"><span class="AchievementItem-result extra">代表イベント 入賞：7位</span></div></div></div>';
 assert.equal(d.nicoRepresentativeSection158(section164),'代表イベント 入賞：7位');
 assert.equal(d.nicoRepresentativeSection158('<div class="AchievementContainer-representedAchievement"></div><div class="AchievementItem-result">別の実績</div>'),null);
 assert.equal(d.nicoAchievementPage159(canonical159.replace('/achievement"','/achievement/"')+section164,id157,now157).achievement,'代表イベント 入賞：7位');
 assert.equal(d.nicoAchievementPage159(canonical159+doc157({...u157,id:999})+section164,id157,now157),null);
 let retryTime164=now157,retryCount164=0,profileCount164=0;
 const retry164=d.createNicoProfiles157({clock:()=>retryTime164,read:async()=>{profileCount164++;return doc157(u157);},readAchievement:async()=>{if(++retryCount164===1)throw Error('profile HTTP 503');return canonical159+section164;}});
 const retryRows164=[{userId:id157}];
 await retry164.run(retryRows164);await retry164.run(retryRows164);retry164.attach(retryRows164);
 assert.equal(retryRows164[0].nicoProfile157.achievement,null);
 retryTime164+=299999;await retry164.run(retryRows164);assert.equal(retryCount164,1);
 retryTime164+=2;await retry164.run(retryRows164);await retry164.run(retryRows164);retry164.attach(retryRows164);
 assert.equal(retryCount164,2);assert.equal(profileCount164,1);assert.equal(retryRows164[0].nicoProfile157.achievement,'代表イベント 入賞：7位');
 console.log('v164 bounded representative-only markup, exact identity, and 5-minute achievement retry passed');

 const a157='<a class="UserDetailsRepresentedAchievement x" href="/user/'+id157+'/achievement"><div class="UserDetailsRepresentedAchievement-result">イベント入賞：7位</div></a>';
 assert.equal(d.parseNicoProfile157(doc157(u157)+a157,id157,now157).achievement,'イベント入賞：7位');
 assert.equal(d.parseNicoProfile157(doc157(u157)+a157.replace(id157,'999'),id157,now157).achievement,null);
 assert.equal(d.nicoProfileId157({userId:id157,providerKind:'channel'}),'');
 assert.equal(d.nicoProfileId157({userId:id157,profileUrl:'https://www.nicovideo.jp/user/999'}),'');
 let time157=now157,reads157=0,fail157=false;
 const cache157=d.createNicoProfiles157({clock:()=>time157,readAchievement:async()=>'',read:async id=>{reads157++;if(fail157)throw Error('profile HTTP 429');return doc157({...u157,id:Number(id)});}});
 const rows157=[{userId:id157},{userId:id157},{userId:'999',providerKind:'channel'}];
 await cache157.run(rows157);cache157.attach(rows157);assert.equal(rows157[0].nicoProfile157.followers,20679);assert.equal(rows157[1].nicoProfile157.level,79);assert.equal(rows157[2].nicoProfile157,undefined);
 await cache157.run(rows157);assert.equal(reads157,1);time157+=1800001;fail157=true;await cache157.run(rows157);cache157.attach(rows157);assert.equal(rows157[0].nicoProfile157.stale,true);assert.equal(rows157[0].nicoProfile157.followers,20679);await cache157.run(rows157);assert.equal(reads157,2);
 time157+=86400001;cache157.attach(rows157);assert.equal(rows157[0].nicoProfile157,undefined);

 assert.equal(d.nicoSnsUrl158('youtube','https://www.youtube.com/channel/UCFIXTURE?ref=abc'),'https://www.youtube.com/channel/UCFIXTURE');
 assert.equal(d.nicoSnsUrl158('instagram','https://www.instagram.com/test.abc/'),'https://www.instagram.com/test.abc');
 for(const url of ['javascript:alert(1)','https://x.com.evil.test/fixture','https://x.com@evil.test/fixture','https://x.com/intent'])assert.equal(d.nicoSnsUrl158('twitter',url),'');
 const complex158='<a href="https://www.nicovideo.jp/user/'+id157+'/achievement" class="UserDetailsRepresentedAchievement"><svg><path d="fixture"></path></svg><div class="UserDetailsRepresentedAchievement-result other">イベント <span>年間順位</span>：7位</div></a>';
 assert.equal(d.nicoRepresented158(complex158,id157),'イベント 年間順位：7位');
 const final158={finalConfirmed:true,status:'api',stale:false,scoreScope:'annual',title:'年間イベント',url:'https://koken.nicovideo.jp/campaign/event/fixture',rows:[{userId:id157,rank:7}]};
 assert.deepEqual(d.nicoFinalEvents158([final158,{...final158,finalConfirmed:false}],id157),[{title:'年間イベント',rank:7,url:final158.url,scope:'年間'}]);
 let read158=0;const c158=d.createNicoProfiles157({clock:()=>now157,read:async()=>doc157(u157),readAchievement:async()=>{read158++;return doc157(u157)+complex158;}});
 const r158=[{userId:id157}];await c158.run(r158);await c158.run(r158);c158.attach(r158,now157,[final158]);assert.equal(read158,1);assert.equal(r158[0].nicoProfile157.achievement,'イベント 年間順位：7位');assert.equal(r158[0].nicoFinalEvents158[0].rank,7);

 const awardFixture158='<div class="AchievementContainer-representedAchievement"><div class="RepresentedAchievement"><div class="RepresentedAchievement-item"><div class="AchievementItem"><div class="AchievementItem-detail"><div class="AchievementItem-result">代表イベント 入賞：7位</div><div class="AchievementItem-bottom"><div class="AchievementItem-achievedAt">実績獲得日：2026/11/30</div></div></div></div></div></div></div><div class="AchievementContainer-contents"><div class="AchievementItemList"><div class="InfiniteList ShowMoreList AchievementItemList-items"><div class="AchievementItem"><div class="AchievementItem-detail"><div class="AchievementItem-result">代表イベント 入賞：7位</div><div class="AchievementItem-bottom"><div class="AchievementItem-achievedAt">実績獲得日：2026/11/30</div><a href="https://blog.nicovideo.jp/niconews/15102?ref=pc_userpage_achievement_related" class="NC-Link AchievementItem-link" rel="noopener">関連ページを見る</a></div></div></div><div class="AchievementItem"><div class="AchievementItem-result">スコア 90,000 達成</div></div><div class="AchievementItem"><div class="AchievementItem-result">別イベント 受賞：2位</div><div class="AchievementItem-achievedAt">実績獲得日：2026/1/19</div></div></div></div></div>';
 const parsedAwards158=d.parseNicoProfile157(doc157(u157)+awardFixture158,id157,now157);
 assert.equal(parsedAwards158.achievement,'代表イベント 入賞：7位');assert.deepEqual(parsedAwards158.awards,[{title:'代表イベント 入賞：7位',date:'2026/11/30',url:'https://blog.nicovideo.jp/niconews/15102'},{title:'別イベント 受賞：2位',date:'2026/1/19',url:null}]);
 assert.equal(d.parseNicoProfile157(doc157(u157)+awardFixture158,'999',now157),null);
 const cAwards158=d.createNicoProfiles157({clock:()=>now157,read:async()=>doc157(u157)+complex158,readAchievement:async()=>doc157(u157)+awardFixture158});
 const rowsAwards158=[{userId:id157}];await cAwards158.run(rowsAwards158);await cAwards158.run(rowsAwards158);cAwards158.attach(rowsAwards158);assert.equal(rowsAwards158[0].nicoProfile157.awards.length,2);
 console.log('Rendered achievement page section, award dates, links, and award-list recovery passed');

 console.log('Nico SNS safe profile links, achievement-page recovery and confirmed event rank fallback passed');

 console.log('Nico public profile: actual page schema, user identity, zero, achievement, caching and stale retention passed');

 const now155=Date.now(),event155={id:'fixture-event',title:'日本語イベント',url:'https://kick.com/events/fixture-event',liveChannels:['official-host'],eventTags155:['特別タグ']};
 const events155={live:{status:'ok',checkedAt:now155,rows:[event155]},upcoming:{status:'ok',checkedAt:now155,rows:[]}};
 const row155=(id,tags,title='配信')=>({id,name:id,title,startedAt:new Date(now155-60000).toISOString(),kickCustomTags155:tags,viewers:10});
 const rows155=[row155('tag-user',['#日本語イベント']),row155('explicit-tag',['特別タグ']),row155('official-host',[]),row155('title-only',[],'日本語イベント'),row155('substring',['日本語イベント別'])];
 const frame155={source:'Kick公式API',at:new Date(now155).toISOString(),rows:rows155};
 assert.deepEqual(d.kickTags155({custom_tags:['#日本語イベント','日本語イベント',7,'<x>']}),['日本語イベント']);
 const joined155=d.kickEventMembers155(events155,frame155,now155).live.rows[0];
 assert.deepEqual(joined155.participants155.map(x=>x.id),['explicit-tag','official-host','tag-user']);
 assert.equal(joined155.participants155.find(x=>x.id==='official-host').match,'official');
 assert.equal(d.kickEventMembers155(events155,{...frame155,at:now155-90001},now155).live.rows[0].participantsStatus155,'waiting');
 d.attachKickEventTags155(rows155,frame155,now155,false,events155);
 assert.equal(rows155[0].kickEventMatches155[0].match,'tag');assert.equal(rows155[3].kickEventMatches155,undefined);
 d.attachKickEventTags155(rows155,frame155,now155,true,events155);assert.equal(rows155[0].kickEventMatches155,undefined);
 const collect155=d.createLiveStartNews266(),nico155={source:'ニコニコ生放送・公式直接取得',at:now155,rows:[{...row155('lv123456',[]),startedAt:now155-120000}]};
 const first155=collect155({kick:frame155,niconico:nico155},now155);
 assert.equal(first155.kick.events.length,5);assert.equal(first155.niconico.events.length,1);
 assert.equal(collect155({},now155+1000).kick.events.length,5);
 const late155={...frame155,at:now155+120000,rows:[...rows155,{...row155('late',[]),startedAt:now155-30000},{...row155('old',[]),startedAt:now155-1000000}]};
 const recovered155=collect155({kick:late155},now155+120000);
 assert.equal(recovered155.kick.events.length,6);assert.ok(recovered155.kick.events.some(x=>x.id==='late'));assert.ok(!recovered155.kick.events.some(x=>x.id==='old'));
 assert.equal(collect155({kick:late155},now155+120001).kick.events.length,6);
 assert.equal(collect155({},now155+2000000).kick.events.length,0);
 console.log('Kick exact event tags, verified listed members, stale guard and both-platform recent-start recovery passed');

 const history156=require(path.join(dir,'image-relay.cjs')).createThumbHistory175;
 let clock156=1800000000000;const h156=history156({clock:()=>clock156}),r156={id:'many-scenes',startedAt:clock156-1000};
 for(let i=0;i<125;i++){const body=Buffer.from([255,216,255,i,2,3,4,5,6,7,8,9,10,11,255,217]);assert.ok(h156.add('kick',r156,{type:'image/jpeg',body}));clock156+=60000;}
 assert.equal(h156.list('kick',r156).frames.length,120);assert.equal(h156.list('kick',{...r156,startedAt:r156.startedAt+1}).frames.length,0);
 console.log('120 distinct real frames retained per session and stream isolation passed');
 let now=1000,fail=false,calls=0;
 assert.equal(d.parseKickEvents143("<html><head><link rel=\"canonical\" href=\"https://kick.com/events/browse/upcoming/\"></head><body><article class=\"changed-class\"><img src=\"https://content.kick.com/events/fixture.jpg\"><h3>Future Event</h3><a href=\"/DeenTheGreat\">DeenTheGreat</a><button>Remind me</button></article></body></html>",'upcoming')[0].host,'deenthegreat');
 assert.deepEqual(d.parseKickEvents143("<html><head><link rel=\"canonical\" href=\"https://kick.com/events/browse/live\"></head><body><article class=\"changed-class\"><a href=\"/events/example\"><h3>Live event</h3></a><img src=\"https://content.kick.com/events/fixture.jpg\"><span>Participating channels</span><a href=\"/events/example?no-embedded-player=1&amp;c=host\" aria-label=\"host\">host</a></article></body></html>",'live')[0].liveChannels,[]);

 const jpCard=live.replace('class="group/live-event"','class="group/live-event" data-event-country="JP"');
 assert.equal(d.parseKickEvents143(doc('live',jpCard),'live')[0].japanDomestic,true);
 assert.equal(d.parseKickEvents143(doc('live',live),'live')[0].japanDomestic,false);
 assert.equal(d.parseKickEvents143(doc('live',jpCard.replace('<h3>Fixture</h3>','<h3>Fixture</h3><p>Live from Bangkok</p>')),'live')[0].japanDomestic,false);
 assert.equal(d.parseKickEvents143(doc('upcoming',up.replace('<h3>Future</h3>','<h3>Japan trip</h3><p>Japanese</p>')),'upcoming')[0].japanDomestic,false);
 assert.equal(d.parseKickEvents143(doc('upcoming',up.replace('<h3>Future</h3>','<h3>Future</h3><p>Taking place in Tokyo</p>')),'upcoming')[0].japanDomestic,true);

 const poster='https://content.kick.com/public/events/promo/posters/01a21632-f937-74bf-8746-630771cd1759.png';
 const jp=up.replace('<h3>Future</h3>','<h3>Future</h3><p>Live from Bangkok</p><span>日本語</span><img src="'+poster+'?width=800,format=webp,quality=75">');
 const tagged=d.parseKickEvents143(doc('upcoming',jp),'upcoming')[0];
 assert.equal(tagged.japaneseLanguage,true);assert.equal(tagged.japanDomestic,false);assert.equal(tagged.japanLocation,'foreign');assert.equal(tagged.eventImage,poster);
 assert.equal(d.parseKickEvents143(doc('upcoming',jp.replace('日本語','English')),'upcoming')[0].japaneseLanguage,false);
 assert.equal(d.parseKickEvents143(doc('upcoming',jp.replace('content.kick.com','evil.invalid')),'upcoming')[0].eventImage,'');
 assert.equal(d.parseKickEvents143(doc('upcoming',up.replace('class="group/upcoming-event"','class="group/upcoming-event" data-language="ja"')),'upcoming')[0].japaneseLanguage,true);
 const safe=d.safeKickBackupPhase313({status:'ok',checkedAt:now,rows:[tagged]},'upcoming',now);assert.equal(safe.rows[0].japaneseLanguage,true);assert.equal(safe.rows[0].eventImage,poster);
 console.log('Japanese event tags and verified poster CDN regression passed');
 const collector=d.createKickEventList143(async url=>{calls++;if(fail)throw Error('blocked');return url.endsWith('/live')?doc('live',live):doc('upcoming',up);},()=>now);
 assert.equal(d.parseKickEvents143(doc('upcoming',up.replace('href="/guest"','href="https://kick.com/guest/"')),'upcoming')[0].host,'guest');
 assert.equal(d.parseKickEvents143(doc('upcoming',up.replace('href="/guest"','href="https://example.invalid/guest/"')),'upcoming'),null);
 let releaseLive,liveStarted=false,upStarted=false;
 const parallel=d.createKickEventList143(async url=>{if(url.endsWith('/live')){liveStarted=true;return new Promise(r=>{releaseLive=r;});}upStarted=true;return doc('upcoming',up);},()=>now);
 const pendingParallel=parallel.run();await Promise.resolve();await Promise.resolve();assert.ok(liveStarted&&upStarted,'upcoming must not wait for live');releaseLive(doc('live',live));await pendingParallel;assert.equal(parallel.status().upcoming.status,'ok');
 assert.equal(collector.status().live.status,'unavailable');
 await Promise.all([collector.run(),collector.run()]);assert.equal(calls,3);
 assert.equal(collector.status().live.status,'ok');assert.deepEqual(collector.status().live.rows[0].liveChannels,['host']);
 assert.deepEqual(collector.status().upcoming.rows[0].liveChannels,[]);
 fail=true;now+=120000;await collector.run();assert.equal(collector.status().live.status,'stale');
 now+=3600001;assert.equal(collector.status().live.status,'unavailable');
 assert.equal(d.parseKickEvents143(doc('live','<p>blocked</p>'),'live'),null);
 let backupNow=1800000000000,backupCalls=0;
 const savedUp={status:'ok',checkedAt:backupNow-1000,rows:[{id:'guest:Future',title:'Future',phase:'upcoming',url:'https://kick.com/guest',host:'guest',liveChannels:[]}]};
 const mixed=d.createKickEventList143(async url=>{if(url.endsWith('/live'))return doc('live',live);throw Error('blocked');},()=>backupNow,async()=>{backupCalls++;return {upcoming:savedUp};});
 await mixed.run();assert.equal(backupCalls,1);assert.equal(mixed.status().live.status,'ok');assert.equal(mixed.status().upcoming.source,'cloudflare');assert.equal(mixed.status().upcoming.checkedAt,savedUp.checkedAt);
 const localUnknown=d.parseKickEvents143(doc('upcoming',up),'upcoming')[0];
 const verified={...localUnknown,japanDomestic:true,japanLocation:'domestic'};
 const supplement=d.createKickEventList143(async url=>url.endsWith('/live')?doc('live',live):doc('upcoming',up),()=>backupNow,async()=>({upcoming:{status:'ok',checkedAt:backupNow,rows:[verified]}}));
 await supplement.run();assert.equal(supplement.status().upcoming.rows[0].japanDomestic,true);
 const verifiedMedia={...localUnknown,eventImage:poster,japaneseLanguage:true};
 const mediaSupplement=d.createKickEventList143(async url=>url.endsWith('/live')?doc('live',live):doc('upcoming',up),()=>backupNow,async()=>({upcoming:{status:'ok',checkedAt:backupNow,rows:[verifiedMedia]}}));
 await mediaSupplement.run();
 assert.equal(mediaSupplement.status().upcoming.rows[0].eventImage,poster);
 assert.equal(mediaSupplement.status().upcoming.rows[0].japaneseLanguage,true);
 assert.equal(mediaSupplement.status().upcoming.rows[0].japanDomestic,false);
 const unrelated=d.createKickEventList143(async url=>url.endsWith('/live')?doc('live',live):doc('upcoming',up),()=>backupNow,async()=>({upcoming:{status:'ok',checkedAt:backupNow,rows:[{...verifiedMedia,url:'https://kick.com/unrelated'}]}}));
 await unrelated.run();assert.equal(unrelated.status().upcoming.rows[0].japaneseLanguage,false);assert.ok(!unrelated.status().upcoming.rows[0].eventImage);
 console.log('Matching event poster and language backup regressions passed');
 const newerCard=up.replace('group/upcoming-event','new-layout').replace('<h3>Future</h3>','<h3>Future</h3><img src="'+poster+'"><span aria-label="Japanese"><i></i></span>');
 assert.equal(d.parseKickEvents143(doc('upcoming',newerCard),'upcoming')[0].japaneseLanguage,true);
 const another={...verifiedMedia,id:'other:Event',title:'Another Japanese event',url:'https://kick.com/other',host:'other'};
 const union=d.createKickEventList143(async url=>url.endsWith('/live')?doc('live',live):doc('upcoming',up),()=>backupNow,async()=>({upcoming:{status:'ok',checkedAt:backupNow,rows:[another]}}));
 await union.run();assert.equal(union.status().upcoming.rows.length,2);assert.equal(union.status().upcoming.rows[1].source,'cloudflare');assert.equal(union.status().upcoming.diagnostic.stage,'parsed');
 const denied=d.createKickEventList143(async()=>{throw Error('event response 403');},()=>backupNow);
 await denied.run();assert.equal(denied.status().live.diagnostic.stage,'http-403');
 const unknown=d.createKickEventList143(async()=>'<html></html>',()=>backupNow);
 await unknown.run();assert.equal(unknown.status().upcoming.diagnostic.stage,'no-recognized-cards');
 console.log('Event structure fallback, verified union and diagnostic regressions passed');

 assert.equal(d.safeKickBackupPhase313({...savedUp,checkedAt:backupNow+1},'upcoming',backupNow),null);
 assert.equal(d.safeKickBackupPhase313({...savedUp,rows:[{...savedUp.rows[0],url:'https://evil.invalid/guest'}]},'upcoming',backupNow),null);
 backupNow+=3600001;await mixed.run();assert.equal(mixed.status().upcoming.status,'unavailable');
 assert.match(bundle.files['server.cjs'],/\/api\/kick-live-frame\?platform=kick/);
 
 for(const p of ['index.html','rankings/index.html']){const html=fs.readFileSync(p,'utf8');assert.match(html,/kick.com\/events\/browse\//);for(const m of html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);}


 const thumbs152=require(path.join(dir,'thumbnails.cjs'));
 const now152=Date.now(),start152=new Date(now152-60000).toISOString(),row152={id:'live-fixture',startedAt:start152,kickStreamId:'123'};
 const url152='https://web.kick.com/api/v1/channels/456/thumbnail.jpeg?height=360';
 const payload152={slug:'live-fixture',id:456,livestream:{id:123,is_live:true,start_time:start152}};
 assert.equal(thumbs152.kickRememberJpeg152({...payload152,slug:'other'},row152,now152),'');
 assert.equal(thumbs152.kickRememberJpeg152({...payload152,livestream:{...payload152.livestream,id:999}},row152,now152),'');
 assert.equal(thumbs152.kickRememberJpeg152({...payload152,livestream:{...payload152.livestream,is_live:false}},row152,now152),'');
 assert.equal(thumbs152.kickRememberJpeg152({...payload152,livestream:{...payload152.livestream,channel_id:789}},row152,now152),'');
 assert.equal(thumbs152.kickRememberJpeg152({...payload152,livestream:{...payload152.livestream,start_time:new Date(now152-3600000).toISOString()}},row152,now152),'');
 assert.equal(thumbs152.kickRememberJpeg152(payload152,row152,now152),url152);
 assert.deepEqual(thumbs152.kickVerifiedJpeg152(row152,now152),[url152]);
 assert.ok(thumbs152.rowCandidates('kick',row152).includes(url152),'verified JPEG must survive candidate filtering without sidebar');
 assert.ok(thumbs152.kickDetail(payload152,row152).includes(url152));
 const legacy152='https://images.kick.com/video_thumbnails/a/480.webp';
 const both152={...payload152,livestream:{...payload152.livestream,thumbnail:{url:legacy152}}};
 assert.deepEqual(thumbs152.kickDetail(both152,row152),[legacy152],'legacy detail contract remains unchanged');
 assert.equal(thumbs152.rowCandidates('kick',{...row152,thumbnail:legacy152})[0],url152,'verified JPEG remains first independent candidate');

 assert.deepEqual(thumbs152.kickVerifiedJpeg152({...row152,startedAt:new Date(now152-1000).toISOString()},now152),[]);
 assert.deepEqual(thumbs152.kickVerifiedJpeg152({...row152,stale:true},now152),[]);
 assert.deepEqual(thumbs152.kickVerifiedJpeg152(row152,Date.now()+120001),[]);
 const explicit152={id:'another-live',startedAt:start152,kickChannelId:'987'};
 assert.ok(thumbs152.rowCandidates('kick',explicit152).includes('https://web.kick.com/api/v1/channels/987/thumbnail.jpeg?height=360'));
 assert.deepEqual(thumbs152.kickVerifiedJpeg152({...explicit152,kickChannelId:'https://evil.invalid'},now152),[]);
 assert.ok(!thumbs152.rowCandidates('kick',{...explicit152,kickChannelId:undefined,thumbnail:url152}).includes(url152),'unverified URL not accepted');
 console.log('Verified channel JPEG without sidebar: identity, stale session, TTL and invalid URLs passed');
 const {createKickFrameFallback174,kickFrameKey174,kickFrameCapture174}=require(path.join(dir,'image-relay.cjs'));
 const env=process.env,oldCapture=env.RANKING_KICK_CAPTURE,oldOffline=env.RANKING_OFFLINE_TEST;
 try{delete env.RANKING_KICK_CAPTURE;assert.equal(createKickFrameFallback174().status().enabled,false);delete env.RANKING_OFFLINE_TEST;assert.equal(createKickFrameFallback174().status().enabled,true);env.RANKING_KICK_CAPTURE='0';assert.equal(createKickFrameFallback174().status().enabled,false);}finally{if(oldCapture===undefined)delete env.RANKING_KICK_CAPTURE;else env.RANKING_KICK_CAPTURE=oldCapture;if(oldOffline===undefined)delete env.RANKING_OFFLINE_TEST;else env.RANKING_OFFLINE_TEST=oldOffline;}

 let frameNow=1800000000000,frameCalls=0,resolveFrame;
 const jpeg=Buffer.from([255,216,255,1,2,3,4,5,6,7,8,9,10,11,255,217]);
 const row={id:'test-stream',startedAt:frameNow-10000};
 const other={id:'other',startedAt:row.startedAt};
 const fallback=createKickFrameFallback174({clock:()=>frameNow,enabled:()=>true,capture:()=>{frameCalls++;return new Promise(r=>{resolveFrame=r;});}});
 assert.equal(kickFrameKey174({id:'https://evil.invalid',startedAt:row.startedAt},frameNow),'');
 assert.equal(kickFrameKey174({id:'test-stream',startedAt:frameNow+60000},frameNow),'');
 assert.equal(fallback.get(row),null);assert.equal(fallback.get(other),null);await Promise.resolve();assert.equal(frameCalls,1);
 resolveFrame(jpeg);await new Promise(r=>setImmediate(r));assert.equal(fallback.get(row).jpeg,jpeg);assert.equal(fallback.peek(row).jpeg,jpeg);assert.equal(fallback.peek({...row,startedAt:row.startedAt+1000}),null);assert.equal(fallback.status().success,1);
 assert.equal(fallback.get({...row,startedAt:row.startedAt+1000}),null);
 frameNow+=300001;assert.equal(fallback.get(row),null);await Promise.resolve();resolveFrame(Buffer.from('invalid'));await new Promise(r=>setImmediate(r));assert.equal(fallback.status().failures,1);
 // Fair FIFO fallback: a frequently requested top-ranked channel must not jump ahead.
 let fairNow=1800000000000;const order=[];
 const fair=createKickFrameFallback174({clock:()=>fairNow,enabled:()=>true,capture:async id=>{order.push(id);return jpeg;}});
 const a={id:'first',startedAt:fairNow-10000},b={id:'second',startedAt:a.startedAt},c={id:'third',startedAt:a.startedAt};
 fair.get(a);fair.get(b);fair.get(c);await new Promise(r=>setImmediate(r));
 assert.deepEqual(order,['first']);assert.equal(fair.status().queued,2);
 fairNow+=20000;fair.get(a);await new Promise(r=>setImmediate(r));
 assert.deepEqual(order,['first','second']);assert.equal(fair.peek(a).jpeg,jpeg);assert.equal(fair.peek(b).jpeg,jpeg);
 fairNow+=20000;fair.get(a);await new Promise(r=>setImmediate(r));
 assert.deepEqual(order,['first','second','third']);assert.equal(fair.peek(c).jpeg,jpeg);assert.equal(fair.status().queued,0);
 // Expired requests must not capture a channel that has not been requested again.
 fair.get({id:'old',startedAt:a.startedAt});fairNow+=180001;fair.get(a);await new Promise(r=>setImmediate(r));
 assert.equal(order.includes('old'),false);
 console.log('Fair FIFO and expired-request Kick live-frame regressions passed');
 const disabled=createKickFrameFallback174({enabled:()=>false,capture:()=>{throw Error('disabled spawned');}});
 const failedCapture=createKickFrameFallback174({clock:()=>frameNow,enabled:()=>true,capture:async()=>{throw Error('streamlink-failed');}});
 failedCapture.get(row);await new Promise(r=>setImmediate(r));assert.equal(failedCapture.status().lastError,'streamlink-failed');
 failedCapture.get({id:'test-stream'});assert.equal(failedCapture.status().invalidRows,1);
 assert.doesNotMatch(bundle.files['image-relay.cjs'],/--hls-duration|--webbrowser/);
 assert.equal(disabled.get(row),null);assert.equal(disabled.status().stage,'disabled');
 await assert.rejects(kickFrameCapture174('invalid/url',()=>{throw Error('invalid spawned');}),/invalid-channel/);
 const {respondKickFrame151}=require(path.join(dir,'image-relay.cjs'));
 function response151(){return {headers:{},setHeader(k,v){this.headers[k]=v;},end(body){this.body=body;}};}
 let pending151=response151(),calls151=0;
 respondKickFrame151(pending151,row,{get(r){assert.equal(r,row);calls151++;return null;}});
 assert.equal(calls151,1);assert.equal(pending151.statusCode,503);assert.equal(pending151.headers['Cache-Control'],'no-store');
 const ready151=response151(),captureAt151=Date.now();
 respondKickFrame151(ready151,{id:'test-stream',startedAt:captureAt151-1000},{get(){return {jpeg,at:captureAt151};}});
 assert.equal(ready151.statusCode,200);assert.equal(ready151.headers['Content-Type'],'image/jpeg');assert.equal(ready151.headers['X-Thumbnail-Source'],'kick-live-frame');assert.deepEqual(ready151.body,jpeg);
 console.log('Independent frame response: cache miss is nonblocking; captured JPEG response passed');



 const {createThumbHistory175}=require(path.join(dir,'image-relay.cjs'));
 let histNow=1800000000000;
 const hist=createThumbHistory175({clock:()=>histNow,maxFrames:2,maxAge:300000,maxBytes:1024});
 const histRow={id:'test-stream',startedAt:histNow-120000},nicoRow={id:'lv12345678',startedAt:histRow.startedAt};
 const img=v=>({type:'image/jpeg',body:Buffer.from([255,216,255,v,2,3,4,5,6,7,8,9,10,11,255,217])});
 assert.ok(hist.add('kick',histRow,img(1)));assert.equal(hist.list('kick',histRow).frames[0].elapsed,120);
 assert.equal(hist.add('kick',histRow,img(2)),false);histNow+=60000;
 assert.equal(hist.add('kick',histRow,img(1)),false);assert.ok(hist.add('kick',histRow,img(2)));
 const oldFrame=hist.list('kick',histRow).frames[0].id;
 assert.equal(hist.get('kick',{...histRow,startedAt:histRow.startedAt+1000},oldFrame),null);
 assert.ok(hist.add('niconico',nicoRow,img(3)));assert.equal(hist.get('niconico',nicoRow,oldFrame),null);
 histNow+=60000;assert.ok(hist.add('kick',histRow,img(4)));assert.equal(hist.get('kick',histRow,oldFrame),null);
 assert.equal(hist.list('kick',histRow).frames.length,2);
 histNow+=300001;assert.equal(hist.list('kick',histRow).frames.length,0);


 // Lifecycle regressions: no fast-page resurrection, no future event, exact end boundary.
 const {teamRanks181}=require(path.join(dir,'server.cjs'));
 const {createRankRefreshGuard153,audienceComparison153}=require(path.join(dir,'server.cjs'));
 const guard153=createRankRefreshGuard153(),base153=1800000000000,start153=new Date(base153-600000).toISOString();
 const current153=(offset,source='Kick公式API')=>({at:new Date(base153+offset).toISOString(),source});
 const row153=(id,viewers,extra={})=>({id,startedAt:start153,viewers,...extra});
 const obs153=(rows,offset,source)=>guard153.observations('kick',rows,current153(offset,source),base153+offset,false);
 assert.equal(obs153([row153('a',100)],0)[0].viewers,100);
 const held153=obs153([row153('a',0,{viewerRate:-600,viewerDelta:-100})],10000)[0];
 assert.equal(held153.viewers,100);assert.equal(held153.viewerRate,null);assert.equal(held153.viewerDelta,null);assert.equal(held153.rankViewerObservedAt,base153);
 assert.ok(held153.rankObservationHeld.viewers);
 assert.equal(obs153([row153('a',0)],10000)[0].viewers,100,'same observation cannot confirm zero');
 assert.equal(obs153([row153('a',0)],20000)[0].viewers,0,'second new observation may confirm zero');
 assert.equal(obs153([row153('a',90)],30000)[0].viewers,90);
 assert.equal(obs153([row153('a',null)],40000)[0].viewers,90);
 assert.equal(obs153([row153('a',null,{startedAt:new Date(base153+35000).toISOString()})],40000)[0].viewers,null,'new session never inherits data');
 assert.equal(obs153([row153('a',null)],40000,'backup')[0].viewers,null,'different source not mixed');
 assert.equal(obs153([row153('a',null)],121000)[0].viewers,null,'hold expires');
 const nicoGuard153=createRankRefreshGuard153();
 const nrow153=(v,c,at)=>({id:'lv12345678',startedAt:start153,visitors:v,comments:c,visitorsAt:at,commentsAt:at});
 const nobs153=(r,o)=>nicoGuard153.observations('niconico',[r],current153(o,'公式一覧'),base153+o)[0];
 nobs153(nrow153(500,200,base153),0);
 const nheld153=nobs153(nrow153(0,null,base153+10000),10000);assert.equal(nheld153.visitors,500);assert.equal(nheld153.comments,200);assert.equal(nheld153.visitorsAt,base153);
 const ranked153=(offset,points,chatPoints,used)=>guard153.stabilize('kick',{rows:[{...row153('b',40),momentumScore:points,scoreUsed:used,scoreContributions:{viewers:{points:400},receivedComments:{points:chatPoints}},sourceRank:2},{...row153('c',50),momentumScore:500,scoreUsed:1,scoreContributions:{viewers:{points:500}},sourceRank:1}]},current153(offset),base153+offset);
 assert.equal(ranked153(150000,900,500,2).rows[0].id,'b');
 const protected153=ranked153(160000,400,null,1);assert.equal(protected153.rows[0].id,'b');assert.equal(protected153.rows[0].momentumScore,900);assert.ok(protected153.rows[0].rankScoreHeld);assert.equal(protected153.rows[0].scoreContributions.receivedComments.points,null);
 const recovered153=ranked153(170000,400,0,2);assert.equal(recovered153.rows[0].id,'c','actual observed zero is not suppressed');
 assert.equal(audienceComparison153('kick',{viewers:20,activeUsers:40,activeWindowSeconds:600}).activeAboveViewers,true);
 assert.equal(audienceComparison153('niconico',{nicoConcurrentEstimate:{value:50},activeEstimate:90}).differentWindows,true);
 console.log('Refresh guards: session identity, missing data, confirmed zero, timestamps, score protection and audience distinction passed');

 const eventNow=Date.parse('2026-11-29T10:45:00+09:00');
 const event={key:'202611-giftevent-fixture',metric:'gift',status:'api',scoreScope:'event',checkedAt:new Date(eventNow).toISOString(),rows:[{userId:'1234',rank:2,points:20}]};
 const full=e=>({officialCampaigns142:[e]});
 assert.equal(teamRanks181(full(event),'1234',eventNow).length,1);
 for(const closed of [{end:eventNow},{end:new Date(eventNow).toISOString()},{active:false},{finalConfirmed:true},{period:'ended'},{start:new Date(eventNow+1).toISOString()}]){
  assert.deepEqual(teamRanks181(full({...event,...closed}),'1234',eventNow,[event]),[]);
 }
 const kohaku={...event,key:'202611-kohaku-aka',scoreScope:'annual'};
 const cutoff=Date.parse('2026-11-30T00:00:00+09:00');
 assert.equal(teamRanks181(full(kohaku),'1234',cutoff-1).length,1);
 assert.deepEqual(teamRanks181(full(kohaku),'1234',cutoff,[kohaku]),[]);
 assert.deepEqual(teamRanks181(full({...kohaku,checkedAt:new Date(eventNow-20*86400000).toISOString()}),'1234',eventNow-20*86400000),[]);
 console.log('Gift event lifecycle and stale fast-page resurrection regressions passed');


 // Real file persistence in isolated offline data directory; malformed input never overwrites it.
 const accountServer311=require(path.join(dir,'server.cjs'));
 const accountFile311=path.join(process.env.RANKING_DATA_DIR,'nico-session.txt');
 const fixtureToken311='user_session_fake_fixture123456';
 assert.equal((await accountServer311.localNicoAccountChange311(fixtureToken311)).status,'unverified');
 assert.equal(fs.readFileSync(accountFile311,'utf8').trim(),fixtureToken311);
 assert.equal((await accountServer311.localNicoAccountChange311('not-a-session')).error,'invalid');
 assert.equal(fs.readFileSync(accountFile311,'utf8').trim(),fixtureToken311);
 fs.unlinkSync(accountFile311);
 // Local-only Nico account controls: authentication, same-origin POST and no credential echo.
 const details311=require(path.join(dir,'details.cjs')),key311='a'.repeat(64);
 let saved311=null,checks311=0;
 const monitor311=details311.localMonitor139(()=>null,31995,{key:()=>key311,save:async session=>{saved311=session;return {status:'authenticated',userId:'12345',checkedAt:new Date().toISOString(),session};},check:async()=>{checks311++;return {status:'unverified',userId:'999'};}});
 try{
  await new Promise((resolve,reject)=>{monitor311.once('listening',resolve);monitor311.once('error',reject);});
  const base311='http://127.0.0.1:31995',fake311='user_session_fake_fixture123456';
  const page311=await fetch(base311+'/nico-account');assert.equal(page311.status,200);assert.match(await page311.text(),/ニコニコアカウント管理/);
  const post311=(route,origin=base311,key=key311,body={session:fake311})=>fetch(base311+'/api/nico-account/'+route,{method:'POST',headers:{origin,authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await post311('save','https://example.invalid')).status,403);
  assert.equal((await post311('save',base311,'b'.repeat(64))).status,401);
  assert.equal((await post311('save',base311,key311,{session:'x'.repeat(1100)})).status,400);
  assert.equal(saved311,null);
  assert.equal((await fetch(base311+'/api/nico-account/save')).status,405);
  const response311=await post311('save'),data311=await response311.json();assert.equal(response311.status,200);assert.equal(saved311,fake311);assert.equal(data311.userId,'12345');assert.equal(JSON.stringify(data311).includes(fake311),false);
  const checked311=await (await post311('check')).json();assert.equal(checks311,1);assert.equal(checked311.userId,null);
 }finally{await new Promise(resolve=>monitor311.close(resolve));}

 // Surface individual updater test output rather than only its generic failure message.
 const diagnostic152=require('node:child_process').spawnSync(process.execPath,[path.join(dir,'details-test.cjs')],{cwd:dir,env:process.env,stdio:'inherit',timeout:60000});
 assert.equal(diagnostic152.status,0,'details-test.cjs failed');
 for(const name of u.TESTS){const check=require('node:child_process').spawnSync(process.execPath,[path.join(dir,name)],{env:process.env,encoding:'utf8',timeout:60000});if(check.status!==0){console.error(check.stdout,check.stderr);throw Error('candidate test failed: '+name);}}
 u.testFiles(dir);
 const child=spawn(process.execPath,[path.join(dir,'server.cjs')],{env:{...process.env,RANKING_PORT:'31993',RANKING_MONITOR_PORT:'31994'},stdio:'inherit'});
 try{
  let health;for(let i=0;i<60;i++){try{health=await(await fetch('http://127.0.0.1:31993/health')).json();break;}catch{await new Promise(r=>setTimeout(r,250));}}
  assert.equal(health?.mode,'hybrid-v0.5.173');
  const giftReply=await fetch('http://127.0.0.1:31993/api/kick-gift-ranking');
  assert.equal(giftReply.status,200,'Kick gift API must remain available with profile enrichment');
  const giftRows=await giftReply.json();
  assert.equal(giftRows.schema,1);
  assert.ok(['ok','saved','unavailable'].includes(giftRows.status));
  assert.ok(Array.isArray(giftRows.rows));
  assert.equal(giftRows.rows.length,0,'offline test must not fabricate gift receipts');

  const publicAccount311=await fetch('http://127.0.0.1:31993/api/nico-account/save',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});assert.ok(!publicAccount311.ok,'public ranking listener must not accept account changes');
  const event=await(await fetch('http://127.0.0.1:31993/api/kick-events')).json();assert.equal(event.live.status,'unavailable');assert.equal(event.upcoming.status,'unavailable');const frames=await(await fetch('http://127.0.0.1:31993/api/kick-frame-status')).json();assert.equal(frames.enabled,false);assert.equal(frames.stage,'disabled');
  const unknownFrame151=await fetch('http://127.0.0.1:31993/api/kick-live-frame?id=unknown');assert.equal(unknownFrame151.status,404);
  const broadcast=await(await fetch('http://127.0.0.1:31993/broadcast')).text();assert.match(broadcast,/LIVE 順位速報/);assert.match(broadcast,/translateY/);assert.match(broadcast,/prefers-reduced-motion/);for(const m of broadcast.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);if(process.env.RANKING_V173_BROADCAST)fs.writeFileSync(process.env.RANKING_V173_BROADCAST,broadcast);
  const empty171=await(await fetch('http://127.0.0.1:31993/api/broadcast-rank?kind=kick')).json();assert.ok(['stale','ok'].includes(empty171.status));assert.deepEqual(empty171.rows,[]);
  const hist171=await(await fetch('http://127.0.0.1:31993/api/broadcast-history?kind=kick&person=fixture')).json();assert.equal(hist171.status,'ok');assert.deepEqual(hist171.rows,[]);
  const noWrite171=await fetch('http://127.0.0.1:31993/api/broadcast-history',{method:'POST'});assert.equal(noWrite171.status,405);
  const html=await(await fetch('http://127.0.0.1:31993/dashboard')).text();assert.match(html,/id="kohaku-only169" hidden/);assert.match(html,/id="event-selected169"/);assert.match(html,/function gnEndedGift169\(/);assert.match(html,/gnEndedGift169\(frag,data.eventNews,results\)/);assert.ok(!html.includes('results.append(title,grid);frag.append(results);'),'Kohaku must not be a separate top-level results panel');assert.match(html,/function eventSelected169\(/);assert.match(html,/eventSelected169\(panel,catalogLast142/);assert.ok(!html.includes('gnErrorExport191(root);'),'public error export must not be called');assert.match(html,/function gnErrorLog191\(area,error\)/,'internal diagnostics must remain');assert.match(html,/\/api\/kick-live-frame\?platform=kick/);assert.match(html,/img\.replaceWith\(p\.img\)/);assert.match(html,/kick-events143-script/);assert.match(html,/kick-event-poster321/);assert.match(html,/japaneseLanguage===true/);assert.match(html,/kick-scope316/);assert.match(html,/japanDomestic===true/);assert.match(html,/typeof old.moveBefore/);assert.match(html,/const home=!!document.querySelector\('button\[data-mode\]'\)/);assert.match(html,/id="kick-extra172"/);assert.match(html,/thumb-timeline175-script/);const missing=await fetch('http://127.0.0.1:31993/api/thumb-history?platform=kick&id=test-stream');assert.equal(missing.status,404);assert.match(html,/kick-gift-rank143/);assert.match(html,/kick-gift-person320/);assert.match(html,/nicoConcurrentFresh319/);assert.match(html,/function kickCardGiftMatch317/);assert.match(html,/kickGiftCard317/);assert.match(html,/kick-gift-news144/);for(const m of html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);


  const giftScript170=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]).find(s=>s.includes('function gnEventNews188'));
  assert.ok(giftScript170,'gift ranking script must exist');assert.match(giftScript170,/function gnEndedGift169\(/,'ended gift helper must be declared in the same script as the event board');
  assert.match(html,/id="rank-redesign173"/);assert.match(html,/rank-tv-launch173/);assert.ok(html.includes("localStorage.getItem(key)==='card'?'card':'list'"));assert.match(html,/横型・コンパクト/);assert.match(html,/縦型・情報たっぷり/);
  if(process.env.RANKING_V173_DASHBOARD)fs.writeFileSync(process.env.RANKING_V173_DASHBOARD,html);
  assert.match(html,/kick-event-members155/);assert.match(html,/開催中・イベントタグ一致/);assert.match(html,/更新待ち・前回取得速報/);
  const startResponse155=await(await fetch('http://127.0.0.1:31993/api/rankings')).json();assert.ok(startResponse155.liveStartNews266?.kick);assert.ok(startResponse155.liveStartNews266?.niconico);
  assert.match(html,/nico-profile157-style/);assert.match(html,/renderKickFollowers161\(kind,r,body\)/);assert.match(html,/e.titleJa161\|\|e.title/);assert.doesNotMatch(html,/ユーザーチャンネルなし/);assert.match(html,/id="kick-extra172" hidden/);assert.match(html,/kickScope160/);assert.match(html,/renderNicoProfile157\(kind,r,body\)/);assert.match(html,/フォロワー /);
  assert.match(html,/kick-preview-frame156/);assert.doesNotMatch(html,/player\.kick\.com/);
  assert.match(html,/d\.frames\.length>120/);assert.match(html,/枚数上限なし/);assert.match(html,/以前の120枚/);assert.match(html,/最新へ/);
  assert.match(html,/repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(html,/配信を開く/);
  const start156=html.indexOf('let activeKickPlayer154=null'),end156=html.indexOf('function kickSavedFrame154',start156);
  assert.ok(start156>=0&&end156>start156);
  const timers156=new Map(),events156={},images156=[],doc156={hidden:false,documentElement:{dataset:{}},addEventListener(k,v){events156[k]=v;},createElement(tag){assert.equal(tag,'img');const im={style:{},naturalWidth:320,remove(){if(this.parent)this.parent.overlay=null;},removeAttribute(){}};images156.push(im);return im;}};
  let serial156=0;
  const ctrl156=new Function('document','window','MutationObserver','setTimeout','clearTimeout',html.slice(start156,end156)+';return {bind:bindKickPreview153,stop:stopKickPlayer154};')(doc156,{addEventListener(){}},class{observe(){}disconnect(){}},fn=>{timers156.set(++serial156,fn);return serial156;},id=>timers156.delete(id));
  const box156=()=>({dataset:{},listeners:{},isConnected:true,matches:()=>true,addEventListener(k,v){this.listeners[k]=v;},append(im){this.overlay=im;im.parent=this;}});
  const tick156=()=>{const [id,fn]=timers156.entries().next().value;timers156.delete(id);fn();};
  const a156=box156(),b156=box156(),row156={id:'fixture',startedAt:new Date(Date.now()-60000).toISOString()};
  ctrl156.bind('kick',row156,a156);ctrl156.bind('kick',{...row156,id:'other'},b156);
  assert.equal(images156.length,0);
  a156.listeners.pointerenter({pointerType:'mouse'});tick156();assert.match(images156.at(-1).src,/\/api\/kick-live-frame/);assert.equal(a156.overlay,undefined);
  images156.at(-1).onload();assert.ok(a156.overlay);const first156=a156.overlay;
  tick156();images156.at(-1).onerror();assert.equal(a156.overlay,first156,'failed refresh retains successful image');
  b156.listeners.pointerenter({pointerType:'mouse'});assert.equal(a156.overlay,null);tick156();images156.at(-1).onload();assert.ok(b156.overlay);
  b156.listeners.pointerleave();assert.equal(b156.overlay,null);
  a156.listeners.pointerenter({pointerType:'mouse'});tick156();images156.at(-1).onload();ctrl156.bind('kick',{...row156,startedAt:new Date(Date.now()-30000).toISOString()},a156);assert.equal(a156.overlay,null);
  assert.match(html,/thumb-timeline175-script/);assert.match(html,/配信経過/);
  console.log('Kick hover: only verified successful images, failure retention, session change, no broken iframe; 120-frame timeline passed');

  assert.match(html,/rank-observation-preview-script/);
  assert.match(html,/rankObservationPreview\?\.paintHome\(d,panels\)/);
  const observationScript=html.match(/<script id="rank-observation-preview-script">([\s\S]*?)<\/script>/)[1];
  const publicObservation=fs.readFileSync('rankings/index.html','utf8').match(/<script id="rank-observation-preview-script">([\s\S]*?)<\/script>/)[1];
  const core=s=>s.slice(s.indexOf('function observation('),s.indexOf('function paintHome(')).replace(/\r\n/g,'\n');assert.equal(core(observationScript),core(publicObservation),'public/home observation core parity');
  const window={},document={createElement:()=>({dataset:{},setAttribute(){},replaceChildren(...nodes){this.children=nodes;}})};
  new Function('window','document',observationScript)(window,document);
  const obsNow=1800000000000,iso=new Date(obsNow).toISOString();
  const kr={id:'test-stream',sampledAt:iso,chatWindowSeconds:10,chatPartial:false,chatCounts:{10:0},activeSampledAt:obsNow,activePartial:false,activeWindowSeconds:600,activeUsers:8};
  let box;const body={dataset:{},querySelector:()=>box,append(n){box=n;}},card={dataset:{rankId:kr.id},querySelector:()=>body};
  const panels=new Map([['kick',{ol:{children:[card]}}]]);
  const snapshot={kick:[kr],kickFetchedAt:iso,kickStale:false};
  window.rankObservationPreview.paintHome(snapshot,panels,obsNow);
  assert.match(box.children[1].textContent,/0件/);assert.match(box.children[1].textContent,/8人/);
  window.rankObservationPreview.paintHome({...snapshot,kickStale:true},panels,obsNow);
  assert.match(box.children[1].textContent,/取得待ち/);
  console.log('Home/public observation preview parity and stale-data guard passed');


  const scrollScript=html.match(/<script id="rank-scroll307-script">([\s\S]*?)<\/script>/)[1];
  assert.equal(scrollScript.replace(/\r\n/g,'\n'),fs.readFileSync('rankings/index.html','utf8').match(/<script id="rank-scroll307-script">([\s\S]*?)<\/script>/)[1].replace(/\r\n/g,'\n'));
  const scrollWindow={};new Function('window',scrollScript)(scrollWindow);
  const root={querySelectorAll:()=>[list]};
  const section={dataset:{gnSection272:'changes'},parentElement:root};
  let list;
  function makeList(pos,keys){
   const n={dataset:{},parentElement:section,className:'gn-scroll185',scrollTop:pos,clientHeight:142,scrollHeight:keys.length*40,getAttribute:()=> '順位変動速報',getBoundingClientRect:()=>({top:0})};
   n.children=keys.map((key,i)=>({dataset:{gnKey185:key},getBoundingClientRect:()=>({top:i*40-n.scrollTop,bottom:(i+1)*40-n.scrollTop})}));return n;
  }
  list=makeList(100,['a','b','c','d','e','f','g','h']);
  const saved=scrollWindow.rankScroll307.capture(root);
  list=makeList(0,['x','a','b','c','d','e','f','g','h']);scrollWindow.rankScroll307.restore(root,saved);assert.equal(list.scrollTop,140,'preserve visible row after insertion');
  list=makeList(0,['x','y','z','d','e','f','g','h']);scrollWindow.rankScroll307.restore(root,saved);assert.equal(list.scrollTop,100,'fallback when anchor disappears');
  list=makeList(0,['x','y','z','d']);scrollWindow.rankScroll307.restore(root,saved);assert.equal(list.scrollTop,18,'clamp when rows shrink');
  section.dataset.gnSection272='other';list.scrollTop=0;scrollWindow.rankScroll307.restore(root,saved);assert.equal(list.scrollTop,0,'do not apply to another section');
  assert.match(html,/rankScroll307\?\.capture\(root\)/);
  assert.match(html,/rankScroll307\?\.restore\(root,saved307\)/);
  console.log('Gift news scroll: shared helper, insertion, removal, clamping and section isolation passed');

 }finally{child.kill();}

 const actual162=require(path.join(dir,'server.cjs'));
 const giftKey162='202701-giftevent-fixture',adKey162='202701-nicoadevent-fixture';
 const url162=k=>'https://koken.nicovideo.jp/campaign/event/'+k;
 const html162='<html><body><a href="'+url162(giftKey162)+'">新春ギフトイベント</a><a href="'+url162(adKey162)+'">新春ニコニ広告イベント</a><a href="https://evil.example/campaign/event/202701-giftevent-fake">偽イベント</a><a href="https://koken.nicovideo.jp/campaign/play/free_202701-giftevent-fixture">福引</a></body></html>';
 const parse162=(raw,url)=>actual162.nicoAutoParse162(raw,url);
 const candidates162=parse162(html162,'https://site.live.nicovideo.jp/event.html');
 assert.ok(candidates162.some(x=>x.key===giftKey162));
 assert.ok(candidates162.some(x=>x.key===adKey162));
 let clock162=Date.parse('2027-01-01T00:00:00+09:00'),calls162=0,blocked162=false;
 const catalog162=d.createNicoAutoCatalog162({clock:()=>clock162});
 const read162=async()=>{calls162++;if(blocked162)throw Error('HTTP 429');return html162;};
 assert.equal(await catalog162.run(read162,parse162,[]),true);assert.equal(calls162,2);
 assert.deepEqual(catalog162.catalog().map(x=>[x.key,x.metric]),[[giftKey162,'gift'],[adKey162,'advertising']]);
 assert.equal(await catalog162.run(read162,parse162,[]),false);assert.equal(calls162,2);
 clock162+=600001;blocked162=true;await catalog162.run(read162,parse162,[]);assert.equal(calls162,3);
 assert.equal(catalog162.catalog().length,2);clock162+=86400001;assert.equal(catalog162.catalog().length,0);
 assert.equal(d.nicoAutoCandidate162({type:'campaign',key:giftKey162,url:'https://evil.example/campaign/event/'+giftKey162},clock162),null);
 assert.equal(d.nicoAutoCandidate162({type:'free-gift',key:giftKey162,url:url162(giftKey162)},clock162),null);
 await d.nicoAutoCatalog162.run(async()=>html162,parse162,actual162.eventCatalog142());
 assert.ok(actual162.eventCatalog142().some(e=>e.key===giftKey162&&e.automatic162===true));
 const row162={id:'lv123456789',userId:'123',title:'fixture'};
 const data162=await actual162.collectAudition143(giftKey162,async url=>{assert.ok(url.startsWith('https://audition.nicovideo.jp/capi/v1/auditions/'+giftKey162+'/rankings?'));return JSON.stringify({meta:{status:200},data:{total_count:1,entry_items:[{item_type:'user',status:'enable',item_id:123,name:'fixture',rank:1,total_score:100}]}});});
 const imported162=actual162.officialImport142({schema:1,events:[data162]},[row162],Date.now());
 const found162=imported162.events.find(e=>e.key===giftKey162);
 assert.equal(found162.status,'api');assert.equal(found162.rows[0].points,100);assert.equal(found162.periodUnknown,true);assert.equal(found162.active,null);assert.ok(row162.officialCampaigns142.some(e=>e.key===giftKey162));

 assert.ok(!candidates162.some(x=>x.key==='202701-giftevent-fake'));
 const hostile162='<a href="https://evil.example/campaign/event/202701-giftevent-fake">fake</a><script type="application/json">{"url":"https://evil.example/campaign/event/202701-giftevent-fake"}</script>';
 assert.equal(parse162(hostile162,'https://koken.nicovideo.jp/campaign').length,0);
 const adData162=await actual162.collectAudition143(adKey162,async url=>{assert.ok(url.startsWith('https://audition.nicovideo.jp/capi/v1/auditions/'+adKey162+'/rankings?'));return JSON.stringify({meta:{status:200},data:{total_count:1,entry_items:[{item_type:'user',status:'enable',item_id:123,name:'fixture',rank:1,total_score:400}]}});});
 const time162=Date.now(),first162=actual162.officialImport142({schema:1,events:[data162,adData162]},[row162],time162);
 const state162={samples:new Map(),changes:[]},snapshot162={officialCampaigns142:first162.events};
 const feed162=actual162.eventRankNews188(snapshot162,[],time162,state162);
 assert.ok(feed162.standings.some(x=>x.key===giftKey162&&x.metric==='gift'));
 assert.ok(feed162.standings.some(x=>x.key===adKey162&&x.metric==='advertising'));
 assert.equal(feed162.changes.length,0);
 const rankLinks162=actual162.teamRanks181(snapshot162,'123',time162);
 assert.ok(rankLinks162.some(x=>x.key===giftKey162));assert.ok(!rankLinks162.some(x=>x.key===adKey162));
 const newer162=[data162,adData162].map(x=>({...x,checkedAt:new Date(time162+1000).toISOString(),rows:x.rows.map(r=>({...r,points:r.points+50}))}));
 const second162=actual162.officialImport142({schema:1,events:newer162},[row162],time162+1000);
 const changed162=actual162.eventRankNews188({officialCampaigns142:second162.events},[],time162+1000,state162);
 for(const k of [giftKey162,adKey162])assert.ok(changed162.changes.some(x=>x.key===k&&x.deltaPoints===50&&x.previousRank===x.rank));
 const archiveDir162=fs.mkdtempSync(path.join(os.tmpdir(),'nico-auto-history-'));
 const history162=d.eventArchive287(changed162,time162+1000,archiveDir162);
 assert.equal(history162.historySaved,true);
 assert.ok(JSON.parse(fs.readFileSync(path.join(archiveDir162,'nico-event-news-history-v1.json'),'utf8')).rows.some(x=>x.key===adKey162&&x.metric==='advertising'));
 assert.equal(d.eventArchive287(changed162,time162+1000,archiveDir162).history.length,2);
 const el162=(tag,cls,label)=>({tag,cls,label,dataset:{},children:[],append(...x){this.children.push(...x);}});
 const paint162=new Function('gn180','gnScroll185','gnPeriodLabel165','return ('+d.gnAutoPending162.toString()+')')(el162,x=>x,d.gnPeriodLabel165);
 const pinned165=actual162.eventCatalog142().filter(e=>e.key==='202612-giftevent-banner_model');
 assert.equal(pinned165.length,1);assert.equal(pinned165[0].priority165,true);assert.equal(pinned165[0].metric,'gift');assert.equal(pinned165[0].articleUrl163,d.NICO_BLOG_SEED163);
 const official165=await actual162.collectAudition143(pinned165[0].key,async url=>{assert.equal(url,pinned165[0].rankingUrl165);return JSON.stringify({meta:{status:200},data:{total_count:1,entry_items:[{item_type:'user',status:'enable',item_id:123,name:'fixture',rank:1,total_score:900}]}});});
 const board165=actual162.officialImport142({schema:1,events:[official165]},[row162],Date.now());
 assert.ok(board165.events.some(e=>e.key===pinned165[0].key&&e.rows[0]?.points===900));
 const notice165=el162('div');paint162(notice165,{catalog162:pinned165,standings:[]},'gift');assert.equal(notice165.children.length,1);
 const catalogUI162=actual162.eventCatalog142().filter(e=>e.automatic162&&!e.priority165),giftList162=el162('div'),adList162=el162('div');
 paint162(giftList162,{catalog162:catalogUI162,standings:[]},'gift');paint162(adList162,{catalog162:catalogUI162,standings:[]},'advertising');
 assert.deepEqual(giftList162.children.map(x=>x.dataset.gnKey185),['group:'+giftKey162]);
 assert.deepEqual(adList162.children.map(x=>x.dataset.gnKey185),['group:'+adKey162]);
 const noDuplicate162=el162('div');paint162(noDuplicate162,{catalog162:catalogUI162,standings:feed162.standings},'gift');assert.equal(noDuplicate162.children.length,0);
 console.log('Automatic gift/ad board placeholders, official point KEEP notifications, gift-only membership, saved history and deduplication passed');
 console.log('Nico automatic discovery: official links, gift/ad classification, throttle, stale expiry, API ranking integration and unknown period passed');

 const seed163='https://blog.nicovideo.jp/niconews/16691',other163='https://blog.nicovideo.jp/niconews/16692';
 const key163='202612-giftevent-blog-fixture',ad163='202612-nicoadevent-blog-fixture';
 const article163='<h1>模擬ギフトイベント</h1><iframe src="https://audition.nicovideo.jp/embedded/ranking?key='+key163+'&amp;fixed_result=false"></iframe><a href="https://evil.example/embedded/ranking?key=202612-giftevent-fake">fake</a><iframe src="https://audition.nicovideo.jp/embedded/ranking?key=202612-giftevent-final&amp;fixed_result=true"></iframe>';
 const list163='<a href="'+other163+'">新しいニコニ広告イベント</a><a href="https://evil.example/niconews/16693">ギフトイベント</a>';
 const articleAd163='<h1>模擬ニコニ広告</h1><a href="https://audition.nicovideo.jp/capi/v1/auditions/'+ad163+'/rankings">ランキング</a>';
 assert.equal(d.NICO_BLOG_SEED163,seed163);
 assert.deepEqual(d.nicoBlogLinks163(list163,'https://site.live.nicovideo.jp/event.html'),[other163]);
 assert.equal(d.nicoBlogUrl163('https://blog.nicovideo.jp.evil.test/niconews/16691'),null);
 assert.equal(d.nicoBlogUrl163(seed163+'.html?ref=x'),seed163);
 assert.deepEqual(d.nicoBlogCampaigns163(article163,seed163).map(x=>x.key),[key163]);
 let now163=Date.now(),calls163=[];
 const catalog163=d.createNicoAutoCatalog162({clock:()=>now163,articles:true});
 const read163=async url=>{calls163.push(url);return url===seed163?article163:url===other163?articleAd163:list163;};
 await catalog163.run(read163,parse162,[]);
 assert.equal(calls163[0],seed163);
 assert.deepEqual(catalog163.catalog().map(x=>[x.key,x.metric,x.articleUrl163]),[[key163,'gift',seed163],[ad163,'advertising',other163]]);
 assert.equal(await catalog163.run(read163,parse162,[]),false);
 now163+=600001;await catalog163.run(async url=>{if(url===seed163)throw Error('HTTP 429');return list163;},parse162,[]);
 assert.equal(catalog163.catalog().length,2);
 assert.ok(d.nicoBlogCampaigns163('<a href="https://koken.nicovideo.jp/campaign/event/'+key163+'">こちら</a>',seed163,parse162('<a href="https://koken.nicovideo.jp/campaign/event/'+key163+'">こちら</a>',seed163)).some(x=>x.key===key163));
 console.log('Official blog seed, linked article crawl, embedded/API ranking identity, fake/final rejection and retention passed');

 const ts164=s=>Date.parse(s+'+09:00'),start164=ts164('2026-12-10T12:00:00'),end164=ts164('2026-12-20T23:59:00'),entry164=ts164('2026-12-01T12:00:00');
 const periods164='開催期間：2026年12月10日 12:00 ～ 2026年12月20日 23:59\n事前エントリー受付期間：2026年12月1日 12:00 ～ 2026年12月10日 12:00';
 assert.equal(d.nicoPhase164(periods164,entry164-1).phase,'upcoming');
 assert.equal(d.nicoPhase164(periods164,entry164).phase,'entry');
 assert.equal(d.nicoPhase164(periods164,start164).phase,'active');
 assert.equal(d.nicoPhase164(periods164,end164).phase,'ended');
 for(const [label,phase] of [['開催中','active'],['開催予定','upcoming'],['事前エントリー受付中','entry'],['終了','ended']])assert.equal(d.nicoPhase164(label,start164).phase,phase);
 assert.equal(d.nicoPhase164('開催中\n終了',start164).phase,'unknown');
 assert.equal(d.nicoPhase164('開催中\n'+periods164,entry164).phase,'unknown');
 assert.equal(d.nicoPhase164('公開日：2026年12月10日 12:00',start164).phase,'unknown');
 assert.equal(d.nicoPhase164('開催期間：2026年2月30日 12:00 ～ 2026年3月20日 12:00',start164).phase,'unknown');
 const list164='<ul>'+[['16691','開催中'],['16692','開催予定'],['16693','事前エントリー受付中'],['16694','終了']].map(([id,label])=>'<li><a href="https://blog.nicovideo.jp/niconews/'+id+'">イベント'+id+'</a><p>'+label+'</p></li>').join('')+'</ul><li><a href="https://evil.example/niconews/16695">偽</a><p>開催中</p></li>';
 const rows164=d.nicoListCards164(list164,start164);assert.deepEqual(rows164.map(r=>r.phase),['active','upcoming','entry','ended']);
 assert.equal(d.nicoPhaseView164([{...rows164[0],checkedAt:start164}],start164+86400001)[0].phase,'unknown');
 assert.equal(d.nicoPhaseView164([{...d.nicoPhase164(periods164,start164-1),checkedAt:start164-1}],start164)[0].phase,'active');
 const pendingSeed164=d.createNicoAutoCatalog162({clock:()=>start164,articles:true});
 assert.equal(pendingSeed164.phases()[0].url,seed163);assert.equal(pendingSeed164.phases()[0].phase,'unknown');
 await pendingSeed164.run(async()=>{throw Error('HTTP 503');},parse162,[]);
 assert.equal(pendingSeed164.phases()[0].url,seed163);assert.equal(pendingSeed164.catalog().length,0);
 const cat164=d.createNicoAutoCatalog162({clock:()=>start164,articles:true});
 await cat164.run(async url=>url==='https://site.live.nicovideo.jp/event.html'?list164:url===seed163?'<h1>模擬イベント</h1><p>開催中</p>':url===other163?'<h1>模擬イベント2</h1><p>開催予定</p>':'',parse162,[]);
 assert.deepEqual(cat164.phases().map(r=>r.phase).sort(),['active','ended','entry','upcoming'].sort());
 const pending164=el162('div');paint162(pending164,{catalog162:catalogUI162.map(e=>({...e,lifecycle164:'upcoming'})),standings:[]},'gift');assert.equal(pending164.children.length,0);
 const offline164=process.env.RANKING_OFFLINE_TEST;delete process.env.RANKING_OFFLINE_TEST;
 try{
  const fake164=async()=>({ok:true,text:async()=>JSON.stringify({response:JSON.stringify({lines:['開催中']})})});
  assert.equal(await d.nicoAiPhase164('開催予定',start164,fake164,'fixture'),null);
  assert.equal(await d.nicoAiPhase164('開催中\n終了',start164,fake164,'fixture'),null);
  assert.equal((await d.nicoAiPhase164('開催中',start164,fake164,'fixture')).phase,'active');
 }finally{process.env.RANKING_OFFLINE_TEST=offline164;}
 console.log('Official lifecycle four phases, JST boundaries, conflicting/invalid dates, per-card isolation, stale state and AI evidence validation passed');
 const range165=d.nicoPhase164('【イベント開催期間】\n2026年12月10日（木）12時00分 ～ 12月20日（日）23時59分59秒',start164);
 assert.equal(range165.phase,'active');assert.equal(range165.start,start164);assert.equal(range165.end,end164+59000);
 const yearless165=d.nicoPhase164('イベント期間：11月30日（月）12:00～12月13日（日）23:59',ts164('2026-12-06T12:00:00'),2026);
 assert.equal(yearless165.phase,'active');assert.equal(yearless165.start,ts164('2026-11-30T12:00:00'));
 assert.equal(d.nicoPhase164('イベント期間：11月30日12:00～12月13日23:59',start164).start,null);
 assert.equal(d.nicoPhase164('開催期間：2026年12月30日12:00～1月3日23:59',start164).end,ts164('2027-01-03T23:59:00'));
 assert.equal(d.nicoPhase164('開催期間：2026年12月10日12:00～12月20日23:59\n開催期間：2026年12月11日12:00～12月21日23:59',start164).start,null);
 const cardState165={phase:'active',label:'開催中',start:null,end:null,evidence:'公式一覧',checkedAt:start164};
 assert.equal(d.nicoChoosePeriod165(cardState165,range165).start,start164);
 assert.equal(d.nicoChoosePeriod165(range165,{...range165,end:range165.end+1000}).phase,'unknown');
 assert.match(d.gnPeriodLabel165({lifecycle164:'active',lifecycleLabel164:'開催中'}),/開催中/);
 assert.match(d.gnPeriodLabel165({lifecycle164:'active',lifecycleLabel164:'開催中',start:start164,end:end164}),/2026/);
 assert.match(d.gnPeriodLabel165({}),/公式開催日時取得待ち/);
 console.log('v165 Japanese times, omitted years, cross-year ranges, conflicting dates and independent ranking wait display passed');
 const make169=tag=>({tag,hidden:false,dataset:{},children:[],append(...v){this.children.push(...v);},replaceChildren(){this.children=[];}});
 const hdr169=make169('div'),shortcut169=make169('div'),panel169={querySelector(id){return id==='#kohaku-only169'?shortcut169:hdr169;}};
 const realDoc169=global.document;global.document={createElement:make169};
 try{
  const g169={key:d.NICO_PRIORITY_KEY165,title:d.nicoPriority165().title,lifecycle164:'active',lifecycleLabel164:'開催中',entryOpen166:true,start:start164,end:end164,status:'api'};
  d.eventSelected169(panel169,g169,g169.key,'official');assert.equal(shortcut169.hidden,true);assert.equal(hdr169.hidden,false);assert.equal(hdr169.children[0].textContent,g169.title);assert.match(hdr169.children[1].textContent,/開催中.*エントリー受付中/);assert.match(hdr169.children[2].textContent,/2026/);
  d.eventSelected169(panel169,{...g169,key:'202611-kohaku-aka',title:'紅白'},'202611-kohaku-aka','official');assert.equal(shortcut169.hidden,false);assert.equal(hdr169.children[0].textContent,'紅白');
  d.eventSelected169(panel169,{...g169,start:null,end:null},g169.key,'official');assert.equal(shortcut169.hidden,true);assert.match(hdr169.children[2].textContent,/公式情報取得待ち/);
  d.eventSelected169(panel169,null,'','official');assert.equal(hdr169.hidden,true);
 }finally{global.document=realDoc169;}
 const r169=await d.readNicoEventHtml169('https://site.live.nicovideo.jp/event.html',async(url,opts)=>{assert.equal(opts.redirect,'error');return new Response('<html>fixture</html>',{headers:{'content-type':'text/html'}});});assert.equal(r169,'<html>fixture</html>');
 await assert.rejects(()=>d.readNicoEventHtml169('https://evil.example/event.html',async()=>{throw Error('must not fetch');}),/event URL/);
 const isolate169=d.createNicoAutoCatalog162({clock:()=>start164,articles:true});
 await isolate169.run(async url=>url===seed163?Promise.reject(Error('HTTP 403')):url==='https://site.live.nicovideo.jp/event.html'?list164:'',()=>{throw Error('ranking link parse failure');},[]);
 assert.equal(isolate169.phases().find(r=>r.url===seed163).phase,'active');
 console.log('v165 selected event header, scoped Kohaku controls, known status with unavailable dates, official source isolation passed');
 const check166=Date.parse('2026-12-06T05:45:00+09:00');
 for(const key of ['202612-giftevent-banner_model','202611-giftevent-ccvtuber','202611-nicoadevent-christmasbanner','202611-nicoadevent-osechi'])assert.equal(d.nicoSavedEvidence166(key,check166).phase,'active');
 assert.equal(d.nicoSavedEvidence166('202611-giftevent-demae31',check166).phase,'ended');
 assert.equal(d.nicoSavedEvidence166('202611-nicoadevent-osechi',Date.parse('2026-12-07T00:00:00+09:00')).phase,'ended');
 assert.equal(d.nicoSavedEvidence166('202612-giftevent-banner_model',check166+86400000),null);
 assert.equal(d.nicoSavedEvidence166('202611-giftevent-ccvtuber',check166).end,null);
 const christ166=d.nicoSavedEvidence166('202611-nicoadevent-christmasbanner',check166);
 assert.equal(christ166.start,Date.parse('2026-11-30T12:00:00+09:00'));
 assert.equal(christ166.end,Date.parse('2026-12-13T23:59:00+09:00'));
 assert.match(d.gnPeriodLabel165({start:christ166.start,end:christ166.end,lifecycle164:'active',lifecycleLabel164:'開催中'}),/開催中.*2026/);
 const merged166=d.nicoResolvedEvidence166('202611-nicoadevent-christmasbanner',null,{phase:'active',label:'開催中',start:null,end:null,evidence:'公式一覧'},check166);
 assert.equal(merged166.start,christ166.start);
 const phase166=d.nicoLifecycleFeed166([{key:'202611-nicoadevent-christmasbanner',url:christ166.url,articleUrl163:'https://blog.nicovideo.jp/niconews/16700',title:'クリスマス',lifecycle164:'active',lifecycleLabel164:'開催中',start:christ166.start,end:christ166.end,lifecycleSource166:'保存済み公式告知'}],[]);
 assert.equal(phase166[0].phase,'active');assert.equal(phase166[0].end,christ166.end);
 assert.equal(d.nicoResolvedEvidence166('202611-nicoadevent-christmasbanner',{phase:'unknown',evidence:'公式開催日時が不一致'},null,check166).phase,'unknown');
 console.log('v166 official snapshot evidence, expiry, ended removal and ranking period propagation fixtures passed');




 // Reduced fixture of supplied real official event-list DOM, without tracking scripts or personal data.
 const actualList166=[['16648','open',false],['16877','entry',false],['16691','open',true],['16653','entry',false],['16537','entry',false],['16700','open',true],['14096','open',true],['15832','open',true],['16079','entry',false],['16196','ended',false],['14742','open',false],['14961','ended',false],['202611-giftevent-demae31','ended',false],['15104','ended',false],['15102','ended',false],['15133','ended',false],['14605','ended',false],['11579','ended',false],['14167','ended',false],['13747','ended',false],['13760','ended',false]];
 const label166={open:'開催中',entry:'事前エントリー受付中',preparing:'開催予定',ended:'終了'};
 const title166='1月のイベントバナーモデルになれる！ニコ生バナーモデルオーディション 30.000スコア達成でグッズプレゼント！';
 const card166=([id,status,entry],hidden=false)=>'<li class="event-EventList_Item" data-status="'+status+'"'+(hidden?' hidden=""':'')+'><a class="event-Card" href="'+(/^\d+$/.test(id)?'https://blog.nicovideo.jp/niconews/':'https://koken.nicovideo.jp/campaign/event/')+id+'"><span class="event-Card_Image"><img alt="event"></span><span class="event-Card_Name"><span class="Label" data-status="'+status+'" data-label="status">'+label166[status]+'</span> <span class="Label" data-status="entry" data-label="entry" style="'+(entry?'':'display:none;')+'">エントリー受付中</span> <span class="event-Card_Title">'+(id==='16691'?title166:'イベント'+id)+'</span></span></a></li>';
 const real166='<ul id="event-list">'+actualList166.map((r,i)=>card166(r,i>=12)).join('')+'</ul><template id="event-card-template">'+card166(['123456','open',true])+'</template>';
 const structured166=d.nicoListCards164(real166,start164);
 assert.equal(structured166.length,21);
 for(const [phase,count] of [['active',6],['entry',4],['upcoming',0],['ended',11]])assert.equal(structured166.filter(r=>r.phase===phase).length,count);
 const banner166=structured166.find(r=>r.url===seed163);assert.equal(banner166.title,title166);assert.equal(banner166.phase,'active');assert.equal(banner166.entryOpen166,true);
 assert.equal(structured166.find(r=>r.url.endsWith('/16648')).entryOpen166,false);
 assert.equal(d.nicoListCards164(card166(['99999','preparing',false]),start164)[0].phase,'upcoming');
 assert.equal(d.nicoListCards164(card166(['99999','open',true]).replace('data-status="open" data-label="status"','data-status="ended" data-label="status"'),start164)[0].phase,'unknown');
 assert.equal(d.nicoPriority165().title,title166);
 const cat166=d.createNicoAutoCatalog162({clock:()=>start164,articles:true});
 await cat166.run(async url=>url==='https://site.live.nicovideo.jp/event.html'?real166:'',parse162,[]);
 assert.equal(cat166.phases().find(r=>r.url===seed163).phase,'active');
 console.log('Supplied official DOM: 21 event cards, 6 active, 4 entry, 11 ended, hidden rows, template exclusion and exact banner title passed');
 let listTime167=Date.parse('2026-12-06T05:45:00+09:00'),diskList167=null;
 const store167={read:()=>diskList167,write:v=>{diskList167=JSON.parse(JSON.stringify(v));}};
 const officialList167=d.createNicoList167({clock:()=>listTime167,store:store167});
 const savedList167=officialList167.view();assert.equal(savedList167.rows.length,21);assert.equal(savedList167.rows.filter(r=>r.phase==='entry').length,4);assert.equal(savedList167.rows.filter(r=>r.phase==='upcoming').length,0);assert.equal(savedList167.source,'保存済み公式一覧');
 assert.equal(await officialList167.run(async()=>{throw Error('HTTP 403');}),false);assert.equal(officialList167.view().rows.filter(r=>r.phase==='entry').length,4);assert.equal(officialList167.view().failed,true);
 listTime167+=300001;
 assert.equal(await officialList167.run(async url=>{assert.equal(url,'https://site.live.nicovideo.jp/event.html');return real166+card166(['99999','preparing',false]);}),true);
 assert.equal(officialList167.view().rows.filter(r=>r.phase==='upcoming').length,1);assert.equal(officialList167.view().rows.filter(r=>r.phase==='entry').length,4);
 const reopen167=d.createNicoList167({clock:()=>listTime167,seed:false,store:store167});
 assert.equal(reopen167.view().rows.length,22);
 const combined167=d.nicoMergeList167([{url:seed163,phase:'unknown',checkedAt:listTime167,evidence:'取得待ち'}],reopen167.view());
 assert.equal(combined167.find(r=>r.url===seed163).phase,'active');assert.equal(combined167.filter(r=>r.phase==='entry').length,4);
 listTime167+=86400001;assert.equal(reopen167.view().fresh,false);assert.equal(reopen167.view().rows.filter(r=>r.phase==='entry').length,0);assert.ok(reopen167.view().rows.every(r=>r.phase==='unknown'));
 console.log('v167 independent list, four pre-entry events, upcoming card, cache reopening, error retention and expiry passed');


 // Server-only thumbnail history collection, without any browser or hover requests.
 let clock167=Date.parse('2026-12-06T05:00:00+09:00');
 const start167=clock167-3600000;
 const mk167=(kind,i)=>({id:kind==='niconico'?'lv'+(900000+i):'kick-'+i,startedAt:start167,thumbnail:'fixture'});
 const snapshot167={niconicoStale:false,kickStale:false,niconico:Array.from({length:51},(_,i)=>mk167('niconico',i)),kick:Array.from({length:51},(_,i)=>mk167('kick',i))};
 const sampler167=d.createBackgroundFrames167({clock:()=>clock167});
 const history167=createThumbHistory175({clock:()=>clock167,maxBytes:1024*1024,maxFrames:120});
 const calls167=[];
 const relay167={async get(kind,row,preview){calls167.push({kind,id:row.id,preview});history167.add(kind,row,img(calls167.length%250));}};
 for(let i=0;i<50;i++){await sampler167.run(snapshot167,relay167,()=>true);clock167+=2000;}
 assert.equal(calls167.length,100);
 assert.equal(new Set(calls167.map(x=>x.kind+'|'+x.id)).size,100);
 assert.ok(calls167.filter(x=>x.kind==='niconico').every(x=>x.preview===true));
 assert.ok(calls167.filter(x=>x.kind==='kick').every(x=>x.preview===false));
 assert.equal(history167.list('niconico',snapshot167.niconico[0]).frames.length,1);
 assert.equal(history167.list('kick',snapshot167.kick[0]).frames.length,1);
 assert.equal(history167.list('niconico',snapshot167.niconico[50]).frames.length,0);
 await sampler167.run(snapshot167,relay167,()=>true);assert.equal(calls167.length,100);
 clock167+=120000;
 await sampler167.run(snapshot167,relay167,()=>true);
 assert.equal(history167.list('niconico',snapshot167.niconico[0]).frames.length,2);
 assert.equal(history167.list('kick',snapshot167.kick[0]).frames.length,2);
 const before167=calls167.length;
 await sampler167.run({...snapshot167,niconicoStale:true,kickStale:true},relay167,()=>true);assert.equal(calls167.length,before167);
 const newer167={...snapshot167.kick[0],startedAt:clock167-1000};
 await sampler167.run({niconico:[],niconicoStale:false,kick:[newer167],kickStale:false},relay167,()=>true);
 assert.equal(history167.list('kick',newer167).frames.length,1);
 assert.equal(history167.list('kick',snapshot167.kick[0]).frames.length,2);
 console.log('Headless background frame scheduler: fair top-50 each, repeated history growth, stale guard, session isolation and no browser dependency passed');

 const diskDir168=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ranking-frame168-'));
 let now168=Date.parse('2026-12-06T05:00:00+09:00'),base168=now168-3600000;
 const diskRow168={id:'lv999999',startedAt:base168},kickRow168={id:'fixture-168',startedAt:base168};
 const imageType168=require(path.join(dir,'image-relay.cjs')).imageType;
 const options168={clock:()=>now168,dir:diskDir168,imageType:imageType168,minFree:0};
 let disk168=d.createDiskFrameHistory168(options168);
 try{
  for(let i=0;i<245;i++){assert.equal(disk168.add('niconico',diskRow168,img(i%250)),true);now168+=120000;}
  assert.equal(disk168.add('kick',kickRow168,img(1)),true);
  let page168=disk168.list('niconico',diskRow168);assert.equal(page168.total,245);assert.equal(page168.frames.length,120);assert.ok(page168.olderBefore);
  const first168=page168.frames[0].id;assert.ok(disk168.get('niconico',diskRow168,first168));assert.equal(disk168.get('kick',kickRow168,first168),null);
  page168=disk168.list('niconico',diskRow168,page168.olderBefore);assert.equal(page168.frames.length,120);assert.ok(page168.olderBefore);
  page168=disk168.list('niconico',diskRow168,page168.olderBefore);assert.equal(page168.frames.length,5);assert.equal(page168.olderBefore,null);const earliest168=page168.frames[0].id;
  now168+=86400000;assert.equal(disk168.list('niconico',diskRow168).total,245);
  disk168.close();disk168=d.createDiskFrameHistory168(options168);
  assert.equal(disk168.list('niconico',diskRow168).total,245);assert.ok(disk168.get('niconico',diskRow168,earliest168));
  assert.equal(disk168.list('niconico',{...diskRow168,startedAt:now168-1000}).total,0);
  const low168=d.createDiskFrameHistory168({...options168,minFree:Number.MAX_SAFE_INTEGER});try{assert.equal(low168.add('kick',kickRow168,img(5)),false);assert.equal(low168.list('kick',kickRow168).storageError,'disk-low');assert.equal(low168.list('kick',kickRow168).total,1);}finally{low168.close();}
 }finally{disk168.close();fs.rmSync(diskDir168,{recursive:true,force:true});}
 console.log('Unlimited disk history: 245 frames, cursor pagination, 24h retention, reopen, stream isolation and low disk guard passed');

 const model168='qwen2.5:3b',nowK168=Date.parse('2026-12-06T06:00:00+09:00');
 const quote168='KPPに参加しました';
 const html168='<html><head><link rel="canonical" href="https://kick.com/sample"><meta property="og:description" content="'+quote168+'"></head></html>';
 assert.equal(d.kppProfile168(html168,'sample'),quote168);
 assert.equal(d.kppProfile168(html168,'other'),'');
 assert.equal(d.kppProfile168(html168.replace(quote168,'KPPの条件を満たしました'),'sample'),'');
 assert.equal(d.kppClaim168('KPPに参加しましたが脱退しました'),'ended');
 assert.equal(d.kppClaim168('KPPに参加しましたか？'),'unclear');
 assert.equal(d.kppClaim168('KPPに参加したい'),'unclear');
 const fakeK168=(status,quote)=>async(url,opts)=>{assert.equal(url,'http://127.0.0.1:11434/api/generate');assert.equal(opts.redirect,'error');return new Response(JSON.stringify({response:JSON.stringify({status,quote})}));};
 assert.equal((await d.kppClassify168(quote168,model168,fakeK168('claim',quote168))).status,'claim');
 assert.equal((await d.kppClassify168('KPP申請中',model168,fakeK168('claim',quote168))).status,'unclear');
 assert.equal((await d.kppClassify168(quote168+'が脱退しました',model168,fakeK168('claim',quote168))).status,'unclear');
 assert.equal((await d.kppClassify168(quote168,model168,async()=>{throw Error('unavailable');})).status,'unavailable');
 const sampleRows168=[{id:'sample',kickBroadcasterId:'123',kickVerified:true}];
 const research168=await d.enrichKpp168(sampleRows168,[],{schema:1,checkedAt:new Date(nowK168).toISOString(),sources:{},entries:[]},{KICK_KPP_AI_MODEL:model168},fakeK168('claim',quote168),nowK168,async(url)=>{assert.equal(url,'https://kick.com/sample');return html168;});
 assert.equal(research168.entries.length,1);assert.equal(research168.entries[0].status,'reference');assert.equal(research168.entries[0].ai.status,'claim');
 const sv168=require(path.join(dir,'server.cjs'));
 const ix168=sv168.kppResearchIndex206(research168,nowK168);
 assert.equal(sv168.kppResearchForRow206(sampleRows168[0],ix168).entries[0].ai.status,'claim');
 assert.equal(sv168.kppResearchForRow206({...sampleRows168[0],kickBroadcasterId:'456'},ix168).entries.length,0);
 assert.equal(sv168.kppEvidenceStatus198(sampleRows168[0],new Map(),'',nowK168).status,'verified-only');
 assert.equal(sv168.kppResearchIndex206(research168,nowK168+86400001).byId.size,0);
 console.log('KPP AI: profile identity, source quote, negative evidence, unavailable AI, reference-only and 24h expiry passed');


 const pNow168=Date.parse('2026-12-06T06:00:00+09:00'),pId168='123456789',pIdB168='123456788';
 const makeP168=id=>doc157({...u157,id:Number(id),representedAchievement:{result:'公式代表実績：入賞'}});
 assert.equal(d.parseNicoProfile157(makeP168(pId168),pId168,pNow168).achievement,'公式代表実績：入賞');
 let persisted168=[],clockP168=pNow168,readP168=[],readA168=[];
 const storeP168={read:()=>JSON.parse(JSON.stringify(persisted168)),write:rows=>{persisted168=JSON.parse(JSON.stringify(rows));}};
 const pRows168=[{userId:pId168},{userId:pIdB168},{userId:'111',providerKind:'channel'}];
 const pOptions168={clock:()=>clockP168,store:storeP168,read:async id=>{readP168.push(id);if(id===pId168)throw Error('profile schema');return makeP168(id);},readAchievement:async id=>{readA168.push(id);return '<link rel="canonical" href="https://www.nicovideo.jp/user/'+id+'/achievement">'+section164;}};
 const pManager168=d.createNicoProfiles168(pOptions168);
 pManager168.attach(pRows168);assert.equal(pRows168[0].nicoProfileState168.status,'pending');
 await pManager168.run(pRows168);pManager168.attach(pRows168);assert.equal(pRows168[0].nicoProfile157.achievement,'代表イベント 入賞：7位');assert.equal(pRows168[0].nicoProfileState168.status,'partial');
 clockP168+=5000;await pManager168.run(pRows168);pManager168.attach(pRows168);assert.equal(pRows168[1].nicoProfile157.followers,u157.followerCount);assert.equal(pRows168[1].nicoProfileState168.status,'ok');assert.equal(pRows168[2].nicoProfileState168,undefined);
 assert.deepEqual(readP168,[pId168,pIdB168]);assert.deepEqual(readA168,[pId168,pIdB168]);
 const restartedP168=d.createNicoProfiles168(pOptions168);restartedP168.attach(pRows168);assert.equal(pRows168[0].nicoProfile157.achievement,'代表イベント 入賞：7位');assert.equal(pRows168[1].nicoProfile157.followers,u157.followerCount);
 clockP168+=86400001;restartedP168.attach(pRows168);assert.equal(pRows168[0].nicoProfile157,undefined);
 let rateReads168=0,rateAwards168=0;const rateP168=d.createNicoProfiles168({clock:()=>clockP168,read:async()=>{rateReads168++;throw Error('profile HTTP 429');},readAchievement:async()=>{rateAwards168++;return '';}});await rateP168.run(pRows168);await rateP168.run(pRows168);assert.equal(rateReads168,1);assert.equal(rateAwards168,0);
 console.log('Nico independent profile/achievement queue, partial recovery, structured representative evidence, persistent cache, expiry and shared rate limit passed');


 const end169=Date.parse('2026-12-06T00:00:00+09:00'),keyGift169='202612-giftevent-fixture',metaGift169={key:keyGift169,title:'終了テスト',metric:'gift',scoreScope:'event',lifecycle164:'active',start:end169-86400000,end:end169};
 const rawGift169={key:keyGift169,metric:'gift',scoreScope:'event',status:'api',checkedAt:new Date(end169-1000).toISOString(),totalCount:2,rows:[{rank:1,userId:'123',name:'fixture A',points:500},{rank:2,userId:'456',name:'fixture B',points:200}]};
 const otherGift169=[{...metaGift169,key:'202612-nicoadevent-fixture',metric:'advertising',lifecycle164:'ended'},{...metaGift169,key:'202611-kohaku-aka',lifecycle164:'ended'},{...metaGift169,key:'202612-giftevent-future',lifecycle164:'upcoming',start:end169+10000,end:end169+20000}];
 const beforeGift169=d.endedGiftArchive169([metaGift169,...otherGift169],[rawGift169],{},end169-500);
 assert.equal(beforeGift169.length,1);assert.equal(beforeGift169[0].ended,false);
 const afterGift169=d.endedGiftArchive169([{...metaGift169,lifecycle164:'ended'},...otherGift169],[],{endedKeys:[keyGift169]},end169,beforeGift169);
 assert.equal(afterGift169.length,1);assert.equal(afterGift169[0].ended,true);assert.equal(afterGift169[0].rows.length,2);assert.equal(afterGift169[0].finalConfirmed,false);
 const finalGift169=d.endedGiftArchive169([metaGift169],[{...rawGift169,checkedAt:new Date(end169+1000).toISOString(),finalConfirmed:true}],{},end169+1000,afterGift169);
 assert.equal(finalGift169[0].finalConfirmed,true);
 const partialGift169=d.endedGiftArchive169([metaGift169],[{...rawGift169,checkedAt:new Date(end169+2000).toISOString(),rows:rawGift169.rows.slice(0,1)}],{},end169+2000,finalGift169);
 assert.equal(partialGift169[0].rows.length,2);assert.equal(partialGift169[0].finalConfirmed,true);
 const tempGift169=fs.mkdtempSync(path.join(os.tmpdir(),'ended-gift-'));
 try{d.savedEndedGifts169([metaGift169],[rawGift169],{},end169-500,tempGift169);delete d.savedEndedGifts169.cache;const restoredGift169=d.savedEndedGifts169([metaGift169],[],{endedKeys:[keyGift169]},end169,tempGift169);assert.equal(restoredGift169[0].rows.length,2);}finally{fs.rmSync(tempGift169,{recursive:true,force:true});}
 const mockGift169=tag=>({tag,children:[],dataset:{},append(...v){this.children.push(...v);}});
 const prevDocGift169=global.document,prevScrollGift169=global.gnScroll185;global.document={createElement:mockGift169};global.gnScroll185=n=>n;
 try{const root=mockGift169('div');d.gnEndedGift169(root,{endedGift169:[...afterGift169,...beforeGift169]});assert.equal(root.children.length,1);const outer=root.children[0];assert.equal(outer.tag,'details');assert.equal(outer.open,undefined);assert.match(outer.children[0].textContent,/1件/);assert.match(outer.children[1].children[0].children[1].textContent,/確定未確認/);assert.equal(outer.children[1].children[0].children[2].children.length,2);const nestedRoot=mockGift169('div'),kohaku=mockGift169('details');kohaku.className='gn-kohaku272';kohaku.dataset.gnSection272='kohaku';const teams=mockGift169('div');teams.append(mockGift169('red-annual'),mockGift169('white-annual'),mockGift169('red-event'),mockGift169('white-event'));kohaku.append(mockGift169('summary'),teams);d.gnEndedGift169(nestedRoot,{endedGift169:afterGift169},kohaku);assert.equal(nestedRoot.children.length,1);const combined=nestedRoot.children[0];assert.equal(combined.open,undefined);assert.match(combined.children[0].textContent,/2件/);assert.equal(combined.children[1],kohaku);assert.equal(combined.children[1].children[1].children.length,4);assert.equal(combined.children[2].children.length,1);const kohakuOnly=mockGift169('div');d.gnEndedGift169(kohakuOnly,{endedGift169:[]},kohaku);assert.match(kohakuOnly.children[0].children[0].textContent,/1件/);assert.equal(kohakuOnly.children[0].children[2].children.length,0);}finally{global.document=prevDocGift169;global.gnScroll185=prevScrollGift169;}
 console.log('Ended gift archive: phase transition, exclusion, final vs last observed, persistence and collapsed render passed');


 const now170=Date.parse('2026-12-06T04:19:35Z'),slug170='event-fixture',url170='https://kick.com/events/'+slug170;
 const stream170=(slug,id,view)=>({channel:{slug,id,verified:true},livestream:{id:'stream-'+id,language:'ja',title:'Fixture '+slug,show_view_count:true,view_count:view}});
 const streams170=[stream170('fixture-a',100,671),stream170('fixture-b',101,416),stream170('fixture-c',102,266)];
 const detail170={slug:slug170,phase:'live',title:'Fixture event',description:'English description',languages:['ja'],start_time:'2026-12-06T03:00:00Z',end_time:'2026-12-12T03:00:00Z',num_livestreams:3,view_count:1353,default_streams:streams170.slice(0,2)};
 const query170=(type,data)=>({queryKey:['WebEvents',type,slug170,{display_language:'ja'}],state:{status:'success',data,dataUpdatedAt:now170-1000}});
 const fixture170=(detail=detail170,streams=streams170)=>'<html><head><link rel="canonical" href="'+url170+'"></head><body><script>self.__next_f.push('+JSON.stringify([1,'ed:'+JSON.stringify(['$',null,{state:{queries:[query170('detail',{data:detail}),query170('streams',{pages:[{data:{streams}}]})]}}])+'\n'])+')</script></body></html>';
 const official170=d.kickEventDetail170(fixture170(),slug170,now170);assert.equal(official170.officialLiveCount170,3);assert.equal(official170.officialViewers170,1353);assert.equal(official170.officialComplete170,true);assert.deepEqual(official170.liveChannels,['fixture-a','fixture-b','fixture-c']);
 assert.equal(d.kickEventDetail170(fixture170(),slug170,now170+200000),null);assert.equal(d.kickEventDetail170(fixture170({...detail170,phase:'upcoming'}),slug170,now170),null);assert.equal(d.kickEventDetail170(fixture170(),'unrelated',now170),null);
 const partial170=d.kickEventDetail170(fixture170(detail170,streams170.slice(0,2)),slug170,now170);assert.equal(partial170.officialComplete170,false);
 const model170={live:{status:'ok',checkedAt:now170,rows:[official170]}};
 const withoutRank170=d.kickEventMembers155(model170,{rows:[]},now170).live.rows[0];assert.equal(withoutRank170.participants155.length,3);assert.equal(withoutRank170.participantsStatus155,'ok');assert.equal(withoutRank170.participants155[2].id,'fixture-c');
 assert.equal(d.kickEventMembers155({...model170,live:{...model170.live,checkedAt:now170+181000}},{rows:[]},now170+181000).live.rows[0].participantsStatus155,'waiting');
 const listing170=doc('live','<article class="group/live-event" data-language="ja"><h3>Fixture event</h3><i data-testid="live-status-dot"></i><a href="/events/event-fixture">Fixture event</a></article>');
 const collector170=d.createKickEventList143(async url=>url.endsWith('/browse/live')?listing170:url===url170?fixture170():doc('upcoming',up),()=>now170);
 await collector170.run();assert.equal(collector170.status().live.rows.find(e=>e.id===slug170).officialParticipants170.length,3);
 const oldEnv170=process.env.RANKING_OFFLINE_TEST,oldModel170=process.env.KICK_TRANSLATION_MODEL;delete process.env.RANKING_OFFLINE_TEST;process.env.KICK_TRANSLATION_MODEL='fixture-model';
 try{await d.runKickEventTranslation161(model170,async(url,opts)=>{assert.equal(url,'http://127.0.0.1:11434/api/generate');assert.equal(JSON.parse(opts.body).model,'fixture-model');return new Response(JSON.stringify({response:JSON.stringify({title:'テスト企画',description:'日本語の説明'})}));});const translated170=d.kickEventListDisplay161(model170).live.rows[0];assert.equal(translated170.titleJa161,'テスト企画');assert.equal(translated170.descriptionJa161,'日本語の説明');}finally{process.env.RANKING_OFFLINE_TEST=oldEnv170;if(oldModel170===undefined)delete process.env.KICK_TRANSLATION_MODEL;else process.env.KICK_TRANSLATION_MODEL=oldModel170;}
 console.log('Kick event Next Flight official stream roster (3), partial, stale, identity, live translation passed');


 assert.deepEqual(d.kickTags155({livestream:{custom_tags:[{name:'#特別タグ'},{tag:'別タグ'}]}}),['特別タグ','別タグ']);
 assert.deepEqual(d.kickTags155({custom_tags:[],channel:{custom_tags:['old']}}),[]);
 const tag170={id:'fixture-new',name:'新規参加',startedAt:now170-60000,kickCustomTags155:['#Fixture event'],viewers:42};
 const frame170={source:'Kick公式API',at:now170,rows:[tag170,{...tag170,id:'fixture-a'}]};
 const tagged170=d.kickEventMembers155(model170,frame170,now170).live.rows[0];
 assert.equal(tagged170.participants155.length,4);
 assert.equal(tagged170.participants155.find(p=>p.id==='fixture-new').match,'tag');
 assert.equal(tagged170.participants155.find(p=>p.id==='fixture-a').match,'official');
 assert.equal(tagged170.participants155.find(p=>p.id==='fixture-a').tag,'#Fixture event');
 const removed170=d.kickEventMembers155(model170,{...frame170,at:now170+1000,rows:frame170.rows.map(r=>({...r,kickCustomTags155:[]}))},now170+1000).live.rows[0];
 assert.equal(removed170.participants155.length,3);assert.equal(removed170.participants155.find(p=>p.id==='fixture-a').tag,undefined);
 assert.equal(d.kickEventMembers155(model170,frame170,now170+91000).live.rows[0].participants155.some(p=>p.id==='fixture-new'),false);
 const ended170={live:{...model170.live,rows:[{...official170,endsAt170:now170}]}};
 assert.equal(d.kickEventMembers155(ended170,frame170,now170).live.rows[0].participants155.length,0);
 const cards170=[{...tag170}];d.attachKickEventTags155(cards170,frame170,now170,false,model170);assert.equal(cards170[0].kickEventMatches155[0].expiresAt,now170+90000);
 console.log('Automatic tag join/removal, official deduplication, independent expiry and event end passed');

 console.log('Stable inheritance, official event list, stale expiry and offline server passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
