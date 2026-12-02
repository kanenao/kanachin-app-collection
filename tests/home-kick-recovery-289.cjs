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
