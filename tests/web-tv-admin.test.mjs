import assert from 'node:assert/strict';
import {tvDefaultConfig,validateTvConfig,tvWindowOpen,tvMetricDay,tvAdminRoute,tvHeartbeatRoute,tvAdminEnv,tvChannelAllowed} from '../rankings/web-tv-admin.mjs';
import {webStationSchedule} from '../rankings/web-tv-station.mjs';
import {autoFeatureWindow} from '../rankings/web-tv-shared-feature.mjs';
const now=Date.parse('2026-12-14T23:30:00+09:00'),token='A'.repeat(40);
let c=tvDefaultConfig();c.people=['テスト太郎','テスト花子'];c.featureMinutes=30;c.windows.feature={enabled:true,start:'22:00',end:'02:00'};c.windows.obs.enabled=false;c.minutes.news=8;
assert.deepEqual(validateTvConfig(c),c);
const {poll:legacyPoll,...legacyConfig}=c;assert.deepEqual(validateTvConfig(legacyConfig).poll,legacyPoll);
assert.equal(validateTvConfig({...c,poll:{delaySeconds:2,durationSeconds:20,extensionSeconds:60}}),null);
assert.equal(validateTvConfig({...c,poll:{delaySeconds:20,durationSeconds:30,extensionSeconds:30}}),null);
c.poll={delaySeconds:10,durationSeconds:15,extensionSeconds:45};assert.deepEqual(validateTvConfig(c),c);
assert.equal(tvWindowOpen(c.windows.feature,now),true);
assert.equal(tvWindowOpen(c.windows.feature,Date.parse('2026-12-15T01:59:00+09:00')),true);
assert.equal(tvWindowOpen(c.windows.feature,Date.parse('2026-12-15T02:00:00+09:00')),false);
assert.equal(tvWindowOpen(c.windows.obs,now),false);
assert.equal(tvWindowOpen(c.windows.web,now),true);
assert.equal(validateTvConfig({...c,featureMinutes:31}),null);
assert.equal(validateTvConfig({...c,people:['テスト','テスト']}),null);
assert.equal(tvMetricDay(Date.parse('2026-12-15T00:00:00+09:00')),tvMetricDay(now)+1);
const sch=webStationSchedule(now,true,c.minutes);assert.equal(sch.schedule.find(x=>x.kind==='news').to-sch.schedule.find(x=>x.kind==='news').from,480000);
assert.equal(autoFeatureWindow([{id:'a'},{id:'b'}],now,30).period,1800000);
let stored=null,metricWrites=0,observed=false;const day=tvMetricDay(now);
const db={prepare(sql){let args=[];return {bind(...v){args=v;return this},async first(){if(sql.startsWith('SELECT revision'))return stored;if(sql.startsWith('SELECT COUNT(DISTINCT actor)')){assert.deepEqual(args,[now-90000,day]);return observed?{sessions:2,active:1}:{sessions:0,active:0};}return null;},async all(){if(sql.startsWith('SELECT day,')){assert.deepEqual(args,[day-6,day]);if(observed)return {results:sql.includes('day,channel')?[{day,channel:'web',sessions:2},{day,channel:'feature',sessions:1}]:[{day,sessions:2}]};}return {results:[]}},async run(){let changes=0;if(sql.startsWith('INSERT INTO web_tv_admin_config_v1')){if((stored?.revision||0)===args[1]){stored={payload:args[0],revision:(stored?.revision||0)+1};changes=1;}}if(sql.startsWith('INSERT INTO web_tv_view_metrics_v1')){assert.equal(args[3].length,64);assert.notEqual(args[3],'0'.repeat(32));metricWrites++;changes=1;}return {meta:{changes}};}};}};
const env={WEB_TV_ADMIN_ENABLED:'1',WEB_TV_ADMIN_TOKEN:token,WEB_TV_METRICS_ENABLED:'1',KICK_GIFT_DB:db},origin='https://example.test',url=origin+'/api/independent-tv?mode=admin',clock=()=>now;
const req=(method='GET',body,auth=true,from=origin)=>new Request(url,{method,headers:{...(auth?{authorization:'Bearer '+token}:{}),origin:from,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
assert.equal((await tvAdminRoute(req('GET',null,false),env,clock)).status,401);
assert.equal((await tvAdminRoute(req('POST',{revision:0,config:c},true,'https://other.test'),env,clock)).status,403);
assert.equal((await tvAdminRoute(req('POST',{revision:0,config:c}),env,clock)).status,200);
assert.equal((await tvAdminRoute(req('POST',{revision:0,config:c}),env,clock)).status,409);
const effective=await tvAdminEnv(env);assert.equal(tvChannelAllowed(effective,'obs',now),false);assert.equal(effective.WEB_TV_FEATURE_ROTATION_MINUTES,'30');assert.deepEqual(effective.TV_ADMIN_POLL,c.poll);
const empty=await (await tvAdminRoute(req(),env,clock)).json();assert.equal(empty.metrics.total,null);assert.deepEqual(empty.metrics.history,[]);observed=true;const stats=await (await tvAdminRoute(req(),env,clock)).json();assert.deepEqual(stats.metrics.total,{sessions:2,active:1});assert.deepEqual(stats.metrics.history,[{day,sessions:2}]);assert.equal(stats.metrics.channelHistory.reduce((n,x)=>n+x.sessions,0),3);const disabled=await (await tvAdminRoute(req(),{...env,WEB_TV_METRICS_ENABLED:'0'},clock)).json();assert.equal(disabled.metrics,null);
const heartbeat=(from,channel='feature')=>new Request(origin+'/api/independent-tv?mode=heartbeat',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify({session:'0'.repeat(32),channel})});
assert.equal((await tvHeartbeatRoute(heartbeat('https://other.test'),env,clock)).status,403);
assert.equal((await tvHeartbeatRoute(heartbeat(origin,'unknown'),env,clock)).status,400);
assert.equal((await tvHeartbeatRoute(heartbeat(origin),env,clock)).status,200);assert.equal(metricWrites,1);
console.log('Admin auth, stale save protection, JST broadcast hours, editable durations and anonymous metrics passed');

// Viewer navigation is discoverable only when the authenticated TV admin is configured.
import {readFileSync} from 'node:fs';
import {tvPageHtml} from '../rankings/independent-tv.mjs';
const viewerHtml=readFileSync(new URL('../rankings/independent-tv.html',import.meta.url),'utf8');
const adminHtml=readFileSync(new URL('../rankings/independent-tv-admin.html',import.meta.url),'utf8');
const viewUrl=new URL(origin+'/rankings/tv');
const hiddenLink='id="tvAdminLink" class="back" href="/rankings/tv/admin" hidden';
assert.ok(tvPageHtml(viewerHtml,{},viewUrl).includes(hiddenLink));
assert.ok(tvPageHtml(viewerHtml,{...env,WEB_TV_ADMIN_TOKEN:'invalid'},viewUrl).includes(hiddenLink));
assert.ok(tvPageHtml(viewerHtml,{...env,KICK_GIFT_DB:null},viewUrl).includes(hiddenLink));
const enabledPage=tvPageHtml(viewerHtml,{...env,WEB_TV_ENABLED:'1'},viewUrl);
assert.ok(enabledPage.includes('id="tvAdminLink" class="back" href="/rankings/tv/admin">管理者ページ</a>'));
assert.ok(!enabledPage.includes(hiddenLink));assert.ok(!enabledPage.includes(token));
assert.ok(enabledPage.includes('data-default-tv-mode="web"'));
assert.ok(tvPageHtml(viewerHtml,{...env,WEB_TV_ENABLED:'1'},new URL(viewUrl+'?mode=obs')).includes('data-default-tv-mode="obs"'));
assert.ok(adminHtml.includes('href="/rankings/tv"'));
assert.equal((await tvAdminRoute(req('GET',null,false),env,clock)).status,401);
console.log('TV viewer-to-admin navigation, configuration gate and unchanged auth passed');

for(const id of ['pollDelay','pollDuration','pollExtension'])assert.ok(adminHtml.includes('id="'+id+'"'));


// Selection channels count screen visits, but do not mutate the existing five timed channel settings.
assert.equal((await tvHeartbeatRoute(heartbeat(origin,'ranking-live'),env,clock)).status,200);
assert.equal((await tvHeartbeatRoute(heartbeat(origin,'nico-official'),env,clock)).status,200);
assert.equal(metricWrites,3);
const selectionStats=await (await tvAdminRoute(req(),env,clock)).json();
assert.equal(selectionStats.channels.find(x=>x.channel==='nico-official').mode,'on-demand');
assert.equal(selectionStats.config.windows['nico-official'],undefined);
assert.match(adminHtml,/ランキングLIVE視聴/);assert.match(adminHtml,/ニコニコ公式放送/);
