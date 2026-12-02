'use strict';
const a=require('node:assert/strict'),{kickStreamIdentity289,kickDisplayName238,kickDashboard258}=require('./server.cjs'),{kickDetail}=require('./thumbnails.cjs');
a.equal(kickStreamIdentity289(12345678),'12345678');
a.equal(kickStreamIdentity289(Number.MAX_SAFE_INTEGER+1),'');
a.equal(kickStreamIdentity289('invalid'),'');
a.equal(kickDisplayName238(null,'pokekamen',null,{},'pokekamen'),'ポケカメン');
a.equal(kickDisplayName238('99999999','pokekamen',null,{},'pokekamen'),'pokekamen');
a.equal(kickDisplayName238(null,'raw','本人の日本語名',{},'pokekamen'),'本人の日本語名');
const row={id:'fixture',startedAt:'2026-11-29T00:00:00Z',kickStreamId:'12345678'},image='https://images.kick.com/video_thumbnails/fixture/abc/thumbnail.webp';
const data={slug:'fixture',livestream:{id:12345678,is_live:true,thumbnail:{url:image}}};
a.ok(kickDetail(data,row).includes(image));
a.deepEqual(kickDetail({...data,livestream:{...data.livestream,id:12345679,started_at:row.startedAt}},row),[]);
const html=kickDashboard258("else if(urls.length||r.thumbnailFallback){box.append(img);next()}else box.textContent='画像取得待ち';");
a.ok(html.includes('setTimeout(next289'));a.ok(html.includes('api/live-thumbnail'));
new Function('kind','box','img','r','urls','current','if(false){}'+html);
console.log('Home Kick ID, alias, thumbnail identity and timeout checks passed');

a.equal(kickDisplayName238(null,'fujisawanana',null,{},'fujisawanana'),'藤沢なな');
a.equal(kickDisplayName238(null,'tjajianking2222',null,{},'tjajianking2222'),"TJ'ティージェー'");
a.equal(kickDisplayName238('99999999','sokun',null,{},'sokun'),'sokun');
a.equal(kickDisplayName238(null,'different',null,{},'sokun'),'different');
a.equal(kickDisplayName238(null,'sokun','本人の活動名',{},'sokun'),'本人の活動名');
console.log('KickTrends reference-only alias checks passed');

;{
 const {kickTrendsCatalog295,kickTrendsParse295,kickTrendsReference295}=require('./server.cjs');
 a.equal(kickTrendsCatalog295().length,19);
 const html='<html><h1>キッカーズ（１軍）</h1><p>メンバー2人の勢い</p><a href="/streamer/alpha">活動名 (alpha)</a><a href="/streamer/beta">Beta (beta)</a><h2>メンバーのクリップ動画</h2><a href="/streamer/other">他の人 (other)</a></html>';
 const rows=kickTrendsParse295(html,'kickers1');
 a.deepEqual(rows,[{slug:'alpha',name:'活動名'},{slug:'beta',name:'Beta'}]);
 for(const bad of [html.replace('2人','3人'),html.replace('(alpha)','(renamed)'),html.replace('キッカーズ（１軍）','別チーム'),html.replace('/streamer/alpha','https://other.example/streamer/alpha'),html.replace('</html>','')])a.equal(kickTrendsParse295(bad,'kickers1'),null);
 const state={teams:new Map([['kickers1',{at:1000,rows}]])};
 a.equal(kickTrendsReference295('alpha',1001,state)[0].team,'キッカーズ（1軍）');
 a.equal(kickTrendsReference295('alpha',999,state).length,0);
 a.equal(kickTrendsReference295('alpha',1000+49*3600000,state).length,0);
 a.equal(kickTrendsReference295('other',1001,state).length,0);
 console.log('KickTrends reference catalog, roster completeness, exact slug, source and expiration passed');
}

;{
 const {homeKickEvent296}=require('./server.cjs');
 const t=1800000000000,rows=[{id:'fixture',viewers:50,startedAt:t-60000},{id:'other',viewers:100,startedAt:t-60000}],current={source:'Kick公式API',at:t};
 const snapshot={schema:1,source:'https://kick.com/events/browse/live',verified:true,checkedAt:t,events:[{id:'e',title:'イベント',organizerSlug:'fixture',phase:'live',url:'https://kick.com/events/fixture',liveChannels:['fixture']}]};
 const raw=JSON.stringify(snapshot),linked=homeKickEvent296.attach(rows,current,t,false,raw);
 a.equal(linked[0].kickLiveEvents[0].role,'organizer');a.equal(linked[0].viewers,50);a.equal(linked[1].kickLiveEvents,undefined);a.equal(rows[0].kickLiveEvents,undefined);
 a.equal(homeKickEvent296.attach(rows,current,t,true,raw)[0].kickLiveEvents,undefined);
 a.equal(homeKickEvent296.attach(rows,current,t,false,'invalid')[0].kickLiveEvents,undefined);
 a.equal(homeKickEvent296.attach(rows,{...current,at:t+120001},t+120001,false,raw)[0].kickLiveEvents,undefined);
 a.equal(homeKickEvent296.attach(rows,{...current,source:'reference'},t,false,raw)[0].kickLiveEvents,undefined);
 console.log('Home LIVE event association preserves viewers and rejects missing, stale or unverified evidence');
}

;{
 const {kickCircleCatalog297,kickCircleParse297,kickCircleReference297}=require('./server.cjs');
 a.equal(kickCircleCatalog297().length,7);
 const html='<html><h1>ジョリーズ</h1><p>メンバー2人の勢い</p><a href="/streamer/alpha">活動名 (alpha)</a><a href="/streamer/beta">Beta (beta)</a><h2>メンバーのクリップ動画</h2><a href="/streamer/other">Other (other)</a></html>';
 const rows=kickCircleParse297(html,'johrrys');
 a.deepEqual(rows,[{slug:'alpha',name:'活動名'},{slug:'beta',name:'Beta'}]);
 for(const bad of [html.replace('2人','3人'),html.replace('(alpha)','(renamed)'),html.replace('ジョリーズ','別サークル'),html.replace('</html>',''),html.replace('/streamer/alpha','https://example.org/streamer/alpha')])a.equal(kickCircleParse297(bad,'johrrys'),null);
 const state={circles:new Map([['johrrys',{at:1000,rows}],['baccarat',{at:1000,rows}]])};
 a.equal(kickCircleReference297('alpha',1001,state).length,2);
 a.equal(kickCircleReference297('alpha',1001,state)[0].source,'KickTrends JP（参考）');
 a.equal(kickCircleReference297('alpha',999,state).length,0);
 a.equal(kickCircleReference297('alpha',1000+49*3600000,state).length,0);
 a.equal(kickCircleReference297('other',1001,state).length,0);
 console.log('Kick circle references: independent group, exact identity, completeness and expiry passed');
}

;{
 const fs=require('node:fs'),path=require('node:path'),{eventDashboard}=require('./server.cjs');
 const dashboard=eventDashboard(fs.readFileSync(path.resolve(__dirname,'../..','dashboard.html'),'utf8'));
 a.ok(dashboard.includes('opts=kickTeamOptions298(teams,rows)'));
 a.ok(dashboard.includes('rows.filter(r=>kickTeamMatch298(r,kickTeam152))'));
 a.ok(dashboard.includes("bar.append(el('span','チーム分類')"));
 const start=dashboard.indexOf('const kickCircleCatalog298='),end=dashboard.indexOf('function kickProfile152(',start);
 a.ok(start>=0&&end>start);
 const fn=new Function(dashboard.slice(start,end)+';return {kickTeamMatch298,kickTeamOptions298,kickCircleMembership298};')();
 const t=1800000000000,v={id:'johrrys',name:'ジョリーズ',url:'https://kicktrends.jp/circle/johrrys',checkedAt:t};
 const row={kickTeams:['既存チーム'],kickCircleReference297:[v]},only={kickCircleReference297:[v]};
 a.equal(fn.kickTeamMatch298(row,'既存チーム',t),true);
 a.equal(fn.kickTeamMatch298(row,'circle:johrrys',t),true);
 a.equal(fn.kickTeamMatch298(only,'unknown',t),false);
 a.equal(fn.kickTeamMatch298(only,'unknown',t+49*3600000),true);
 a.equal(fn.kickTeamMatch298({...row,kickCircleReference297:[{...v,name:'別名'}]},'circle:johrrys',t),false);
 a.ok(fn.kickTeamOptions298([{name:'既存チーム'}],[row,only],t).some(x=>x[0]==='circle:johrrys'&&x[1].includes('LIVE 2')));
 for(const m of dashboard.matchAll(/<script(?:\s[^>]*)?>([^]*?)<\/script>/gi))new Function(m[1]);
 console.log('Kick team classification: generated dashboard, common selector, multiple memberships, freshness and counts');
}
