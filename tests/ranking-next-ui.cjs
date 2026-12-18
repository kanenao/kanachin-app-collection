'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('rankings/next.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
const core=html.match(/<script id="ranking-next-core">([^]*?)<\/script>/)[1],ui=html.match(/<script id="ranking-next-ui">([^]*?)<\/script>/)[1];
new Function(ui);
const {rankRows,kickViewerAssessment,validFrame,staleFrame,thumbnailUrl,localAiGroups,extraData,publicAiGroups,aiEditorial,discoveryTerms,discoveryMatches,favoriteKey,normalizeFavorites,discoveryFilter,movementNews,publicBulletins,mergeBulletins,extraOverview,tvMovement,officialEventGroups,historyFrames,eventMemberships,normalizeCardLayout,cardSupportData,detailMetricData,viewerRateSample,cardSymbolKey,compactCardMetrics,CARD_SYMBOLS,cardEventMemberships,supplementalCardMetrics,rankStockData,accountAvatar,podiumRank,cardKickTeams,selectSharedFrame,cardKppStatus,journalismItems}=new Function(core+';return {rankRows,kickViewerAssessment,validFrame,staleFrame,thumbnailUrl,localAiGroups,extraData,publicAiGroups,aiEditorial,discoveryTerms,discoveryMatches,favoriteKey,normalizeFavorites,discoveryFilter,movementNews,publicBulletins,mergeBulletins,extraOverview,tvMovement,officialEventGroups,historyFrames,eventMemberships,normalizeCardLayout,cardSupportData,detailMetricData,viewerRateSample,cardSymbolKey,compactCardMetrics,CARD_SYMBOLS,cardEventMemberships,supplementalCardMetrics,rankStockData,accountAvatar,podiumRank,cardKickTeams,selectSharedFrame,cardKppStatus,journalismItems};')();
const now=Date.parse('2026-12-06T07:30:00Z'),f={status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:[{id:'lv123456',overallScore:20,rankChange:2,gift:0,advertising:null,nicoConcurrentEstimate:{value:35,at:now},activeEstimate:12,activeEstimateAt:now},{id:'lv123457',overallScore:30,rankChange:-2,gift:null,nicoConcurrentEstimate:{value:999,at:now-180001}},{id:'lv123456',overallScore:999},{id:'bad',overallScore:999}]};
assert.equal(validFrame(f,now),true);assert.equal(staleFrame(f,now),false);assert.deepEqual(rankRows(f,'nico','ai',now).map(x=>x.r.id),['lv123457','lv123456']);assert.deepEqual(rankRows(f,'nico','gift',now).map(x=>x.v),[0]);assert.deepEqual(rankRows(f,'nico','viewers',now).map(x=>x.v),[35]);assert.deepEqual(rankRows(f,'nico','active',now).map(x=>x.v),[12]);assert.deepEqual(rankRows(f,'nico','hot',now).map(x=>x.v),[2]);assert.equal(rankRows({...f,stale:true},'nico','hot',now).length,0);assert.equal(rankRows(f,'nico','ai',now+900001).length,0);
const k={...f,entries:[{id:'channel1',viewers:0,activeUsers:0,activeWindowSeconds:600},{id:'channel2',viewers:null,activeUsers:99,activePartial:true,activeWindowSeconds:600},{id:'channel3',activeUsers:98,activeWindowSeconds:60}]};
assert.deepEqual(rankRows(k,'kick','viewers',now).map(x=>x.v),[0]);
const va=(viewers,inflated,raid,evidence=['viewer-change','chat-activity','raid-signal'])=>({schema:1,source:'kanachin-ai',status:'estimated',startedAt:now-60000,observedAt:now,baseViewers:viewers,suspectedInflated:inflated,raidAdjustment:raid,confidence:88,model:'viewer-v1',evidence});
const vr1={id:'channel-a',viewers:1000,startedAt:new Date(now-60000).toISOString(),viewerAssessment:va(1000,100,100)},vr2={id:'channel-b',viewers:900,startedAt:new Date(now-60000).toISOString(),viewerAssessment:va(900,0,100)};
assert.equal(kickViewerAssessment(vr1,now).realViewers,900);assert.equal(kickViewerAssessment(vr1,now).powerViewers,800);
assert.equal(kickViewerAssessment(vr2,now).realViewers,900);assert.equal(kickViewerAssessment(vr2,now).powerViewers,800);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,baseViewers:999}},now),null);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,observedAt:now-60001}},now),null);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,observedAt:now-60000}},now).realViewers,900);
assert.equal(rankRows({...k,entries:[{...vr1,viewerAssessment:{...vr1.viewerAssessment,observedAt:now-60001}}]},'kick','realViewers',now).length,0);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,observedAt:now-120001}},now),null);assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,observedAt:now+1}},now),null);assert.equal(kickViewerAssessment({...vr1,startedAt:new Date(now-120000).toISOString()},now),null);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,evidence:['viewer-change']}},now),null);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,raidAdjustment:1,evidence:['viewer-change']}},now),null);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,suspectedInflated:1001}},now),null);
assert.deepEqual(rankRows({...k,entries:[vr1,vr2]},'kick','realViewers',now).map(x=>x.v),[900,900]);
assert.deepEqual(rankRows({...k,entries:[vr1,vr2]},'kick','powerViewers',now).map(x=>x.v),[800,800]);
assert.equal(rankRows({...k,entries:[{...vr1,viewerAssessment:{...vr1.viewerAssessment,observedAt:now-120001}}]},'kick','realViewers',now).length,0);assert.equal(rankRows({...k,fetchedAt:new Date(now-1000).toISOString(),entries:[vr1]},'kick','realViewers',now).length,0);
assert.equal(rankRows({...k,entries:[vr1]},'nico','realViewers',now).length,0);
const assessed=detailMetricData('kick',{id:'channel-a',viewers:1000,startedAt:new Date(now-60000).toISOString(),viewerAssessment:vr1.viewerAssessment},false,new Date(now).toISOString(),null,null,now)[0].cells;
assert.deepEqual(assessed.slice(0,3).map(x=>x.value),[1000,900,800]);assert.equal(assessed[1].stamp,now);assert.equal(assessed[2].stamp,now);assert.match(assessed[1].note,/信頼度 88%/);assert.match(assessed[2].note,/信頼度 88%/);assert.match(assessed[2].note,/レイド未取得時は補正なし/);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,source:'unknown'}},now),null);
assert.equal(kickViewerAssessment({...vr1,viewerAssessment:{...vr1.viewerAssessment,status:'unconfirmed'}},now),null);

assert.deepEqual(rankRows(k,'kick','active',now).map(x=>x.v),[0]);assert.equal(rankRows(k,'kick','ad',now).length,0);assert.equal(thumbnailUrl('kick',{id:'channel1',home:true}),'/api/home-ranking-thumbnail?service=kick&id=channel1');assert.equal(thumbnailUrl('kick',{thumbnail:'https://kick.com.evil.test/x'}),null);assert.equal(thumbnailUrl('nico',{thumbnail:'javascript:alert(1)'}),null);
assert.ok(html.includes('従来の総合勢いを参考表示'));assert.ok(html.includes('勢い（AIではない）'));assert.ok(worker.includes('import rankingNextHtml from "./rankings/next.html"'));assert.ok(worker.includes('url.pathname==="/rankings/next"'));assert.ok(fs.readFileSync('index.html','utf8').includes('href="/rankings/next"'));console.log('Next ranking: comparable data, missing/zero, stale, safe images, honest AI fallback and route checks passed');

const started=now-60000,live={...f,entries:[{id:'lv123456',startedAt:new Date(started).toISOString()},{id:'lv123457',startedAt:new Date(started).toISOString()}]};
const draft=(id,points)=>({kind:'ai-draft',publication:'review-required',key:'nico|'+id+'|'+started,platform:'nico',id,model:'test',startedAt:started,observedAt:now,generatedAt:now,scope:'metadata-only',summary:'タイトル・数値からの分析',reason:'コメント比較',coverage:['comments'],scores:{content:null,comments:points,interaction:null,viewers:null,change:null,support:null},points,maxPoints:20});
const a=draft('lv123456',12),b=draft('lv123457',17),doc={publication:'review-required',sourceStatus:'ok',checkedAt:now,lastGood:now,model:'test',drafts:[a,b]};
assert.deepEqual(localAiGroups(doc,live,'nico',now)[0].rows.map(x=>x.d.id),['lv123457','lv123456']);
assert.equal(localAiGroups(doc,live,'nico',now+90001).length,0);
assert.equal(localAiGroups(doc,{...live,stale:true},'nico',now).length,0);
assert.equal(localAiGroups({...doc,drafts:[{...a,points:100}]},live,'nico',now).length,0);
assert.equal(localAiGroups({...doc,drafts:[{...a,startedAt:started-1}]},live,'nico',now).length,0);
assert.equal(localAiGroups({...doc,drafts:[{...a,coverage:['content'],scores:{...a.scores,content:25,comments:null},points:25,maxPoints:25}]},live,'nico',now).length,0);
assert.ok(html.includes('file.text()'));assert.ok(html.includes('他の利用者には公開されません'));
console.log('Local AI drafts: same session, freshness, coverage and score constraints passed');

const ledger={status:'ok',checkedAt:now,revenueRankings:[{owner:'user:123',rank:2,name:'A',points:1000},{owner:'ch:456',rank:1,name:'B',points:2000},{owner:'bad',rank:3,name:'C',points:5000}],adRankings:[{owner:'user:123',rank:1,name:'A',points:400,since:now-86400000}]};
assert.deepEqual(extraData('nico','revenue',ledger,now).groups[0].rows.map(r=>r.rank),[1,2]);
assert.match(extraData('nico','revenue',ledger,now).groups[0].rows[0].detail,/800 円/);
assert.equal(extraData('nico','adTotal',ledger,now).groups[0].rows[0].score,'400 pt');
assert.equal(extraData('nico','revenue',ledger,now+300001).groups.length,0);
assert.equal(extraData('nico','revenue',{...ledger,status:'unavailable'},now).groups.length,0);
const kickLedger={status:'saved',rows:[{id:'12',rank:1,slug:'test',since:now-100000,lastAt:now,kicks:100,subscriptions:2,yen:null}]};
assert.equal(extraData('kick','revenue',kickLedger,now).groups[0].rows[0].score,'収益未換算');
assert.match(extraData('kick','revenue',kickLedger,now).groups[0].note,/最新取得未確認/);
const kickEvent={phase:'live',japanDomestic:true,title:'国内イベント',url:'https://kick.com/events/test'};
const kickGroups=extraData('kick','events',{live:{status:'ok',checkedAt:now,rows:[kickEvent,{...kickEvent,japanDomestic:false,url:'https://kick.com/events/foreign'},{...kickEvent,url:'https://kick.com.evil.test/events/bad'}]}},now).groups;
assert.equal(kickGroups[0].rows.length,1);assert.equal(kickGroups[0].unranked,true);
const event={title:'公式広告',url:'https://koken.nicovideo.jp/campaign/event/test',status:'ok',category:'ad-campaign',final:true,fetchedAt:now,rows:[{rank:1,userId:'123',name:'A',points:100}]};
const eg=extraData('nico','events',{status:'ok',events:[event]},now).groups[0];
assert.equal(eg.collapsed,true);assert.equal(eg.rows[0].score,'100 pt');
assert.match(eg.note,/確定結果/);
assert.equal(extraData('nico','events',{status:'ok',events:[{...event,url:'javascript:alert(1)'}]},now).groups.length,0);
console.log('Separate event and cumulative ranking tabs: sources, saved values, missing and domestic filter passed');

const publicDoc={schema:1,status:'ok',publication:'human-reviewed',generatedAt:now,expiresAt:now+90000,rows:[{...a,approvedAt:now,expiresAt:now+300000}]};
assert.equal(publicAiGroups(publicDoc,live,'nico',now)[0].rows.length,1);
assert.equal(publicAiGroups(publicDoc,live,'nico',now+90000).length,0);
assert.equal(publicAiGroups(publicDoc,{...live,home:false},'nico',now).length,0);
assert.equal(publicAiGroups({...publicDoc,publication:'review-required'},live,'nico',now).length,0);
assert.ok(worker.includes('"/api/live-ai-reviewed"'));
console.log('Public AI UI: reviewed only, current home session, model and expiry checks passed');

const editorial=aiEditorial({...publicDoc,rows:[{...a,title:'番組A',references:[{field:'commentDelta',source:'取得数値'}],approvedAt:now,expiresAt:now+300000},{...b,title:'番組B',approvedAt:now,expiresAt:now+300000}]},live,'nico',now);
assert.equal(editorial.total,2);assert.equal(editorial.recommendations.length,1);assert.deepEqual(editorial.recommendations[0].items.map(x=>x.id),[b.id,a.id]);assert.equal(editorial.articles[0].url,'https://live.nicovideo.jp/watch/'+a.id);
assert.deepEqual(editorial.articles[0].references,['commentDelta']);
assert.equal(aiEditorial({...publicDoc,publication:'review-required'},live,'nico',now).total,0);
assert.equal(aiEditorial(publicDoc,live,'nico',now+90000).total,0);
assert.equal(aiEditorial(publicDoc,{...live,stale:true},'nico',now).total,0);
assert.equal(aiEditorial(publicDoc,{...live,entries:[]},'nico',now).total,0);
assert.equal(aiEditorial(publicDoc,live,'kick',now).total,0);
const separate={...publicDoc,rows:[{...a,approvedAt:now,expiresAt:now+300000},{...b,model:'other',approvedAt:now,expiresAt:now+300000}]};
assert.equal(aiEditorial(separate,live,'nico',now).recommendations.length,2);
assert.equal(aiEditorial({...separate,rows:[separate.rows[0],{...separate.rows[0],model:'other'}]},live,'nico',now).total,0);
assert.ok(html.includes('AIニュース速報'));assert.ok(html.includes('管理者確認済みのみ掲載'));
console.log('Reviewed editorial views: grouped recommendations, article links, expiry, source, duplicate and platform checks passed');

assert.deepEqual(discoveryTerms(' ＫＩＣＫ　ゲーム '),['kick','ゲーム']);
assert.equal(discoveryMatches({name:'ＫＩＣＫ配信',title:'ゲーム実況'},'kick ゲーム'),true);
assert.equal(discoveryMatches({name:'ＫＩＣＫ配信',title:'ゲーム実況'},'kick 雑談'),false);
assert.equal(discoveryMatches({summary:'コメント観測'},'コメント'),true);
assert.equal(favoriteKey('nico','bad'),null);
assert.equal(favoriteKey('kick','test'), 'kick|test');
assert.deepEqual(normalizeFavorites(['nico|lv123456','nico|lv123456','kick|test','nico|bad','kick|test|bad','bad|test',null]),['nico|lv123456','kick|test']);
assert.equal(discoveryFilter({id:'lv123456',title:'ゲーム'},'nico','ゲーム',true,new Set(['nico|lv123456'])),true);
assert.equal(discoveryFilter({id:'lv123456',title:'ゲーム'},'nico','ゲーム',true,new Set(['kick|lv123456'])),false);
assert.equal(discoveryFilter({id:'lv123456',title:'ゲーム'},'nico','雑談',false,new Set()),false);
console.log('Discovery: Japanese normalized keyword search, platform-scoped favorites and safe storage parsing passed');

assert.ok(html.includes('selected.rows.map((x,i)=>({...x,originalRank:i+1})).filter'));
assert.ok(html.includes('rank=rankNumber(x.originalRank)'));

const moveFrame={...f,entries:[{id:'lv123456',name:'A',rank:1,previousRank:4,rankChange:3,overallScore:16324},{id:'lv123457',name:'B',rank:2,previousRank:1,rankChange:-1,overallScore:0},{id:'lv123458',name:'C',rank:3,previousRank:2,rankChange:-1,overallScore:null},{id:'lv123459',rank:4,rankChange:0,overallScore:50},{id:'lv123460',rank:5,rankChange:99,overallScore:12},{id:'lv123461',rank:6,rankChange:1,scoreProvisional:true},{id:'lv123462',rank:7,rankChange:2,previousRank:8}]};
assert.deepEqual(movementNews(moveFrame,'nico',now).map(x=>[x.before,x.rank,x.change,x.points]),[[4,1,3,16324],[1,2,-1,0],[2,3,-1,null],[4,4,0,50]]);
assert.equal(movementNews({...moveFrame,stale:true},'nico',now).length,0);
assert.equal(movementNews(moveFrame,'nico',now+180001).length,0);
assert.equal(movementNews({...moveFrame,entries:[moveFrame.entries[0],moveFrame.entries[0]]},'nico',now).length,0);
assert.equal(movementNews({...moveFrame,entries:[moveFrame.entries[0],{...moveFrame.entries[1],rank:1}]},'nico',now).length,0);
assert.equal(movementNews({...moveFrame,entries:[{id:'testkick',rank:2,rankChange:-1,overallScore:42}]},'kick',now)[0].points,42);
assert.ok(!html.includes('id="officialMovementPanel"')); // Movement is shown in the consolidated bulletin lanes.
assert.equal(movementNews({...moveFrame,entries:[{id:'testkick',rank:1,previousRank:1,rankChange:0,overallScore:90}]},'kick',now)[0].change,0);
assert.equal(movementNews({...moveFrame,entries:[{id:'testkick',rank:1,rankChange:null,overallScore:90}]},'kick',now).length,0);
console.log('Movement news: actual source ranks, individual current points, up/down, zero/missing, stale and duplicate protection passed');

const giftDoc={status:'ok',checkedAt:now,rows:[{id:'lv123456',name:'配信者'}],events:[{id:'lv123456',key:'a',point:50,at:now,name:'ギフト',status:'observed'}],revenueNews:[{id:'lv123456',key:'a',point:50,totalPoints:500,at:now,name:'ギフト',status:'observed'}],eventNews:{changes:[{key:'ad-a',userId:'123',metric:'advertising',period:'active',at:now,rank:1,previousRank:2,points:1000,deltaPoints:200,name:'広告参加者',title:'公式広告'},{key:'gift-a',userId:'456',metric:'gift',period:'active',at:now,rank:2,previousRank:2,points:300,deltaPoints:100,name:'ギフト参加者',title:'公式ギフト'},{key:'ended',userId:'123',metric:'gift',period:'ended',at:now,rank:1,previousRank:2,points:99,name:'終了'}]}};
const bulletins=publicBulletins('nico',giftDoc,now);assert.equal(bulletins.length,3);assert.equal(bulletins.find(x=>x.type==='gift').value,'200 円（試算）');assert.equal(bulletins.find(x=>x.type==='ad').value,'1,000 pt');assert.match(bulletins.find(x=>x.type==='event').detail,/2位 → 2位/);assert.equal(publicBulletins('nico',giftDoc,now+300001).length,0);assert.equal(publicBulletins('nico',{...giftDoc,eventNews:{...giftDoc.eventNews,endedKeys:['ad-a']}},now).some(x=>x.type==='ad'),false);
const latest=new Function(core+';return latestBulletinEntries;')();const samples=[{type:'gift',at:1},{type:'ad',at:4},{type:'gift',at:3},{type:'nicoAd',at:2}];assert.deepEqual(latest('nico',samples,'gift'),[{type:'gift',at:3}]);assert.equal(latest('nico',samples,'event').length,0);assert.equal(latest('kick',samples,'gift').length,2);assert.ok(html.includes('data-symbol')); 
const socialFn=new Function(core+';return nicoProfileSocials;')();const socialRow={userId:'123',publicProfile:{id:'123',channel:{url:'https://ch.nicovideo.jp/ch123'},socials:{twitter:'https://x.com/example',youtube:'https://www.youtube.com/@example',instagram:'https://www.instagram.com/example'}}};assert.deepEqual(socialFn(socialRow,'nico').map(x=>x.kind),['channel','twitter','youtube','instagram']);assert.ok(socialFn(socialRow,'nico').every(x=>x.image.startsWith('https://resource.video.nimg.jp/')));assert.equal(socialFn({...socialRow,userId:'456'},'nico').length,0);assert.equal(socialFn(socialRow,'kick').length,0);assert.equal(socialFn({userId:'123',publicProfile:{id:'123',socials:{twitter:'https://example.org/user'}}},'nico').length,0);
assert.ok(html.includes('function nicoPremiumBadge(r,p)'));assert.ok(html.includes('m20 21.033-8-2.752'));assert.ok(html.includes('M19.213 4.724'));assert.ok(!html.includes("sym('プレミアム','★','premium')"));
const kb=publicBulletins('kick',{status:'ok',events:[{id:'abc',slug:'fixture',channelId:'123',at:now,amount:2,kind:'giftSubs',yen:500,rankKnown:true,currentRank:3}]},now);assert.equal(kb.length,1);assert.match(kb[0].detail,/現在 3位/);assert.equal(kb[0].value,'500 円（試算）');assert.equal(publicBulletins('nico',{status:'unavailable'},now).length,0);assert.equal(mergeBulletins(bulletins,bulletins,now).length,3);assert.equal(mergeBulletins(bulletins,[],now+86400001).length,0);
assert.equal(tvMovement({rank:2},{rank:4},true),'▲ UP 4位→2位');assert.equal(tvMovement({rank:4},{rank:2},true),'▽ DOWN 2位→4位');assert.equal(tvMovement({rank:2},{rank:2},true),'KEEP 2位→2位');assert.equal(tvMovement({rank:2},{rank:1},false),'—');assert.equal(extraOverview('nico',new Map([['nico|revenue',{doc:ledger}],['nico|adTotal',{doc:ledger}]]),now).groups.length,2);assert.ok(html.includes('tv-board'));assert.ok(!html.includes('id="bulletinHistory"'));assert.ok(!html.includes('id="officialMovementPanel"'));assert.ok(!html.includes("by('news')"));assert.ok(html.includes("['event','公式イベント｜順位変動速報']"));console.log('Live bulletins, event and cumulative TV boards: observed values, history dedup, source isolation, movement checks passed');

const adStandings={status:'ok',checkedAt:now,eventNews:{latestStandings:[{key:'ad-test',scope:'event',metric:'advertising',period:'active',at:now,userId:'123',rank:2,points:1000,name:'広告参加者',title:'広告企画'},{key:'ad-test',scope:'event',metric:'advertising',period:'active',at:now,userId:'456',rank:1,points:2000,name:'首位',title:'広告企画'},{key:'ad-test',scope:'event',metric:'advertising',period:'active',at:now-1000,userId:'999',rank:3,points:10,name:'旧取得',title:'広告企画'}]}};const fromNews=officialEventGroups(null,adStandings,now);assert.equal(fromNews.groups.length,1);assert.deepEqual(fromNews.groups[0].rows.map(r=>[r.rank,r.score]),[[1,'2,000 pt'],[2,'1,000 pt']]);assert.match(fromNews.groups[0].title,/ニコニ広告/);assert.equal(officialEventGroups(null,{...adStandings,eventNews:{...adStandings.eventNews,endedKeys:['ad-test']}},now).groups.length,0);assert.equal(officialEventGroups(null,adStandings,now+300001).groups.length,0);assert.equal(extraOverview('nico',new Map(),now,adStandings).groups[0].rows.length,2);console.log('Official ranking relay fallback: latest matching event snapshot, independent ad standings and expiry passed');

const adBullet=publicBulletins('nico',{...giftDoc,adNews:{status:'ok',events:[{id:'lv123456',at:now,points:2000,delta:50,name:'広告',source:'公式一覧'},{id:'lv123457',at:now,points:10,delta:20,source:'公式一覧'}]}},now);assert.equal(adBullet.filter(x=>x.type==='nicoAd').length,1);assert.equal(adBullet.find(x=>x.type==='nicoAd').value,'2,000 pt');assert.ok(worker.includes('adRankings,adNews,coverage'));const profFn=new Function(worker.slice(worker.indexOf('function safeNextProfile('),worker.indexOf('function enhancedHomeFrames('))+';return safeNextProfile;')();const prof=profFn('nico',{userId:'123',nicoProfile157:{id:'123',checkedAt:now,level:88,premium:true,followers:39529,following:0,achievement:'代表実績',legend159:true,userChannel159:{status:'present',url:'https://ch.nicovideo.jp/ch123',name:'チャンネル'}}},now);assert.equal(prof.level,88);assert.equal(prof.following,0);assert.equal(prof.legend,true);assert.equal(prof.channel.url,'https://ch.nicovideo.jp/ch123');assert.equal(profFn('nico',{userId:'123',nicoProfile157:{id:'456',checkedAt:now,level:99}},now).level,undefined);assert.equal(profFn('kick',{kickFollowers161:{source:'KickTrends JP',value:100,checkedAt:now}},now).followers,null);assert.equal(profFn('kick',{kickFollowersSite:{source:'Kick公式サイト直接取得',value:100,checkedAt:now}},now).followers,100);assert.equal(worker.includes('KickTrends JP'),false);assert.ok(worker.includes('kickFollowersSite'));assert.equal(worker.includes("followersSource==='Kick公式API'"),false);assert.equal(html.includes('KickTrends JP'),false);const hs={id:'lv123456',startedAt:new Date(now-60000).toISOString()},hd={schema:1,startedAt:now-60000,frames:[{id:'a'.repeat(32),at:now,elapsed:60}]};assert.equal(historyFrames(hd,hs,now).length,1);assert.equal(historyFrames({...hd,startedAt:now-1000},hs,now).length,0);assert.equal(historyFrames({...hd,frames:[...hd.frames,...hd.frames]},hs,now).length,1);console.log('Right-side TV boards, independent ad relay, public account identity and session-bound thumbnail history checks passed');

// Cumulative leaderboards join official event standings by user ID, not display name.
assert.deepEqual(eventMemberships(fromNews.groups,'user:123').map(x=>[x.rank,x.score]),[[2,'1,000 pt']]);
assert.equal(eventMemberships(fromNews.groups,'ch:123').length,0);
assert.equal(eventMemberships(fromNews.groups,'user:999').length,0);
assert.equal(eventMemberships([{...fromNews.groups[0],collapsed:true}],'user:123').length,0);
assert.equal(eventMemberships([{...fromNews.groups[0],period:'ended'}],'user:123').length,0);
assert.equal(eventMemberships([{...fromNews.groups[0],note:'前回取得'}],'user:123').length,0);
assert.equal(eventMemberships([...fromNews.groups,{...fromNews.groups[0],title:'別イベント'}],'user:123').length,2);
console.log('Cumulative event membership: exact user ID, multiple events, ended/stale exclusion passed');

for(const layout of ['horizontal-full','horizontal-compact','vertical-full','vertical-compact']){assert.equal(normalizeCardLayout(layout),layout);assert.ok(html.includes('data-card-layout="'+layout+'"'));}
for(const bad of [null,undefined,'bad',{},'vertical'])assert.equal(normalizeCardLayout(bad),'horizontal-full');
assert.ok(html.includes('アクティブ（独自推定）'));assert.ok(html.includes('アクティブ（10分）'));assert.ok(html.includes('kanachin-ranking-card-layout-v1'));
console.log('Four persistent card modes, invalid preference fallback and clear active metrics passed');

const cardNews={status:'ok',checkedAt:now,rows:[{id:'lv123456',rank:2,giftRank:3,recent:[{key:'one',name:'テストギフト',point:100,at:now-1000}]}],events:[{id:'lv123456',key:'one',point:100,at:now-1000},{id:'lv123457',key:'other',point:9000,at:now}],revenueRankings:[{owner:'user:123',rank:2,points:129530}]};
const cardRow={id:'lv123456',userId:'123',gift:51760,nicoGiftLifetime:{schema:1,complete:false,points:129530,programs:7,since:now-86400000,checkedAt:now}};
const card=cardSupportData('nico',cardRow,false,cardNews,null,fromNews.groups,now);
assert.equal(card.gift,51760);assert.equal(card.current,20704);assert.equal(card.points,129530);assert.equal(card.total,51812);assert.equal(card.programs,7);assert.equal(card.rank,2);assert.equal(card.giftRank,3);assert.equal(card.recent.length,1);assert.equal(card.recent[0].amount,100);assert.equal(card.events[0].rank,2);
assert.equal(cardSupportData('nico',cardRow,true,cardNews,null,[],now).gift,null);
assert.equal(cardSupportData('nico',{...cardRow,nicoGiftEnabled:false},false,cardNews,null,[],now).current,null);
assert.equal(cardSupportData('nico',{id:'lv123456',gift:0},false,cardNews,null,[],now).current,0);
assert.equal(cardSupportData('nico',{id:'lv123456',userId:'999'},false,cardNews,null,[],now).points,null);
assert.equal(cardSupportData('nico',{id:'lv123456',userId:'123'},false,{...cardNews,checkedAt:now-300001},null,[],now).points,null);
const kickCardLedger={status:'ok',rows:[{id:'123',slug:'testkick',rank:1,kicks:333825,subscriptions:169,yen:639271,since:now-86400000,lastAt:now},{id:'456',slug:'other',rank:2,kicks:100,subscriptions:0,yen:100,since:now-10000,lastAt:now}]};
const kickCardNews={status:'ok',events:[{id:'one',channelId:'123',slug:'testkick',kind:'kicks',amount:100,at:now,currentRank:1,rankKnown:true,receivedRankKnown:true,receivedRank:1,move:'KEEP'},{id:'other',channelId:'456',slug:'other',kind:'kicks',amount:200,at:now}]};
const kc=cardSupportData('kick',{id:'testkick',channelId:'123'},false,kickCardNews,kickCardLedger,[],now);
assert.equal(kc.kicks,333825);assert.equal(kc.subs,169);assert.equal(kc.total,639271);assert.equal(kc.rank,1);assert.equal(kc.move,'KEEP');assert.equal(kc.recent.length,1);
assert.equal(cardSupportData('kick',{id:'testkick',channelId:'999'},false,kickCardNews,kickCardLedger,[],now).total,null);
assert.equal(cardSupportData('kick',{id:'testkick'},false,kickCardNews,kickCardLedger,[],now).total,639271);
assert.equal(cardSupportData('kick',{id:'testkick'},false,null,{status:'ok',rows:[{...kickCardLedger.rows[0],yen:null}]},[],now).total,null);
assert.ok(html.includes('.support-card{display:none}'));console.log('Detailed broadcaster support cards: current vs cumulative, zero vs missing, identity, dedup, stale and confirmed movement passed');

const nMetric=detailMetricData('nico',{...cardRow,visitors:3420,comments:1659,advertising:1089300,advertisingAt:now-18000,giftAt:now-109000,startedAt:new Date(now-4263000).toISOString(),nicoConcurrentEstimate:{value:288,at:now},activeEstimate:26,activeEstimateAt:now},false,new Date(now).toISOString(),null,null,now)[0].cells;
assert.deepEqual(nMetric.map(x=>x.value),[288,26,3420,1659,1089300,51760,20704,'01:11:03']);assert.equal(nMetric[4].stamp,now-18000);assert.equal(nMetric[5].stamp,now-109000);assert.equal(nMetric[2].note,'一覧取得時刻');
const freshness=new Function(core+';return metricFreshness;')();
assert.equal(freshness(0,now-59999,false,now).live,true);
assert.equal(freshness(1,now-60000,false,now).live,false);
assert.equal(freshness(1,now,true,now).live,false);
assert.equal(freshness(null,now,false,now).label,'未取得');
assert.equal(freshness(1,now+1,false,now).label,'取得時刻未確認');
assert.equal(freshness(1,now,false,now,true).label,'● LIVE（推定更新）');
assert.equal(freshness(1,now,false,now,false,false).live,false);
const individual=detailMetricData('nico',{...cardRow,visitors:1,visitorsAt:now-120000,comments:2,commentsAt:now-5000},false,new Date(now).toISOString(),null,null,now)[0].cells;
assert.equal(individual[2].stamp,now-120000);assert.equal(individual[3].stamp,now-5000);

const nStale=detailMetricData('nico',{...cardRow,visitors:0,advertising:0},true,new Date(now).toISOString(),null,null,now)[0].cells;assert.equal(nStale[0].value,null);assert.equal(nStale[2].value,0);assert.equal(nStale[2].previous,true);assert.equal(nStale[6].value,null);
const rateRow={id:'testkick',startedAt:new Date(now-3600000).toISOString(),viewers:4209,channelId:'123'};
const firstSample=viewerRateSample(null,{...rateRow,viewers:4109},now-60000);const rate=viewerRateSample(firstSample,rateRow,now);assert.equal(rate.rate,100);assert.equal(viewerRateSample(rate,rateRow,now).rate,100);assert.equal(viewerRateSample(rate,{...rateRow,startedAt:new Date(now-1000).toISOString()},now+10000).rate,null);assert.equal(viewerRateSample(rate,rateRow,now+300001).rate,null);
const km=detailMetricData('kick',{...rateRow,chatWindowSeconds:30,chatPartial:false,chatCounts:{30:31},sampledAt:new Date(now-9000).toISOString(),activeWindowSeconds:600,activePartial:false,activeUsers:175,activeSampledAt:new Date(now).toISOString(),giftedSubscriptions:12,kicksGift:1502,giftedSubscriptionsReceived:null,kickRevenueEstimate:{windowHours:24,totalJpy:2295,partial:true}},false,new Date(now).toISOString(),kickCardNews,rate,now);
assert.deepEqual(km[0].cells.map(x=>x.value),[4209,null,null,100,31,175,'01:00:00']);assert.deepEqual(km[1].cells.map(x=>x.value),[100,null,12]);assert.deepEqual(km[2].cells.map(x=>x.value),[1502,null,2295]);assert.match(km[2].cells[2].note,/一部/);
const unknown=detailMetricData('kick',{...rateRow,chatWindowSeconds:30,chatPartial:true,chatCounts:{30:99},activeWindowSeconds:60,activeUsers:99},false,new Date(now).toISOString(),null,null,now);assert.equal(unknown[0].cells[1].value,null);assert.equal(unknown[0].cells[2].value,null);assert.equal(unknown[0].cells[3].value,null);assert.equal(unknown[1].cells[0].value,null);
console.log('Detailed metric panels: actual sample ages, per-minute viewer rate, independent windows, partial gift receipts and missing vs zero passed');

for(const [label,key] of [['同時視聴者（推定）','eye'],['実質視聴者（推定）','eye'],['実力視聴者（推定）','eye'],['来場者','person'],['コメント','chat'],['アクティブ（10分）','group'],['広告（累計）','ad'],['ギフト（累計）','gift'],['ギフト収益（試算）','yen'],['配信時間','clock'],['KICKs（24時間）','bolt'],['有効ギフトサブスク','sub'],['視聴者増減／分','trend']]){assert.equal(cardSymbolKey(label),key);assert.ok(CARD_SYMBOLS[key]);}
assert.deepEqual(compactCardMetrics([{cells:nMetric}],'nico').map(x=>x.value),[288,26,1659,3420,1089300,51760,'01:11:03']);assert.deepEqual(compactCardMetrics(km,'kick').map(x=>x.value),[4209,null,null,175,31,100,1502,null,'01:00:00']);assert.ok(html.includes('aria-label'));assert.ok(html.includes('cardIconLegend'));console.log('Monochrome icon mapping, compact metrics, missing values and legend passed');

assert.ok(html.includes('<section class="card-icon-legend" aria-labelledby="cardIconLegendTitle">'));assert.ok(!html.includes('<details class="card-icon-legend">'));assert.ok(html.includes('ニコニコ｜記号の説明'));assert.ok(html.includes('renderPlatformLegend(platform)'));assert.ok(html.includes('platformLegendLabels'));assert.ok(html.includes('data-metric="realViewers"'));assert.ok(html.includes('data-metric="powerViewers"'));assert.equal(html.includes('KickTrends JP'),false);assert.equal(worker.includes('KickTrends JP'),false);assert.ok(!html.includes('✓ 認証済み'));assert.ok(html.includes('—＝未取得'));assert.ok(html.includes('0＝取得済みのゼロ'));assert.ok(html.includes('収益は試算であり、実際の収益ではありません'));console.log('Platform-specific icon legend and data-state explanation passed');

const participant={id:'lv123456',userId:'123',publicProfile:{id:'123'}};
assert.equal(cardEventMemberships('nico',participant,fromNews.groups,null,null,now)[0].rank,2);
assert.equal(cardEventMemberships('nico',{...participant,userId:'456'},fromNews.groups,null,null,now).length,0);
assert.equal(cardEventMemberships('nico',{...participant,channelId:'123'},fromNews.groups,null,null,now).length,0);
assert.equal(cardEventMemberships('nico',participant,fromNews.groups,{eventNews:{endedKeys:['ad-test']}},null,now).length,0);
const directEvent={status:'ok',checkedAt:now,rows:[{id:'lv123456',userId:'123',eventRanks:[{key:'another-ad',title:'広告企画',source:'official-api',scope:'event',rank:4,points:11660100,checkedAt:new Date(now).toISOString()}]}]};
assert.equal(cardEventMemberships('nico',participant,fromNews.groups,directEvent,null,now).length,2);
assert.equal(cardEventMemberships('nico',participant,[],directEvent,null,now)[0].score,'11,660,100 pt');
assert.equal(cardEventMemberships('nico',participant,[],directEvent,null,now+300001).length,0);
const liveEvent={live:{status:'ok',checkedAt:now,rows:[{phase:'live',japanDomestic:true,title:'国内イベント',url:'https://kick.com/events/test',liveChannels:['testkick']},{phase:'live',japanDomestic:false,title:'海外イベント',url:'https://kick.com/events/foreign',liveChannels:['testkick']}]}};
assert.equal(cardEventMemberships('kick',{id:'testkick'},[],null,liveEvent,now).length,1);
assert.equal(cardEventMemberships('kick',{id:'other'},[],null,liveEvent,now).length,0);
assert.equal(cardEventMemberships('kick',{id:'testkick'},[],null,liveEvent,now+180001).length,0);
assert.equal(cardEventMemberships('kick',{id:'testkick'},[],null,liveEvent,now)[0].rank,null);
assert.ok(html.includes('card-event-memberships'));console.log('Card event participation: exact ID, official fallback, multiple events, ended exclusion and confirmed domestic Kick live channels passed');

assert.deepEqual(compactCardMetrics([{cells:nMetric}],'nico').map(x=>x.label),['同時視聴者（推定）','アクティブ（独自推定）','コメント','来場者','広告（累計）','ギフト（累計）','配信時間']);assert.equal(compactCardMetrics(km,'kick').at(-1).label,'配信時間');assert.equal(compactCardMetrics(km,'kick').length,9);assert.deepEqual(compactCardMetrics(km,'kick').map(x=>x.label),['同時視聴者','実質視聴者（推定）','実力視聴者（推定）','アクティブ（10分）','チャット（30秒）','視聴者増減／分','KICKs（24時間）','ギフトサブ（24時間）','配信時間']);

const nExtra=supplementalCardMetrics([{title:'視聴・コメント・ギフト',cells:nMetric}],'nico');assert.deepEqual(nExtra.flatMap(g=>g.cells.map(x=>x.label)),['ギフト収益（試算）']);const kExtra=supplementalCardMetrics(km,'kick');assert.equal(kExtra.flatMap(g=>g.cells).length,4);assert.deepEqual(kExtra.flatMap(g=>g.cells.map(x=>x.value)),[100,null,12,2295]);for(const [p,groups] of [['nico',[{cells:nMetric}]],['kick',km]]){const all=[...compactCardMetrics(groups,p),...supplementalCardMetrics(groups,p).flatMap(g=>g.cells)];assert.equal(new Set(all.map(x=>x.label)).size,groups.flatMap(g=>g.cells).length);assert.equal(all.length,groups.flatMap(g=>g.cells).length);}console.log('Shared compact metric line with all supplemental details and no duplicate metrics passed');

const stock=rankStockData({recentRankHistory:[{at:now-610000,rank:99},{at:now-590000,rank:15},{at:now-540000,rank:12},{at:now-480000,rank:14},{at:now-420000,rank:14},{at:now-360000,rank:9,break:true},{at:now-300000,rank:8},{at:now-300000,rank:1},{at:now-1000,rank:7},{at:now+1,rank:1}]},'nico',now);assert.equal(stock.count,7);assert.equal(stock.best,7);assert.equal(stock.latest,7);assert.deepEqual(stock.points.map(x=>x.move),['unknown','up','down','keep','unknown','up','unknown']);assert.equal(stock.points.filter(x=>x.comparable).length,4);assert.ok(stock.points.every(x=>x.x>=3&&x.x<=97&&x.y>=3&&x.y<=25));assert.equal(rankStockData({recentRankHistory:[{at:now,rank:51}]},'kick',now).count,0);assert.equal(rankStockData({recentRankHistory:[{at:now-600001,rank:1}]},'nico',now).count,0);assert.equal(rankStockData({},'nico',now).best,null);assert.equal(rankStockData({recentRankHistory:[{at:now,rank:50}]},'kick',now).points[0].y,25);console.log('Stock-style real rank history: ten-minute cutoff, direction, gap, duplicate, platform bounds and missing data passed');

assert.equal(accountAvatar({publicProfile:{id:'12345'}},'nico'),'https://img.nicoprofile.nimg.jp/usericon/1/12345.jpg');assert.equal(accountAvatar({providerKind:'channel',channelId:'123'},'nico'),'https://secure-dcdn.cdn.nimg.jp/comch/channel-icon/64x64/ch123.jpg');assert.equal(accountAvatar({publicProfile:{avatar:'https://files.kick.com/test.jpg'}},'kick'),'https://files.kick.com/test.jpg');assert.equal(accountAvatar({publicProfile:{avatar:'https://evil.example/test.jpg'}},'kick'),null);assert.equal(accountAvatar({id:'testkick'},'kick'),null);assert.ok(html.includes("rankWithTrend(rk,r,platform,now,stale)"));assert.ok(html.includes("rankWithTrend(rank,x.r,platform,now,staleFrame(f,now))"));assert.ok(html.includes('account-icon-placeholder'));console.log('Rank-adjacent charts and account avatar validation passed');

assert.equal(podiumRank(1),1);assert.equal(podiumRank(2),2);assert.equal(podiumRank(3),3);assert.equal(podiumRank(4),null);assert.equal(podiumRank(0),null);assert.equal(podiumRank('1'),null);assert.ok(html.includes('linear-gradient(105deg,#ff8700,#ffda24)'));assert.ok(html.includes('linear-gradient(105deg,#5389b6,#b2c1d8)'));assert.ok(html.includes('linear-gradient(105deg,#79391d,#caa18a)'));assert.ok(html.includes('rankNumber(x.originalRank)'));assert.ok(!html.includes('.list li:first-child .rank'));console.log('Legacy podium colors and actual rank based medals passed');

const teamFixture={id:'teamtest',name:'配信者',publicProfile:{teams:[{name:'キッカーズ',official:false},{name:'キッカーズ',official:true},{name:'イルカの輪',official:false},{name:'',official:true}]}};assert.deepEqual(cardKickTeams(teamFixture,'kick'),[{name:'キッカーズ',official:true},{name:'イルカの輪',official:false}]);assert.deepEqual(cardKickTeams(teamFixture,'nico'),[]);assert.deepEqual(cardKickTeams({},'kick'),[]);assert.equal(discoveryMatches(teamFixture,'イルカの輪'),true);assert.equal(discoveryMatches(teamFixture,'スキッパーズ'),false);assert.ok(html.includes('kickTeamBlock(r,p)'));assert.ok(html.includes('参考掲載情報・公式未確認'));console.log('Kick team card labels, source status, duplicate protection and discovery search passed');

const backupFrame={...f,home:false,fetchedAt:new Date(now-1000).toISOString()},oldHome={...f,stale:true,fetchedAt:new Date(now-100000).toISOString()};assert.equal(selectSharedFrame(f,backupFrame,null,now),f);assert.equal(selectSharedFrame(null,backupFrame,f,now),f);assert.equal(selectSharedFrame(oldHome,backupFrame,null,now),backupFrame);assert.equal(selectSharedFrame(null,null,f,now+180001).stale,true);assert.equal(selectSharedFrame(null,null,f,now+900001),null);assert.equal(selectSharedFrame({...f,fetchedAt:new Date(now-10000).toISOString()},backupFrame,f,now),f);assert.equal(selectSharedFrame(null,{...backupFrame,stale:true},oldHome,now).stale,true);const kppFixture={kickKppEstimate:{participation:'confirmed',participationCheckedAt:now,status:'estimated',jpy:1200,observedSeconds:1200}};assert.deepEqual(cardKppStatus(kppFixture,now),{label:'KPP参加確認済み',estimate:1200,seconds:1200});assert.equal(cardKppStatus(kppFixture,now+31*86400000).estimate,null);assert.equal(cardKppStatus({kickVerified:true},now),null);assert.equal(cardKppStatus({kickKppEstimate:{participation:'reference',status:'estimated',jpy:100}},now).estimate,null);for(const endpoint of ['/api/home-ranking-data','/api/rankings-snapshot','/api/nico-gift-news','/api/nico-gift-events','/api/kick-gift-news','/api/kick-gift-ranking','/api/kick-events','/api/thumb-history','/api/ranking-page'])assert.ok(html.includes(endpoint));console.log('Migration guard: existing routes, home preference, monotonic snapshots, bounded stale fallback and KPP separate from verification passed');

const pressFixture={coverage:['comments','audio','video'],intervals:Object.fromEntries(['comments','audio','video'].map(k=>[k,{from:started,to:now}])),newspaper:{headline:'配信の様子',body:'コメント・音声・映像の分析記事'},news:{category:'視聴者の反応',headline:'反応の変化',body:'観測範囲の速報',reason:'AI選定',references:['comments']}};const pressDoc={...publicDoc,rows:[{...publicDoc.rows[0],journalism:pressFixture}]};assert.equal(journalismItems(publicDoc,live,'nico',now).news.length,0);assert.equal(journalismItems(pressDoc,live,'nico',now).news[0].headline,'反応の変化');assert.equal(journalismItems(pressDoc,live,'nico',now).papers[0].body,'コメント・音声・映像の分析記事');assert.equal(journalismItems({...pressDoc,rows:[{...pressDoc.rows[0],journalism:{...pressFixture,coverage:['comments']}}]},live,'nico',now).papers.length,0);assert.equal(journalismItems(pressDoc,live,'nico',now+90001).news.length,0);assert.ok(html.includes('data-metric="aiPaper"'));assert.ok(html.includes('id="aiTopNews"'));assert.ok(html.includes('id="aiTopPaper"'));assert.ok(html.includes('cardJournalism(r,reports)'));

assert.equal(discoveryMatches({headline:'新企画',body:'本文の検索対象'},'検索対象'),true);assert.equal(journalismItems(pressDoc,live,'nico',now).papers[0].context.startedAt,started);assert.equal(journalismItems(pressDoc,live,'nico',now).papers[0].context.visitors,null);assert.ok(html.includes('paper-masthead'));assert.ok(html.includes('paper-article'));assert.ok(html.includes('配信サムネイル（記事の観測時点と異なる場合があります）'));assert.ok(html.includes('openPaper(r.id)'));console.log('Newspaper reading layout, body search and honest live statistics passed');

const heading=new Function(core+';return rankingHeading;')();assert.equal(heading('kick'),'Kick｜総合勢い LIVE 順位速報');assert.equal(heading('nico',{kind:'event',category:'ad-campaign',title:'ニコニ広告｜おせち'}),'ニコニ広告イベント順位速報｜おせち');assert.equal(heading('nico',{kind:'adTotal'}),'ニコニコ｜累計ニコニ広告順位速報');assert.equal(heading('kick',{unranked:true,title:'開催中'}),'Kick｜公式イベント 開催中');

const officialNews=new Function(core+';return officialMovementNews;')();const officialFixture={key:'gift',userId:'123',title:'公式ギフト',name:'参加者',metric:'gift',period:'active',at:now,rank:2,previousRank:2,points:100,deltaPoints:10};assert.deepEqual(officialNews({status:'ok',checkedAt:now,eventNews:{changes:[officialFixture,{...officialFixture,key:'ad',metric:'advertising',rank:1,points:200},{...officialFixture,key:'down',rank:3},{...officialFixture,key:'ended',period:'ended'},{...officialFixture,key:'missing',previousRank:null}]}},now).map(x=>[x.change,x.points]),[[0,100],[1,200],[-1,100]]);assert.equal(officialNews({status:'ok',checkedAt:now,rows:[{rankChange:9}]},now).length,0);

assert.equal(cardSymbolKey('ユーザーレベル'),'level');assert.equal(cardSymbolKey('ユーザーID'),'id');assert.equal(cardSymbolKey('ギフトサブスク'),'sub');assert.match(CARD_SYMBOLS.sub,/M12 5v2/);assert.match(CARD_SYMBOLS.level,/M3 14h18/);assert.match(CARD_SYMBOLS.id,/M8 2h8/);assert.ok(html.includes("'順位・実績','ユーザーレベル','プレミアム','ユーザーID'"));

const {rankTransition,compareRankSnapshot}=new Function(core+';return {rankTransition,compareRankSnapshot}')();assert.equal(rankTransition(10,5),'▲ UP 10位→5位');assert.equal(rankTransition(5,10),'▽ DOWN 5位→10位');assert.equal(rankTransition(5,5),'KEEP 5位→5位');assert.equal(rankTransition(null,5),'—');const metricHistory=new Map();const rows10=[{id:'a',rank:10}],rows5=[{id:'a',rank:5}];assert.equal(compareRankSnapshot(metricHistory,'nico|viewers',1,rows10,true,'home').get('a'),'—');assert.equal(compareRankSnapshot(metricHistory,'nico|active',2,rows5,true,'home').get('a'),'—');assert.equal(compareRankSnapshot(metricHistory,'nico|viewers',2,rows5,true,'home').get('a'),'▲ UP 10位→5位');assert.equal(compareRankSnapshot(metricHistory,'nico|viewers',2,rows5,true,'home').get('a'),'▲ UP 10位→5位');assert.equal(compareRankSnapshot(metricHistory,'nico|viewers',3,rows10,true,'backup').get('a'),'—');

const {rankingAvatar,rankingAvatarIndex}=new Function(core+';return {rankingAvatar,rankingAvatarIndex}')();const sideNico=rankingAvatarIndex([{id:'lv12345',userId:'456'}],'nico'),sideKick=rankingAvatarIndex([{id:'testkick',channelId:'123',avatar:'https://files.kick.com/avatar.jpg'}],'kick');assert.equal(rankingAvatar({url:'https://live.nicovideo.jp/watch/lv12345'},'nico',sideNico),'https://img.nicoprofile.nimg.jp/usericon/0/456.jpg');assert.equal(rankingAvatar({url:'https://www.nicovideo.jp/user/123'},'nico'),'https://img.nicoprofile.nimg.jp/usericon/0/123.jpg');assert.equal(rankingAvatar({url:'https://ch.nicovideo.jp/ch123'},'nico'),'https://secure-dcdn.cdn.nimg.jp/comch/channel-icon/64x64/ch123.jpg');assert.equal(rankingAvatar({url:'https://kick.com/testkick'},'kick',sideKick),'https://files.kick.com/avatar.jpg');assert.equal(rankingAvatar({channelId:'123'},'kick',sideKick),'https://files.kick.com/avatar.jpg');assert.equal(rankingAvatar({name:'testkick',avatar:'https://evil.invalid/x.jpg'},'kick',sideKick),null);

const {supportReceipts,supportForOwner,supportItemImage}=new Function(core+';return {supportReceipts,supportForOwner,supportItemImage}')();const sideReceipt={key:'receipt',id:'lv12345',userId:'123',point:100,at:now-1000,name:'試験ギフト',thumbnail:'https://ir.cdn.nimg.jp/res/nage/thumbnail/abc.png',status:'observed'},sideDoc={status:'ok',checkedAt:now,events:[sideReceipt,{...sideReceipt,key:'wrong-owner',userId:'456'}],revenueNews:[sideReceipt],rows:[{id:'lv12345',userId:'123'}],adNews:{status:'ok',events:[{id:'lv12345',key:'ad1',userId:'123',delta:25,points:200,at:now-1000,source:'公式一覧'}]}};const sideReceipts=supportReceipts(sideDoc,now);assert.equal(sideReceipts.length,2);assert.equal(supportForOwner(sideReceipts,'123','gift',now,{period:'active'})[0].image,sideReceipt.thumbnail);assert.equal(supportForOwner(sideReceipts,'123','advertising',now,{period:'active'})[0].image,null);assert.equal(supportForOwner(sideReceipts,'123','gift',now,{period:'ended'}).length,0);assert.equal(supportForOwner(sideReceipts,'456','gift',now).length,0);assert.equal(supportItemImage('https://evil.invalid/a.png'),null);

{
 const {giftMovementRanking:rankGift,compareRankSnapshot:compareGift}=new Function(core+';return {giftMovementRanking,compareRankSnapshot}')();
 const giftDoc={status:'ok',checkedAt:now,revenueRankings:[{owner:'user:111',name:'A',rank:5,points:100},{owner:'user:222',name:'B',rank:2,points:300},{owner:'user:333',name:'C',rank:3,points:200}],events:[{id:'lv12345',userId:'111',key:'new-receipt',at:now,point:50,name:'試験ギフト',thumbnail:'https://ir.cdn.nimg.jp/res/nage/thumbnail/a.png'}]};
 const first=rankGift('nico',giftDoc,giftDoc,now);assert.deepEqual(first.rows.map(r=>r.rank),[2,3,5]);assert.equal(first.rows[2].items.length,1);assert.equal(first.rows[2].savedIncome,40);const history=new Map();compareGift(history,'nico',now,first.rows,true);const later={...giftDoc,checkedAt:now+1000,revenueRankings:[{owner:'user:111',name:'A',rank:2,points:400},{owner:'user:222',name:'B',rank:5,points:300},{owner:'user:333',name:'C',rank:3,points:350}]};const next=rankGift('nico',later,later,now+1000);const movement=compareGift(history,'nico',now+1000,next.rows,true);assert.equal(movement.get('user:111'),'▲ UP 5位→2位');assert.equal(movement.get('user:222'),'▽ DOWN 2位→5位');assert.equal(movement.get('user:333'),'KEEP 3位→3位');assert.equal(rankGift('nico',giftDoc,{...giftDoc,status:'stale'},now).fresh,false);
}

assert.ok(html.includes('Nico-inspired light edition'));assert.ok(html.includes('body[data-platform=nico] .nav button[aria-pressed=true]'));assert.ok(html.includes('body[data-platform=nico] .side #bulletinLanes .bulletin-label'));console.log('Nico-only visual theme checks passed');

const legendFn=new Function(core+';return nicoLegendAchievement;')();const legendRow={userId:'123',publicProfile:{id:'123',legend:true,achievement:'代表実績'}};assert.equal(legendFn(legendRow,'nico'),'代表実績');assert.equal(legendFn(legendRow,'kick'),null);assert.equal(legendFn({...legendRow,userId:'456'},'nico'),null);assert.equal(legendFn({userId:'123',publicProfile:{id:'123',achievement:'代表実績'}},'nico'),null);assert.ok(html.includes('navIconLabels'));console.log('Identity-bound legend and navigation icon checks passed');

const evidenceFn=new Function(core+';return pressEvidence;')();assert.deepEqual(evidenceFn(pressFixture,['comments','metrics','comments','unknown'],started,now),[{key:'comments',label:'コメント',from:started,to:now},{key:'metrics',label:'集計数値'}]);assert.deepEqual(evidenceFn({...pressFixture,intervals:{comments:{from:started-1,to:now}}},['comments'],started,now),[{key:'comments',label:'コメント'}]);assert.equal(journalismItems(pressDoc,live,'nico',now).news[0].evidence[0].key,'comments');console.log('News source labels and observation intervals passed');

const sceneFn=new Function(core+';return paperSceneFrames;')();const sceneStart=now-60000,sceneDoc={schema:1,startedAt:sceneStart,frames:Array.from({length:7},(_,i)=>({id:String(i).repeat(32),at:sceneStart+i*10000,elapsed:i*10}))};assert.deepEqual(sceneFn(sceneDoc,{context:{startedAt:sceneStart},at:now-10000},now).map(x=>x.elapsed),[0,20,30,50]);assert.equal(sceneFn(sceneDoc,{context:{startedAt:sceneStart+1},at:now},now).length,0);assert.equal(sceneFn(sceneDoc,{context:{startedAt:sceneStart},at:now+1},now).length,0);console.log('Newspaper saved scene selection passed');

const timelineFn=new Function(core+';return pressTimeline;')();const keyFn=new Function(core+';return pressArticleKey;')();const testPress={id:'lv123456',context:{startedAt:started},at:now,approvedAt:now,headline:'記事',body:'本文',evidence:[{key:'comments',label:'コメント',from:started,to:now},{key:'audio',label:'音声',from:started-1,to:now},{key:'video',label:'映像',from:started,to:now+1}]};assert.deepEqual(timelineFn(testPress),[{at:started,labels:['放送開始','コメント観測開始']},{at:now,labels:['記事の観測時点','コメント観測終了']}]);assert.notEqual(keyFn(testPress,'nico','paper'),keyFn(testPress,'kick','paper'));assert.notEqual(keyFn(testPress,'nico','paper'),keyFn({...testPress,body:'別記事'},'nico','paper'));console.log('Press timeline and session-specific state keys passed');

const independentAdapter=new Function(worker.slice(worker.indexOf('function safeNextProfile('),worker.indexOf('function homeThumbnailTarget('))+';return enhancedHomeFrames;')();const independentStamp=new Date(now).toISOString(),independentBase={server:'LIVE Ranking Server',mode:'hybrid-v0.5.172',status:'partial',updatedAt:independentStamp,niconicoSource:'ニコニコ生放送・公式直接取得',niconicoFetchedAt:independentStamp,niconicoStale:false,kickFetchedAt:independentStamp,kickStale:false,niconico:[{id:'lv123456',active10m:99,activeEstimate:12,activeEstimateAt:now}],kick:[{id:'channel1',viewers:50,startedAt:new Date(now-60000).toISOString(),activeUsers:20,activeWindowSeconds:600,activePartial:true,viewerAssessment:{schema:1,source:'kanachin-ai',status:'estimated',startedAt:now-60000,observedAt:now,baseViewers:50,suspectedInflated:5,raidAdjustment:10,confidence:75,model:'viewer-v1',evidence:['viewer-change','chat-activity','raid-signal']}}]};const bothIndependent=independentAdapter(independentBase,now);assert.equal(bothIndependent.frames.nico.entries[0].activeEstimate,12);assert.equal(bothIndependent.frames.kick.entries[0].activeUsers,null);assert.equal(bothIndependent.frames.kick.entries[0].viewerAssessment.suspectedInflated,5);assert.equal(bothIndependent.frames.kick.entries[0].viewerAssessment.startedAt,now-60000);assert.equal(bothIndependent.frames.kick.entries[0].viewerAssessment.raidAdjustment,10);const badAssessment=independentAdapter({...independentBase,kick:[{...independentBase.kick[0],viewerAssessment:{...independentBase.kick[0].viewerAssessment,baseViewers:49}}]},now);assert.equal(badAssessment.frames.kick.entries[0].viewerAssessment,undefined);const futureAssessment=independentAdapter({...independentBase,kick:[{...independentBase.kick[0],viewerAssessment:{...independentBase.kick[0].viewerAssessment,observedAt:now+1}}]},now);assert.equal(futureAssessment.frames.kick.entries[0].viewerAssessment,undefined);const preSessionAssessment=independentAdapter({...independentBase,kick:[{...independentBase.kick[0],viewerAssessment:{...independentBase.kick[0].viewerAssessment,observedAt:now-60001}}]},now);assert.equal(preSessionAssessment.frames.kick.entries[0].viewerAssessment,undefined);const skewedAssessment=independentAdapter({...independentBase,kickFetchedAt:new Date(now+1000).toISOString(),kick:[{...independentBase.kick[0],viewerAssessment:{...independentBase.kick[0].viewerAssessment,observedAt:now+1}}]},now);assert.equal(skewedAssessment.frames.kick.entries[0].viewerAssessment,undefined);const lateSnapshotAssessment=independentAdapter({...independentBase,kickFetchedAt:new Date(now-1000).toISOString()},now);assert.equal(lateSnapshotAssessment.frames.kick.entries[0].viewerAssessment,undefined);assert.equal(bothIndependent.partial,false);const nicoOnly=independentAdapter({...independentBase,kick:undefined},now);assert.equal(nicoOnly.partial,true);assert.equal(nicoOnly.frames.nico.entries.length,1);assert.equal(nicoOnly.frames.kick,undefined);const kickOnly=independentAdapter({...independentBase,niconicoSource:'未取得'},now);assert.equal(kickOnly.partial,true);assert.equal(kickOnly.frames.kick.entries.length,1);assert.equal(kickOnly.frames.nico,undefined);assert.equal(independentAdapter({...independentBase,niconico:undefined,kick:undefined},now),null);assert.deepEqual(rankRows({...f,entries:[{id:'lv123456',rankChange:5,held:true},{id:'lv123457',rankChange:4,scoreProvisional:true},{id:'lv123458',rankChange:3}]},'nico','hot',now).map(x=>x.r.id),['lv123458']);console.log('Independent home platform failover, Nico estimate and provisional hot rank passed');


{
 const {extraResponseUsable:usable,extraFor:read}=new Function(core+';return {extraResponseUsable,extraFor}')();
 const kick={status:'ok',rows:[{id:'12',rank:1,slug:'test',since:now-10000,lastAt:now,kicks:10,subscriptions:0,yen:100}]};
 assert.equal(usable('kick','revenue',kick,now),true);
 assert.equal(usable('kick','revenue',{status:'unavailable',rows:[]},now),false);
 assert.equal(usable('kick','revenue',{status:'ok'},now),false);
 assert.equal(usable('kick','revenue',{status:'ok',rows:[]},now),true);
 assert.equal(usable('nico','events',{status:'pending',events:[]},now),false);
 assert.equal(usable('nico','events',{status:'partial',events:[]},now),true);
 assert.equal(usable('nico','revenue',{status:'ok',checkedAt:now,revenueRankings:[]},now),true);
 assert.equal(usable('nico','adTotal',{status:'ok',checkedAt:now},now),false);
 assert.equal(usable('kick','events',{live:{status:'unavailable',rows:[]},upcoming:{status:'unavailable',rows:[]}},now),false);
 assert.equal(usable('kick','events',{live:{status:'ok',checkedAt:now,rows:[]}},now),true);
 const cache=new Map([['kick|revenue',{doc:kick,failed:true}]]);
 const retained=read('kick','revenue',cache,null,now);
 assert.equal(retained.groups[0].rows[0].rank,1);
 assert.match(retained.groups[0].note,/前回取得.*再接続待ち/);
 assert.doesNotMatch(read('kick','revenue',new Map([['kick|revenue',{doc:kick}]]),null,now).groups[0].note,/再接続待ち/);
 console.log('Supplemental ranking API failure: previous rows, explicit stale state, valid empty and malformed data checks passed');
}

{
 const {mergeExtraEntry:merge,extraFor:read}=new Function(core+';return {mergeExtraEntry,extraFor}')();
 const live={status:'ok',checkedAt:now-1000,rows:[{phase:'live',japanDomestic:true,title:'開催中試験',url:'https://kick.com/events/live-test'}]},upcoming={status:'ok',checkedAt:now-2000,rows:[{phase:'upcoming',japanDomestic:true,title:'開催予定試験',url:'https://kick.com/events/upcoming-test'}]};
 const previous={doc:{live,upcoming}},partial=merge('kick','events',previous,{live:{...live,checkedAt:now},upcoming:{status:'unavailable',rows:[]}},now);
 assert.equal(partial.partial,true);assert.equal(partial.doc.live.status,'ok');assert.equal(partial.doc.upcoming.status,'stale');assert.equal(partial.doc.upcoming.checkedAt,upcoming.checkedAt);
 const groups=read('kick','events',new Map([['kick|events',partial]]),null,now);assert.equal(groups.groups.length,2);assert.equal(groups.groups[1].rows[0].name,'開催予定試験');assert.match(groups.groups[1].note,/前回取得/);assert.match(groups.note,/一部イベント再取得待ち/);
 const empty=merge('kick','events',partial,{live:{status:'ok',checkedAt:now,rows:[]},upcoming:{status:'ok',checkedAt:now,rows:[]}},now);assert.equal(empty.partial,false);assert.equal(empty.doc.upcoming.rows.length,0);
 const older=merge('kick','events',previous,{live:{status:'ok',checkedAt:now-5000,rows:[]}},now);assert.equal(older.doc.live.rows.length,1);
 const expired=merge('kick','events',previous,null,now+3600000);assert.equal(Object.keys(expired.doc).length,0);
 const ledger={doc:{status:'ok',checkedAt:now-1000,revenueRankings:[{owner:'user:123',rank:1,name:'配信者',points:100}],adRankings:[]}};
 const incoming={status:'ok',checkedAt:now,adRankings:[]};
 const retained=merge('nico','revenue',ledger,incoming,now);assert.equal(retained.failed,true);assert.equal(retained.doc.revenueRankings[0].points,100);
 assert.equal(merge('nico','adTotal',ledger,incoming,now).failed,undefined);
 assert.equal(merge('nico','revenue',ledger,{status:'ok',checkedAt:now-2000,revenueRankings:[]},now).doc.revenueRankings.length,1);
 assert.equal(merge('nico','revenue',ledger,{status:'ok',checkedAt:now,revenueRankings:[]},now).doc.revenueRankings.length,0);
 console.log('Independent Kick event phases and Nico ledgers: partial, late, expired, valid empty, and recovery checks passed');
}

{
 const evt={key:'fresh-test',title:'公式試験',url:'https://koken.nicovideo.jp/campaign/event/fresh-test',status:'ok',period:'active',fetchedAt:new Date(now-200000).toISOString(),rows:[{rank:1,userId:'123',name:'旧首位',points:100}]},base={status:'ok',events:[evt]};
 const r={key:evt.key,scope:'event',metric:'gift',period:'active',at:now,userId:'456',rank:1,points:200,name:'新首位',title:evt.title};
 const news=eventNews=>({status:'ok',checkedAt:now,eventNews});
 const full=officialEventGroups(base,news({latestStandings:[r,{...r,userId:'789',name:'同率首位'}]}),now);
 assert.deepEqual(full.groups[0].rows.map(x=>[x.id,x.rank]),[['456',1],['789',1]]);
 assert.equal(full.groups[0].at,now);assert.equal(full.groups[0].url,evt.url);
 const changeOnly=officialEventGroups(base,news({changes:[r]}),now);assert.equal(changeOnly.groups[0].rows[0].id,'123');assert.match(changeOnly.groups[0].note,/前回取得/);
 const wider={...base,events:[{...evt,rows:[...evt.rows,{rank:2,userId:'321',name:'旧二位',points:50}]}]};
 assert.equal(officialEventGroups(wider,news({latestStandings:[r]}),now).groups[0].rows.length,2);
 assert.equal(officialEventGroups(base,news({latestStandings:[{...r,stale:true}]}),now).groups[0].rows[0].id,'123');
 const final={...base,events:[{...evt,final:true,period:'ended'}]};assert.equal(officialEventGroups(final,news({latestStandings:[r]}),now).groups[0].rows[0].id,'123');assert.doesNotMatch(officialEventGroups(final,null,now).groups[0].note,/前回取得/);
 console.log('Official event freshness, equal ranks, change-only safety and final results passed');
}

{
 const {followerValue:fv}=new Function(core+';return {followerValue}')();
 const nico={id:'lv123456',userId:'123',publicProfile:{id:'123',checkedAt:now-1000,followers:120}};
 const kick={id:'testkick',publicProfile:{followers:300,followersReference:true,followersCheckedAt:now-1000}},officialKick={...kick,publicProfile:{followers:300,followersSource:'Kick公式サイト直接取得',followersCheckedAt:now-1000}};
 assert.equal(fv('nico',nico,now),120);assert.equal(fv('kick',kick,now),null);assert.equal(fv('kick',{...kick,publicProfile:{followers:300,followersSource:'Kick公式サイト直接取得',followersCheckedAt:now-1000}},now),300);
 assert.equal(fv('nico',{...nico,publicProfile:{...nico.publicProfile,followers:0}},now),0);
 assert.equal(fv('nico',{...nico,publicProfile:{...nico.publicProfile,id:'456'}},now),null);
 assert.equal(fv('nico',{...nico,publicProfile:{...nico.publicProfile,stale:true}},now),null);
 assert.equal(fv('nico',{...nico,publicProfile:{...nico.publicProfile,checkedAt:now+1}},now),null);
 assert.equal(fv('kick',{...kick,publicProfile:{...kick.publicProfile,followersCheckedAt:now-86400001}},now),null);
 assert.equal(fv('kick',{...kick,publicProfile:{...kick.publicProfile,followersSource:null}},now),null);
 assert.equal(fv('kick',{...kick,publicProfile:{...kick.publicProfile,followers:null}},now),null);
 assert.deepEqual(rankRows({...f,entries:[nico,{...nico,id:'lv123457',userId:'456',publicProfile:{id:'456',followers:200,checkedAt:now}},{id:'lv123458'}]},'nico','followers',now).map(x=>[x.r.id,x.v]),[['lv123457',200],['lv123456',120]]);
 assert.deepEqual(rankRows({...f,entries:[officialKick,{id:'missing'}]},'kick','followers',now).map(x=>x.v),[300]);
 assert.equal(profFn('kick',{kickFollowers161:{source:'KickTrends JP',value:100,checkedAt:now}},now).followersCheckedAt,null);assert.equal(profFn('kick',{kickFollowersSite:{source:'Kick公式サイト直接取得',value:100,checkedAt:now}},now).followersCheckedAt,now);
 assert.equal(profFn('kick',{kickFollowers161:{source:'unknown',value:100,checkedAt:now}},now).followersCheckedAt,null);
 console.log('Follower ranking: independent platforms, reference source, identity, freshness, zero and missing checks passed');
}

{
 const board=new Function(core+';return followerBoard')(),store=new Map();
 const baseTime=now-3000,n=(id,count,at,program='lv12345'+id)=>({id:program,userId:String(id),name:'配信者'+id,publicProfile:{id:String(id),followers:count,checkedAt:at}});
 const frame=(at,entries,extra={})=>({status:'ok',home:true,stale:false,fetchedAt:new Date(at).toISOString(),entries,...extra});
 const a=frame(baseTime,[n(1,100,baseTime),n(2,98,baseTime),n(3,80,baseTime),n(1,100,baseTime,'lv987654')]);
 const initial=board(a,'nico',now,store);assert.equal(initial.known,3);assert.ok(initial.rows.every(r=>r.change===null&&r.move==='—'));
 const b=frame(now-2000,[n(1,99,now-2000),n(2,103,now-2000),n(3,80,now-2000)]);
 const updated=board(b,'nico',now,store);assert.deepEqual(updated.rows.map(r=>[r.id,r.change,r.move]),[['2',5,'▲ UP 2位→1位'],['1',-1,'▽ DOWN 1位→2位'],['3',0,'KEEP 3位→3位']]);
 assert.deepEqual(board(b,'nico',now,store).rows,updated.rows);
 assert.deepEqual(board({...b,fetchedAt:new Date(now-1000).toISOString()},'nico',now,store).rows,updated.rows);
 const sameSample=board(frame(now-500,[n(1,99,now-2000),n(2,103,now-2000),n(3,80,now-2000)]),'nico',now,store);assert.equal(sameSample.rows[0].change,5);
 const late=board(frame(now,[n(1,99,now-2000),n(2,80,baseTime),n(3,80,now-2000)]),'nico',now,store);assert.equal(late.rows[0].count,103);assert.equal(late.rows[0].retained,true);assert.equal(late.rows[0].change,null);
 const stale=board({...b,stale:true},'nico',now,store);assert.equal(stale.fresh,false);assert.ok(stale.rows.every(r=>r.change===null&&r.move==='—'));
 const kick=board(frame(now,[{id:'channel1',name:'Kick test',publicProfile:{followers:500,followersSource:'Kick公式サイト直接取得',followersCheckedAt:now}}]),'kick',now,store);assert.equal(kick.rows[0].change,null);assert.equal(kick.rows[0].rank,1);
 const ties=board(frame(now,[n(1,50,now),n(2,50,now),n(3,30,now)]),'nico',now,new Map());assert.deepEqual(ties.rows.map(r=>r.rank),[1,1,3]);
 const conflict=board(frame(now,[n(1,50,now),n(1,51,now,'lv987654')]),'nico',now,new Map());assert.equal(conflict.known,0);
 const sourceSwitch=board(frame(now,[n(1,50,now)],{home:false}),'nico',now,store);assert.equal(sourceSwitch.rows[0].change,null);assert.equal(sourceSwitch.rows[0].move,'—');
 assert.ok(html.includes('id="followerMovementRows"'));assert.ok(html.includes('paintFollowerMovement(now);paintFollowerHistory(now);paintGiftMovement(now)'));
 console.log('Follower sidebar: unique accounts, changes, UP/DOWN/KEEP, repeated and older samples, stale frames, ties and platform isolation passed');
}

{
 const {followerBoard:board,restoreFollowerHistory:restore,encodeFollowerHistory:encode,followerHistoryRows:history}=new Function(core+';return {followerBoard,restoreFollowerHistory,encodeFollowerHistory,followerHistoryRows}')();
 const n=(at,count)=>({status:'ok',home:true,stale:false,fetchedAt:new Date(at).toISOString(),entries:[{id:'lv123456',userId:'123',publicProfile:{id:'123',followers:count,checkedAt:at}}]});
 const first=new Map();board(n(now-3000,100),'nico',now,first);
 const loaded=restore(JSON.parse(JSON.stringify(encode(first,now))),now);assert.equal(loaded.get('nico').rows.get('123').count,100);
 const next=board(n(now-2000,120),'nico',now,loaded);assert.equal(next.rows[0].change,20);assert.equal(next.rows[0].points.length,2);
 const repeat=board(n(now-1000,120),'nico',now,loaded);assert.equal(repeat.rows[0].change,0);assert.equal(history(repeat,loaded,'nico',now)[0].observedChange,20);
 assert.equal(history(repeat,loaded,'nico',now)[0].since,now-3000);
 const refreshed=restore(JSON.parse(JSON.stringify(encode(loaded,now))),now);const end=board(n(now,110),'nico',now,refreshed);assert.equal(end.rows[0].change,-10);assert.equal(history(end,refreshed,'nico',now)[0].observedChange,10);
 assert.equal(history({...end,fresh:false},refreshed,'nico',now).length,0);assert.equal(restore(encode(refreshed,now),now+86400001).size,0);
 assert.equal(restore({schema:1,platforms:[{p:'nico',source:'true',stamp:now,rows:[{id:'invalid',count:20,at:now,rank:1}]}]},now).size,0);
 assert.equal(restore({schema:0},now).size,0);
 assert.equal(board({...n(now,100),home:false},'nico',now,refreshed).rows[0].points.length,1);
 assert.ok(html.includes('kanachin-follower-history-v1'));assert.ok(html.includes('id="followerHistoryRows"'));
 console.log('Follower local history: reload continuity, net observed change, bounded expiry, source isolation and malformed storage guards passed');
}

{
 const {followerHistoryRows:history,normalizeFollowerPeriod:period}=new Function(core+';return {followerHistoryRows,normalizeFollowerPeriod}')();
 const row={id:'123',rank:1,count:200,at:now},data={fresh:true,rows:[row]};
 const store=new Map([['nico',{rows:new Map([['123',{points:[[now-72000000,100],[now-18000000,140],[now-1800000,180],[now,200]]}]])}]]);
 assert.deepEqual([1,6,24].map(p=>history(data,store,'nico',now,p)[0].observedChange),[20,60,100]);
 assert.deepEqual([1,6,24].map(p=>history(data,store,'nico',now,p)[0].samples),[2,3,4]);
 assert.equal(history(data,store,'nico',now,1)[0].since,now-1800000);
 assert.equal(history(data,store,'kick',now,24).length,0);
 assert.equal(history({...data,rows:[{...row,retained:true}]},store,'nico',now,24).length,0);
 assert.equal(history({...data,fresh:false},store,'nico',now,24).length,0);
 assert.equal(period('6'),6);assert.equal(period(null),24);assert.equal(period('invalid'),24);
 for(const p of [1,6,24])assert.ok(html.includes('data-follower-period="'+p+'"'));
 assert.ok(html.includes('kanachin-follower-period-v1'));
 console.log('Follower period rankings: one/six/24-hour observations, source isolation, stale exclusion and persistent controls passed');
}

{
 const {observePeriodFrame:observe,periodRankings:rank,savePeriodHistory:save,restorePeriodHistory:restore,periodMetricAvailable:available,normalizeRankingPeriod:normalize}=new Function(core+';return {observePeriodFrame,periodRankings,savePeriodHistory,restorePeriodHistory,periodMetricAvailable,normalizeRankingPeriod}')();
 const s=new Map(),start=now-7200000;
 const frame=(at,gift,score,place,more={})=>({status:'ok',home:true,fetchedAt:new Date(at).toISOString(),entries:[{id:'lv123456',name:'試験',startedAt:new Date(start).toISOString(),gift,advertising:gift*2,overallScore:score,rank:place,nicoConcurrentEstimate:{at,value:score*10},activeEstimate:score,activeEstimateAt:at,...more}]});
 observe(s,frame(now-5400000,100,50,5),'nico',now-5400000);
 observe(s,frame(now-1200000,170,80,3),'nico',now-1200000);
 observe(s,frame(now,200,60,2),'nico',now);
 assert.equal(rank(s,'nico','gift',1,now)[0].score,30);assert.equal(rank(s,'nico','gift',6,now)[0].score,100);assert.equal(rank(s,'nico','ad',24,now)[0].score,200);
 assert.equal(rank(s,'nico','momentum',1,now)[0].score,80);assert.equal(rank(s,'nico','viewers',1,now)[0].score,800);assert.equal(rank(s,'nico','active',1,now)[0].score,80);
 assert.equal(rank(s,'nico','hot',1,now)[0].score,1);assert.equal(rank(s,'nico','hot',6,now)[0].score,3);
 const loaded=restore(JSON.parse(JSON.stringify(save(s,now))),now);assert.deepEqual(rank(loaded,'nico','gift',24,now),rank(s,'nico','gift',24,now));
 observe(loaded,frame(now-1000,99999,99999,1),'nico',now);assert.equal(rank(loaded,'nico','gift',24,now)[0].score,100);
 observe(loaded,{...frame(now+1000,5,90,1),stale:true},'nico',now+1000);assert.equal(rank(loaded,'nico','gift',24,now+1000)[0].score,100);
 observe(loaded,frame(now+2000,5,90,1),'nico',now+2000);assert.equal(rank(loaded,'nico','gift',24,now+2000).length,0);
 observe(loaded,frame(now+3000,20,30,1,{startedAt:new Date(now+2000).toISOString()}),'nico',now+3000);assert.equal(rank(loaded,'nico','gift',1,now+3000).length,0);
 const other=restore(save(s,now),now);observe(other,{...frame(now+1000,500,99,1),home:false},'nico',now+1000);assert.equal(rank(other,'nico','gift',24,now+1000).length,0);
 assert.equal(rank(s,'kick','viewers',24,now).length,0);assert.equal(available('kick','gift'),false);assert.equal(available('nico','ai'),false);assert.equal(normalize('6'),6);assert.equal(normalize('invalid'),0);
 assert.equal(restore(save(s,now),now+86400001).size,0);assert.equal(restore({schema:0},now).size,0);
 for(const p of [0,1,6,24])assert.ok(html.includes('data-ranking-period="'+p+'"'));
 assert.ok(html.includes('id="periodRankingRows"'));
 console.log('Observed period rankings: windows, maxima, deltas, rank gains, source/session isolation, stale and reset safeguards passed');
}

{
 const {observeSupportPeriod:observe,supportPeriodGroups:groups,restoreSupportPeriod:restore,supportPeriodAvailable:available}=new Function(core+';return {observeSupportPeriod,supportPeriodGroups,restoreSupportPeriod,supportPeriodAvailable}')();
 const s=new Map(),epoch=now-86400000;
 const ledger=(at,gift,ad)=>({doc:{status:'ok',checkedAt:at,revenueRankings:[{owner:'user:123',rank:1,name:'試験',since:epoch,points:gift}],adRankings:[{owner:'user:123',rank:1,name:'試験',since:epoch,points:ad}]}});
 const sample=(at,gift,ad)=>{for(const m of ['revenue','adTotal'])observe(s,'nico',m,ledger(at,gift,ad),at);};
 sample(now-7200000,100,200);sample(now-1800000,170,250);sample(now,220,350);
 assert.equal(groups(s,'nico','revenue',1,now)[0].rows[0].score,50);
 assert.equal(groups(s,'nico','revenue',6,now)[0].rows[0].score,120);
 assert.equal(groups(s,'nico','adTotal',24,now)[0].rows[0].score,150);
 const event=(at,points,extra={})=>({doc:{status:'ok',events:[{key:'event-test',title:'試験イベント',period:'active',status:'ok',fetchedAt:at,start:epoch,rows:[{rank:1,userId:'123',name:'試験',points}],...extra}]}});
 observe(s,'nico','events',event(now-1800000,100),now-1800000);observe(s,'nico','events',event(now,300),now);
 assert.equal(groups(s,'nico','events',1,now)[0].rows[0].score,200);
 observe(s,'nico','events',event(now+1000,900,{final:true}),now+1000);
 assert.equal(groups(s,'nico','events',1,now+1000)[0].rows[0].score,200);
 const kick=(at,kicks,subscriptions,yen)=>({doc:{status:'ok',rows:[{id:'123',slug:'test',rank:1,since:epoch,lastAt:at,kicks,subscriptions,yen}]}});
 observe(s,'kick','revenue',kick(now-1800000,100,3,100),now-1800000);observe(s,'kick','revenue',kick(now,120,5,180),now);
 assert.deepEqual(groups(s,'kick','revenue',24,now).map(g=>[g.unit,g.rows[0].score]),[['KICKs',20],['件',2],['円',80]]);
 assert.equal(groups(s,'kick','events',24,now).length,0);assert.equal(available('kick','events'),false);
 const restored=restore(JSON.parse(JSON.stringify({schema:1,rows:[...s.values()]})),now);
 assert.deepEqual(groups(restored,'nico','revenue',24,now),groups(s,'nico','revenue',24,now));
 observe(restored,'nico','revenue',{...ledger(now+1000,999,0),failed:true},now+1000);assert.equal(groups(restored,'nico','revenue',24,now+1000)[0].rows[0].score,120);
 observe(restored,'nico','revenue',ledger(now-1000,999,0),now);assert.equal(groups(restored,'nico','revenue',24,now)[0].rows[0].score,120);
 observe(restored,'nico','revenue',ledger(now+2000,5,0),now+2000);assert.equal(groups(restored,'nico','revenue',24,now+2000).length,0);
 observe(restored,'nico','revenue',{doc:{status:'ok',checkedAt:now+3000,revenueRankings:[{owner:'user:123',rank:1,name:'試験',since:now+2000,points:10}]}},now+3000);assert.equal(groups(restored,'nico','revenue',24,now+3000).length,0);
 assert.equal(restore({schema:1,rows:[...s.values()]},now+86400001).size,0);
 assert.ok(html.includes('id="supportPeriodRows"'));assert.ok(html.includes('id="periodSupportRows"'));
 for(const p of [1,6,24])assert.ok(html.includes('data-support-period="'+p+'"'));
 console.log('Support period rankings: observed increments, official final preservation, Kick units, reset, reload, failures and expiry passed');
}

{
 const {observeReviewedAiPeriod:observe,reviewedAiPeriodGroups:groups,aiPeriodAvailable:available}=new Function(core+';return {observeReviewedAiPeriod,reviewedAiPeriodGroups,aiPeriodAvailable}')();
 const history=new Map(),frameAt=at=>({...live,home:true,stale:false,fetchedAt:new Date(at).toISOString()});
 const reviewed=(at,points,model='test',row=a)=>({schema:1,status:'ok',publication:'human-reviewed',generatedAt:at,expiresAt:at+90000,rows:[{...row,model,observedAt:at,generatedAt:at,approvedAt:at,expiresAt:at+300000,points,scores:{...row.scores,comments:points}}]});
 const old=now-30000,one=reviewed(old,18),two=reviewed(now,12);
 observe(history,one,frameAt(old),'nico',old);assert.equal(groups(history,one,frameAt(old),'nico',1,old).length,0);
 observe(history,two,frameAt(now),'nico',now);
 const result=groups(history,two,frameAt(now),'nico',1,now);assert.equal(result[0].rows[0].score,18);assert.equal(result[0].rows[0].max,20);assert.equal(result[0].rows[0].samples,2);
 observe(history,two,frameAt(now),'nico',now);assert.equal(groups(history,two,frameAt(now),'nico',6,now)[0].rows[0].samples,2);
 const other=reviewed(now,15,'other-model');observe(history,other,frameAt(now),'nico',now);assert.equal(groups(history,other,frameAt(now),'nico',24,now).length,0);
 assert.equal(groups(history,{...two,rows:[]},frameAt(now),'nico',24,now).length,0);
 assert.equal(groups(history,two,{...frameAt(now),home:false},'nico',24,now).length,0);
 assert.equal(groups(history,two,frameAt(now),'kick',24,now).length,0);
 assert.equal(groups(history,two,frameAt(now),'nico',24,now+90000).length,0);
 assert.equal(groups(history,{...two,publication:'review-required'},frameAt(now),'nico',24,now).length,0);
 assert.equal(groups(history,two,frameAt(now),'nico',0,now).length,0);
 assert.equal(available('ai'),true);assert.equal(available('recommend'),true);assert.equal(available('aiNews'),false);
 assert.ok(html.includes('id="periodAiRows"'));assert.ok(html.includes('observeReviewedAiPeriod(aiPeriodHistory,publicAi'));
 console.log('Reviewed AI periods: evidence/model separation, repeated observations, revoked/expired approval and platform isolation passed');
}

{
 const moves=new Function(core+';return periodMovementRows')(),s=new Map();
 const r=(id,rank,score,until=now,since=now-5000,startedAt=now-60000)=>({id,rank,score,until,since,startedAt});
 const first=moves(s,'nico|1',[r('a',1,20,now-2000),r('b',2,10,now-2000),r('c',3,5,now-2000)],'home',now);assert.ok(first.every(x=>x.move==='—'&&x.scoreChange===null));
 const next=[r('b',1,30),r('a',2,15),r('c',3,5)];
 const second=moves(s,'nico|1',next,'home',now);
 assert.deepEqual(second.map(x=>[x.move,x.scoreChange]),[['▲ UP 2位→1位',20],['▽ DOWN 1位→2位',-5],['KEEP 3位→3位',0]]);
 assert.deepEqual(moves(s,'nico|1',next,'home',now),second);
 assert.ok(moves(s,'nico|6',next,'home',now).every(x=>x.move==='—'));
 assert.ok(moves(s,'kick|1',next,'home',now).every(x=>x.scoreChange===null));
 assert.equal(moves(s,'nico|1',[r('b',1,30,now,now-5000,now-1000)],'home',now)[0].scoreChange,null);
 assert.equal(moves(s,'nico|1',[r('b',1,30,now,now-5000,now-1000)],'backup',now)[0].move,'—');
 moves(s,'nico|1',[],'backup',now);assert.equal(moves(s,'nico|1',next,'backup',now)[0].scoreChange,null);
 const epoch1={id:'user:123',rank:1,score:10,until:now-1000,since:now-5000,epoch:now-86400000};
 moves(s,'ledger',[epoch1],'observed',now);
 assert.equal(moves(s,'ledger',[{...epoch1,epoch:now-1000,until:now,score:100}],'observed',now)[0].scoreChange,null);
 assert.equal(moves(s,'ledger',[{...epoch1,epoch:now-1000,until:now-500,score:200}],'observed',now)[0].scoreChange,null);
 assert.ok(html.includes('periodMoveLabel(r)'));assert.ok(html.includes('signedFmt(r.observedChange)'));
 console.log('Shared period moves: UP/DOWN/KEEP, signed changes, repeats, periods, platforms, sessions, sources and ledger epochs passed');
}

{
 const trend=new Function(core+';return periodTrend')();
 const sample=[[now-3600000,100],[now-1200000,120],[now-600000,110],[now,110]];
 const delta=trend(sample,'delta',1,now);
 assert.deepEqual(delta.points.map(x=>x.value),[0,20,10,10]);
 assert.deepEqual(delta.segments.map(x=>x.move),['down','keep']);
 assert.equal(delta.min,0);assert.equal(delta.max,20);
 assert.equal(delta.points[0].x,4);assert.equal(delta.points.at(-1).x,116);
 assert.deepEqual(trend([[now-2000,3],[now-1000,1],[now,2]],'rank',1,now).segments.map(x=>x.move),['up','down']);
 assert.deepEqual(trend([[now-1000,7],[now,7]],'value',1,now).points.map(x=>x.y),[14,14]);
 assert.equal(trend([[now-3600001,50],[now,10]],'value',1,now).points.length,0);
 assert.equal(trend([[now-1000,null],[now,10]],'value',1,now).points.length,0);
 assert.equal(trend([[now-1000,10],[now-1000,20],[now,30],[now+1,50]],'value',1,now).points.length,2);
 assert.equal(trend(sample,'value',0,now).points.length,0);
 assert.ok(html.includes('periodTrendNode(r)'));assert.ok(html.includes('観測間隔が長い箇所は線を接続しません'));
 console.log('Period sparklines: observed values, cumulative changes, rank direction, gaps, flat lines, cutoff and malformed samples passed');
}

{
 const begin=worker.indexOf('const SERVER_PERIOD_BUCKET='),end=worker.indexOf('export default {async scheduled',begin);
 const {serverPeriodEnabled:enabled,serverPeriodRows:sample,serverPeriodAggregate:aggregate}=new Function(worker.slice(begin,end)+';return {serverPeriodEnabled,serverPeriodRows,serverPeriodAggregate}')();
 const start=now-3600000;
 const frame=(at,gift,score,rank,more={})=>({status:'ok',home:true,stale:false,fetchedAt:new Date(at).toISOString(),entries:[{id:'lv123456',startedAt:new Date(start).toISOString(),name:'A',overallScore:score,rank,gift,giftAt:at,advertising:gift*2,advertisingAt:at,nicoConcurrentEstimate:{at,value:score*10},activeEstimateAt:at,activeEstimate:score,userId:'123',publicProfile:{id:'123',followers:100+gift,checkedAt:at},...more}]});
 const a=sample(frame(now-1800000,100,10,3),'nico',now-1800000),b=sample(frame(now,180,20,1),'nico',now);
 assert.equal(enabled({}),false);assert.equal(enabled({RANKING_PERIOD_HISTORY_ENABLED:'1'}),true);
 assert.equal(sample({...frame(now,1,1,1),stale:true},'nico',now),null);
 assert.equal(sample({...frame(now,1,1,1),home:false},'nico',now),null);
 assert.equal(sample(frame(now-90001,1,1,1),'nico',now),null);
 assert.equal(sample(frame(now,1,1,1,{giftAt:now-180001}),'nico',now).rows[0].values[4],null);
 assert.equal(aggregate([a,b],'nico','gift',1,now)[0].score,80);
 assert.equal(aggregate([a,b],'nico','ad',1,now)[0].score,160);
 assert.equal(aggregate([a,b],'nico','momentum',1,now)[0].score,20);
 assert.equal(aggregate([a,b],'nico','viewers',1,now)[0].score,200);
 assert.equal(aggregate([a,b],'nico','active',1,now)[0].score,20);
 assert.equal(aggregate([a,b],'nico','hot',1,now)[0].score,2);
 assert.equal(aggregate([a,b],'nico','followers',1,now)[0].score,80);
 assert.equal(aggregate([a,a],'nico','gift',1,now).length,0);
 assert.equal(aggregate([a,sample(frame(now,20,20,1),'nico',now)],'nico','gift',1,now).length,0);
 assert.equal(aggregate([a,sample(frame(now,180,20,1,{startedAt:new Date(now-10000).toISOString()}),'nico',now)],'nico','gift',1,now).length,0);
 assert.equal(aggregate([a,sample(frame(now,180,20,1,{scoreModel:'changed'}),'nico',now)],'nico','momentum',1,now).length,0);
 assert.equal(aggregate([a,b],'kick','gift',1,now).length,0);
 assert.equal(aggregate([a,b],'nico','gift',2,now).length,0);
 assert.ok(worker.includes('/api/ranking-period-history'));assert.ok(worker.includes('/period-history-warm'));assert.ok(worker.includes('period-last-attempt-v1'));
 console.log('Server period history: freshness, all seven live metrics, duplicate, counter reset, session/model separation and opt-in safeguards passed');
}

{
 assert.ok(html.includes('<div class="wrap"><section class="panel ai-top"'));
 assert.ok(html.includes('grid-template-columns:180px minmax(0,1fr)'));
 assert.ok(!html.includes('preview-design'));assert.ok(!html.includes('id="featuredLive"'));
 assert.ok(html.includes('Nico-inspired light edition'));assert.ok(html.includes('id="liveBulletins"'));
 assert.ok(html.includes('id="followerMovementPanel"'));assert.ok(html.includes('id="supportPeriodPanel"'));
 assert.ok(html.includes('id="periodAiRows"'));assert.ok(html.includes('periodTrendNode(r)'));
 assert.ok(html.includes('保存総数は未確認'));assert.ok(html.includes('/api/thumb-history?'));
 console.log('v9 visual restoration: three columns, no featured banner, current history and ranking functions retained');
}

{
 const membership=new Function(core+';return cardEventMemberships')(),r={id:'lv123456',userId:'123'},event={key:'gift-test',source:'official-api',scope:'event',title:'ギフト試験',rank:3,points:500,checkedAt:new Date(now).toISOString()},news={status:'ok',checkedAt:now,rows:[{id:r.id,userId:r.userId,eventRanks:[event]}]};
 assert.equal(membership('nico',r,[],{...news,eventNews:{events:[{key:'gift-test',period:'active'}]}},null,now)[0].period,'active');
 assert.equal(membership('nico',r,[],{...news,eventNews:{events:[{key:'other',period:'active'}]}},null,now).length,0);
 assert.equal(membership('nico',r,[],{...news,eventNews:{events:[{key:'gift-test',period:'upcoming'}]}},null,now).length,0);
 assert.equal(membership('nico',r,[],{...news,rows:[{...news.rows[0],eventRanks:[{...event,period:'ended'}]}]},null,now).length,0);
 console.log('Legacy event catalog guard: active confirmation, unknown, upcoming and ended tags passed');
}

{
 const banners=new Function('URL',core+';return officialBannerRows')(URL),url='https://koken.nicovideo.jp/campaign/event/giftevent-test',image='https://secure-dcdn.cdn.nimg.jp/event/banner-test.png';
 const active={key:'test',title:'公式ギフトイベント',url,period:'active',bannerUrl:image,start:now-3600000,end:now+3600000};
 const rows=banners({status:'ok',events:[{...active,key:'future',period:'upcoming',start:now+1000},{...active,key:'ended',period:'ended'},{...active,key:'expired',end:now-1000},{...active,key:'wrong',url:'https://example.org/event'},{...active,key:'missing',bannerUrl:'https://example.org/banner.png'},active]},now);
 assert.deepEqual(rows.map(x=>x.key),['test','missing','future']);assert.equal(rows[0].image,image);assert.equal(rows[1].image,null);
 assert.equal(rows[2].period,'upcoming');assert.equal(banners({status:'unavailable',events:[active]},now).length,0);
 assert.ok(html.includes('<aside class="side"><section id="kanachinTvCard"'));assert.ok(html.indexOf('id="officialBannerPanel"')>html.indexOf('id="kanachinTvCard"'));assert.ok(html.includes("panel.hidden=platform!=='nico'"));
 const start=worker.indexOf('function officialEventBannerUrl('),end=worker.indexOf('function safeHomeGiftEvents120(',start);
 const {officialEventBannerUrl:valid,officialEventPageBanner:read}=new Function('URL','const officialEventUrl120=u=>u;'+worker.slice(start,end)+';return {officialEventBannerUrl,officialEventPageBanner}')(URL);
 assert.equal(valid(image,url),image);assert.equal(valid('https://example.org/banner.png',url),null);assert.equal(valid('https://secure-dcdn.cdn.nimg.jp/default.png',url),null);
 assert.equal(read('<meta property="og:image" content="'+image+'">',url),image);assert.equal(read('<meta property="og:image" content="'+image+'">','https://audition.nicovideo.jp/embedded/ranking?key=test'),null);
 console.log('Official event banner: sidebar, verified hosts, event periods, missing images, official page metadata passed');
}

{
 const {eventRankingChoices:choices,kickEventRanking:rank}=new Function(core+';return {eventRankingChoices,kickEventRanking}')();
 const frame={status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:[{id:'a',name:'A',viewers:10,overallScore:100,activeUsers:3,activeWindowSeconds:600},{id:'b',name:'B',viewers:20,overallScore:50,activeUsers:4,activeWindowSeconds:600},{id:'outside',name:'Outside',viewers:1000,overallScore:10000},{id:'c',name:'C',viewers:20,overallScore:70,held:true}]};
 const event=(key,channels,extra={})=>({phase:'live',japanDomestic:true,title:key,url:'https://kick.com/events/'+key,liveChannels:channels,...extra});
 const cache=new Map([['kick|events',{doc:{live:{status:'ok',checkedAt:now,rows:[event('one',['a','b','c','a']),event('two',['outside']),event('foreign',['a'],{japanDomestic:false})]},upcoming:{status:'ok',checkedAt:now,rows:[event('future',['a'],{phase:'upcoming'})]}}}]]);
 const opts=choices('kick',cache,null,now);assert.equal(opts.length,3);assert.equal(opts[0].key,'https://kick.com/events/one');
 assert.deepEqual(rank(opts[0],frame,'viewers',now).map(r=>[r.id,r.rank,r.value]),[['b',1,20],['a',2,10]]);
 assert.deepEqual(rank(opts[0],frame,'momentum',now).map(r=>r.id),['a','b']);
 assert.deepEqual(rank(opts[1],frame,'viewers',now).map(r=>r.id),['outside']);
 assert.equal(rank(opts[2],frame,'viewers',now).length,0);assert.equal(rank({...opts[0],stale:true},frame,'viewers',now).length,0);
 assert.equal(rank(opts[0],{...frame,stale:true},'viewers',now).length,0);
 assert.deepEqual(rank(opts[0],{...frame,entries:frame.entries.map(r=>({...r,viewers:20}))},'viewers',now).map(r=>r.rank),[1,1]);
 const nico=new Map([['nico|events',{doc:{status:'ok',events:[{key:'gift',title:'ギフト',period:'active',url:'https://koken.nicovideo.jp/campaign/event/gift',status:'ok',fetchedAt:new Date(now).toISOString(),rows:[{userId:'123',name:'A',rank:7,points:500}]},{key:'ad',title:'広告',period:'active',category:'ad-campaign',url:'https://koken.nicovideo.jp/campaign/event/ad',status:'ok',fetchedAt:new Date(now).toISOString(),rows:[{userId:'456',name:'B',rank:4,points:800}]}]}}]]);
 const n=choices('nico',nico,null,now);assert.equal(n.length,2);assert.equal(n[0].rows[0].rank,7);assert.equal(n[1].rows[0].id,'456');
 assert.ok(html.includes('id="eventRankingPanel"'));assert.ok(html.includes('id="eventRankingSelect"'));assert.ok(html.includes('openEventRanking(e.key)'));assert.ok(html.includes("x.key===g.key"));assert.ok(html.includes('公式イベント順位ではありません'));
 console.log('Dedicated event rankings: distinct event participants, official positions, Kick domestic scope, ties, freshness and upcoming safeguards passed');
}

{
 const kind=new Function(core+';return supportReferenceKind')();
 assert.deepEqual(['gift','ad','revenue','adTotal'].map(m=>kind('nico',m)),['gift','nicoAd','revenue','adTotal']);
 assert.equal(kind('kick','gift'),null);assert.equal(kind('kick','ad'),null);assert.equal(kind('kick','revenue'),'revenue');assert.equal(kind('kick','adTotal'),null);assert.equal(kind('nico','momentum'),null);
 assert.ok(html.includes('id="supportReferencePanel"'));assert.ok(html.includes('paintSavedLedgers(now,host,kind)'));assert.ok(html.includes('paintGiftMovement(now,host)'));
 assert.ok(html.includes('latestBulletinEntries(platform,publicBulletins(platform,cached?.doc,now),kind)'));
 assert.ok(html.includes('panel.hidden=!kind||rankingPeriod>0'));
 console.log('Support reference views: four Nico menu mappings, Kick applicability, shared sidebar renderers and period separation passed');
}

require('./kick-followers-contract.cjs');

/* Rollout remains opt-in and must not break explicit legacy/standby links or existing homepage removals. */
const rolloutSource=worker.slice(worker.indexOf('function nextRankingRedirect('),worker.indexOf('function adminRouteTarget('));
const redirect=new Function(rolloutSource+';return nextRankingRedirect')();
const req=(path,method='GET')=>({url:'https://example.test'+path,method}),enabled={RANKING_NEXT_DEFAULT:'1'};
assert.equal(redirect(req('/api/ranking-page'),{}),null);
assert.equal(redirect(req('/api/ranking-page'),enabled),'/rankings/next');
assert.equal(redirect(req('/api/ranking-page?rankView=kick'),enabled),'/rankings/next?rankView=kick');
assert.equal(redirect(req('/api/ranking-page?rankView=niconico'),enabled),'/rankings/next?rankView=nico');
assert.equal(redirect(req('/api/ranking-page','HEAD'),enabled),'/rankings/next');
for(const path of ['/api/ranking-page?view=legacy','/api/ranking-page?view=standby','/api/ranking-page?rankView=invalid','/api/ranking-page?rankView=nico&rankView=kick','/api/ranking-page?embed=1','/rankings/next','/rankings/index.html'])assert.equal(redirect(req(path),enabled),null);
assert.equal(redirect(req('/api/ranking-page','POST'),enabled),null);
assert.ok(html.includes('href="/api/ranking-page?view=legacy"'));
assert.ok(html.includes("new URLSearchParams(location.search).get('rankView')==='kick'"));
const homepage=fs.readFileSync('index.html','utf8');
assert.ok(!homepage.includes('id="gift-news-global180"'));assert.ok(!homepage.includes('id="kick-official-events-guide"'));assert.ok(homepage.includes("if(document.getElementById('gift-news-global180'))"));
console.log('Opt-in next ranking cutover, explicit rollback, platform preservation and homepage parity passed');

{
 const tvHtml=fs.readFileSync('rankings/independent-tv.html','utf8');
 const source=ui.slice(ui.indexOf('function tvLiveCandidates('),ui.indexOf('function paintTvLive('));
 const candidates=new Function(core+';'+source+';return tvLiveCandidates')();
 const frame={...f,entries:[{id:'lv123456',overallScore:20},{id:'lv123457',overallScore:30,held:true},{id:'lv123458',overallScore:10,stale:true},{id:'lv123459',overallScore:5}]};
 assert.deepEqual(candidates(frame,'nico',now).map(x=>[x.rank,x.r.id]),[[2,'lv123456'],[4,'lv123459']]);
 assert.deepEqual(candidates({...frame,stale:true},'nico',now),[]);
 assert.deepEqual(candidates(frame,'nico',now+180001),[]);
 assert.deepEqual(candidates({...frame,entries:[{id:'channel1',overallScore:20},{id:'channel2',overallScore:30}]},'kick',now).map(x=>x.r.id),['channel2','channel1']);
 assert.ok(tvHtml.includes('href="/rankings/next?tv=1"'));
 assert.ok(html.includes('id="tvLiveOnly"'));
 assert.ok(ui.includes('openRankingTvPlayer(p,r.id)'));
 assert.ok(ui.includes('if(tvLiveOnly){paintTvLive();return;}'));
 console.log('KANACHIN TV ranking live selection: shared ranks, stale/held exclusion, both platforms, shared player and entry point passed');
}

{
 const roster=new Function(core+';return yukickersOfficialSnapshot')();
 const ts=roster.checkedAt+1,end=roster.expiresAt,first=[...roster.slugs][0];
 assert.ok(roster.slugs.size>=5&&roster.slugs.size<=50);
 for(const id of roster.slugs)assert.equal(cardKickTeams({id},'kick',ts).find(t=>t.name==='ユキッカーズ')?.official,true);
 assert.equal(cardKickTeams({id:first.toUpperCase()},'kick',ts)[0].official,true);
 assert.deepEqual(cardKickTeams({id:'not-a-roster-id',name:'ユキちゃん'},'kick',ts),[]);
 assert.deepEqual(cardKickTeams({id:first},'nico',ts),[]);
 assert.deepEqual(cardKickTeams({id:first},'kick',end),[]);
 assert.deepEqual(cardKickTeams({id:first,publicProfile:{teams:[{name:'他チーム',official:true}]}},'kick',ts).map(t=>t.name),['他チーム','ユキッカーズ']);
 const {snapshot,reconcile}=require('../scripts/sync-yukickers-roster.cjs');
 assert.deepEqual(snapshot(html).slugs,[...roster.slugs]);
 const old={slugs:['aa','bb','cc','dd','ee','ff']},ids=['aa','bb','cc','dd','ee','gg'];
 const next=reconcile(old,ids,ts);assert.deepEqual(next.slugs,['aa','bb','cc','dd','ee','ff','gg']);assert.deepEqual(next.pendingRemoval,['ff']);
 assert.deepEqual(reconcile(next,ids,ts+86400000).slugs,ids);
 assert.throws(()=>reconcile(old,[],ts));
 assert.throws(()=>reconcile(old,['xx','yy','zz','qq','ww'],ts));
 console.log('Yukickers roster: exact slug, expiration, safe refresh, addition, confirmed removal and failure protection passed');
}

{
 const source=ui.slice(ui.indexOf('function tvLiveCandidates('),ui.indexOf('function paint(){'));
 function node(tag,text='',cls=''){return {tag,text,cls,children:[],append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},setAttribute(){},remove(){this.removed=true}};}
 const list=node('ol'),status=node('p'),nodes={tvLiveRows:list,tvLiveStatus:status};
 const now=Date.parse('2026-12-14T12:00:00Z'),frames={nico:{status:'ok',home:true,fetchedAt:new Date(now).toISOString(),entries:[{id:'lv123456',overallScore:20,name:'A',title:'Test',visitors:0,comments:null,home:true}]}};
 const calls=[],doc={body:{dataset:{}},querySelectorAll:()=>[]},clock={now:()=>now};
 const run=new Function('document','Date','frames','by','el','openRankingTvPlayer',core+';let platform="nico",tvLiveQuery="",tvLiveSignature="",tvOfficialOnly=false;'+source+';return {paintTvLive,setPlatform:p=>platform=p};')(doc, Object.assign(function(...a){return new Date(...a)},clock,{parse:Date.parse}),frames,id=>nodes[id],node,(...args)=>calls.push(args));
 run.paintTvLive();
 const card=list.children[0],thumb=card.children[0],body=card.children[1];
 assert.equal(thumb.cls,'tv-card-thumb');assert.ok(thumb.children.some(x=>x.cls==='tv-card-rank'&&x.text==='1位'));assert.ok(thumb.children.some(x=>x.cls==='tv-card-live'));
 assert.equal(thumb.children.find(x=>x.tag==='img').src,'/api/home-ranking-thumbnail?service=nico&id=lv123456');
 assert.deepEqual(body.children.find(x=>x.cls==='tv-card-metrics').children.map(x=>x.text),['来場者 0','コメント 未取得']);
 body.children.at(-1).onclick();assert.deepEqual(calls,[['nico','lv123456']]);
 frames.nico.entries[0].visitors=42;run.paintTvLive();assert.equal(list.children[0].children[1].children.find(x=>x.cls==='tv-card-metrics').children[0].text,'来場者 42');
 frames.nico.stale=true;run.paintTvLive();assert.equal(list.children[0].text,'最新の配信情報を取得待ち');
 assert.ok(html.includes('grid-template-columns:repeat(4,minmax(0,1fr))'));
 console.log('TV live cards: thumbnail, rank, missing vs zero, live refresh, stale and shared player passed');
}

{
 const src=ui.slice(ui.indexOf('// BEGIN OFFICIAL CHANNEL SELECTION'),ui.indexOf('let officialAuto='));
 const official=new Function(core+';'+src+';return officialTvCandidates')();
 const frame={...f,entries:[{id:'lv123456',programKind:'official'},{id:'lv123457',providerKind:'official',held:true},{id:'lv123458',programKind:'channel'},{id:'lv123459',providerKind:'official'},{id:'lv123456',programKind:'official'},{id:'lv123460',programKind:'user',providerKind:'official'},{id:'lv123461',providerKind:'official',stale:true},{id:'lv123462',name:'公式放送'}]};
 for(const r of frame.entries)r.startedAt=now-60000;assert.deepEqual(official(frame,now).map(x=>[x.r.id,x.rank]),[['lv123456',null],['lv123459',null]]);
 assert.deepEqual(official({...frame,stale:true},now),[]);assert.deepEqual(official(frame,now+180001),[]);
 assert.ok(html.includes('href="/rankings/next?tv=official"'));assert.ok(fs.readFileSync('rankings/independent-tv.html','utf8').includes('href="/rankings/next?tv=official"'));assert.ok(html.includes('この一覧は現在取得できたランキング内の公式放送のみです'));
 console.log('Official Nico TV channel: verified provider only, no rank fabrication, stale/held exclusion, navigation passed');
}

{
 const src=ui.match(/\/\/ BEGIN CREATOR TV ROOM\n([^]*?)\/\/ END CREATOR TV ROOM/)[1];
 const {creatorTvRoom,validCreatorTvRoom,creatorTvCurrent,creatorTvUrl}=new Function(core+';'+src+';return {creatorTvRoom,validCreatorTvRoom,creatorTvCurrent,creatorTvUrl}')();
 const a={id:'lv123456',userId:'123',startedAt:now-2000},b={id:'lv123457',userId:'123',startedAt:now-1000},ch={id:'lv123458',channelId:'ch123',userId:'123',programKind:'channel'};
 const room=creatorTvRoom('nico',a);
 assert.equal(room,'creator|nico|user:123');assert.equal(creatorTvRoom('nico',b),room);
 assert.equal(creatorTvRoom('nico',ch),'creator|nico|channel:123');
 assert.equal(creatorTvRoom('nico',{id:'lv123456',name:'same'}),null);
 assert.equal(creatorTvRoom('nico',{...a,programKind:'official'}),null);
 assert.equal(creatorTvRoom('kick',{id:'example',startedAt:now}), 'creator|kick|example');
 assert.equal(validCreatorTvRoom(room),true);assert.equal(validCreatorTvRoom('creator|nico|user:0'),false);
 assert.equal(creatorTvCurrent({...f,entries:[a,b,ch]},'nico',room,now).id,b.id);
 assert.equal(creatorTvCurrent({...f,entries:[ch]},'nico',room,now),null);
 assert.equal(creatorTvCurrent({...f,stale:true,entries:[a]},'nico',room,now),null);
 assert.equal(creatorTvUrl(room),'/rankings/next?tv=room&room=creator%7Cnico%7Cuser%3A123');
 assert.ok(html.includes('data-tv-window-pref'));assert.ok(ui.includes('if(tvCreatorRoom)return;'));assert.ok(ui.includes("if(standalone){dialog.classList.add('rtv-standalone');dialog.show();}"));
 console.log('Persistent creator rooms: identity, next broadcast, offline, separation and standalone URL passed');
}


 // Official event LIVE rings: never replace the profile, never mark stale or held streams live.
 {
 const {eventBadgeIndex,eventBadgeFor}=new Function(core+';return {eventBadgeIndex,eventBadgeFor}')();
 const row={id:'42',rank:1},gift={kind:'event',metric:'gift',period:'active',rows:[row]},ad={...gift,metric:'advertising'},other={...gift,metric:'other'},frame={status:'ok',fetchedAt:new Date(now).toISOString(),entries:[{id:'lv123456',userId:'42'}]};
 const get=(groups,fr=frame,g=gift,r=row)=>eventBadgeFor(eventBadgeIndex(groups,fr,now),g,r);
 assert.deepEqual(get([gift]),{kind:'gift',live:true,crown:true});
 assert.equal(get([ad],frame,ad).kind,'ad');
 assert.equal(get([gift,ad]).kind,'both');
 assert.equal(get([other],frame,other).kind,'other');
 assert.equal(get([gift],{...frame,entries:[]}).live,false);
 assert.equal(get([gift],{...frame,stale:true}).live,false);
 assert.equal(get([gift],{...frame,entries:[{...frame.entries[0],held:true}]}).live,false);
 assert.equal(get([gift],{...frame,entries:[{...frame.entries[0],publicProfile:{id:'43'}}]}).live,false);
 assert.equal(get([gift],frame,{...gift,period:'ended'}),null);
 assert.equal(get([{...gift,note:'前回取得'}]),null);
 assert.equal(get([gift],frame,gift,{...row,rank:4}).crown,false);
 assert.equal(get([gift],frame,gift,{id:'43',rank:1}),null);
 assert.ok(ui.includes('img.replaceWith(placeholder())'));
 assert.ok(ui.includes('eventBadgeSig'));
 console.log('Official event LIVE avatar evidence checks passed');
 }


 // Embed byte-identical original artwork so no static asset route is required.
 {
 const start=ui.indexOf('const WEB_BADGES337='),end=ui.indexOf(';\nfunction eventBadgeImage325(',start);
 assert.ok(start>=0&&end>start);
 const assets=JSON.parse(ui.slice(start+'const WEB_BADGES337='.length,end));
 assert.equal(Object.keys(assets).length,14);
 for(const [name,raw] of Object.entries(assets))assert.deepEqual(Buffer.from(raw,'base64'),fs.readFileSync('assets/event-badges-335/'+name));
 assert.ok(ui.includes("art.src='data:image/webp;base64,'"));
 console.log('Original event badge artwork embedded and byte-identical');
 }
