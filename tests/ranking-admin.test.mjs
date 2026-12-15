import assert from 'node:assert/strict';
import {rankingDay,validateRankingHeartbeat,rankingSourceSummary,rankingAudienceHtml,rankingHeartbeatRoute,rankingAdminRoute} from '../rankings/ranking-admin.mjs';
const day=Date.parse('2026-12-14T23:59:59+09:00'),secret='A'.repeat(40),origin='https://example.test';
assert.equal(rankingDay(day+1000),rankingDay(day)+1);
const valid={session:'a'.repeat(32),surface:'next',view:'kick'};
assert.deepEqual(validateRankingHeartbeat(valid),valid);
for(const x of [{...valid,session:'abc'},{...valid,view:'bad'},{...valid,surface:'tv'},null])assert.equal(validateRankingHeartbeat(x),null);
const frames={frames:{nico:{status:'ok',entries:[{}],fetchedAt:new Date(day-10000).toISOString(),stale:false,home:true}}};
assert.deepEqual(rankingSourceSummary(frames,day),[{platform:'nico',status:'ok',entries:1,ageSeconds:10,stale:false,home:true},{platform:'kick',status:'unavailable',entries:null,ageSeconds:null,stale:null,home:false}]);
let writes=[];
const db={async batch(stmts){for(const stmt of stmts)await stmt.run();},prepare(sql){let args=[];return {bind(...v){args=v;return this},async run(){if(sql.startsWith('INSERT INTO ranking_audience_v1'))writes.push(args);return {meta:{changes:1}};},async first(){return sql.includes('AS active')?{active:1}:{visitors:2}},async all(){return {results:[]}}};}};
const env={RANKING_ADMIN_ENABLED:'1',RANKING_AUDIENCE_ENABLED:'1',RANKING_ADMIN_TOKEN:secret,KICK_GIFT_DB:db};
const html='<html><body>ranking</body></html>';
assert.equal(rankingAudienceHtml(html,{},'next'),html);
const injected=rankingAudienceHtml(html,env,'next');
assert.ok(injected.includes('window.top!==window'));assert.ok(injected.includes('/api/ranking-audience'));assert.ok(!injected.includes(secret));new Function(injected.match(/<script>([\s\S]*?)<\/script>/)[1]);
const ping=(from=origin,data=valid)=>new Request(origin+'/api/ranking-audience',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(data)});
assert.equal((await rankingHeartbeatRoute(ping(),{},()=>day)).status,404);
assert.equal((await rankingHeartbeatRoute(ping('https://other.test'),env,()=>day)).status,403);
assert.equal((await rankingHeartbeatRoute(ping(origin,{...valid,view:'bad'}),env,()=>day)).status,400);
assert.equal((await rankingHeartbeatRoute(ping(),env,()=>day)).status,200);
assert.equal(writes.length,1);assert.equal(writes[0][1].length,64);assert.notEqual(writes[0][1],valid.session);
await rankingHeartbeatRoute(ping(origin,{...valid,view:'nico'}),env,()=>day);
assert.equal(writes[0][1],writes[1][1]);
await rankingHeartbeatRoute(ping(),env,()=>day+1000);assert.notEqual(writes[0][1],writes[2][1]);
const admin=auth=>new Request(origin+'/api/ranking-admin',{headers:auth?{authorization:'Bearer '+secret}:{}});
let reads=0;const readSource=async()=>{reads++;return frames};
assert.equal((await rankingAdminRoute(admin(false),env,{clock:()=>day,readSource})).status,401);assert.equal(reads,0);
const result=await (await rankingAdminRoute(admin(true),env,{clock:()=>day,readSource})).json();
assert.equal(result.metrics.visitors,2);assert.equal(result.metrics.active,1);assert.equal(result.metricsStatus,'ok');assert.equal(result.source[0].entries,1);
assert.equal((await (await rankingAdminRoute(admin(true),{...env,RANKING_AUDIENCE_ENABLED:'0'},{clock:()=>day})).json()).metrics,null);
console.log('Ranking admin auth, privacy, JST rollover, deduplication and opt-in telemetry passed');

const {readFileSync}=await import('node:fs');
const worker=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
assert.ok(worker.includes('return rankingPageResponse(request,html=>rankingAudienceHtml(html,analytics,"legacy"));'));
assert.ok(worker.includes('function rankingPageResponse(request,transform=html=>html)'));
assert.ok(worker.includes('rankingAudienceHtml(rankingNextHtml,await rankingAnalyticsEnv(env),"next")'));
assert.ok(worker.includes('url.pathname==="/api/ranking-admin"'));
assert.ok(worker.includes('url.pathname==="/rankings/admin"'));
const adminHtml=readFileSync(new URL('../rankings/ranking-admin.html',import.meta.url),'utf8');
new Function(adminHtml.match(/<script>([\s\S]*?)<\/script>/)[1]);
console.log('Stable worker wiring and administrator page script validated');

assert.ok(worker.includes('authorize:()=>kickAdminAuthorized(request,env)'));
assert.ok(worker.includes('if(!await kickAdminAuthorized(request,env))return adminResponse(null,303,{location:"/admin"})'));
assert.ok(worker.includes('await adminSign("ranking-audience-secret-v1",env.KICK_ADMIN_PASSWORD)'));
assert.equal((await rankingAdminRoute(admin(true),env,{clock:()=>day,authorize:async()=>false})).status,401);
assert.equal((await rankingAdminRoute(admin(false),env,{clock:()=>day,authorize:async()=>true})).status,200);
assert.ok(!adminHtml.includes("Bearer "));
assert.ok(adminHtml.includes("credentials:'same-origin'"));
console.log('Existing administrator session reuse and public key isolation verified');

const legacyHtml=readFileSync(new URL('../rankings/index.html',import.meta.url),'utf8');
const homeHtml=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const renderLegacy=new Function('rankingPageHtml','homePageHtml',worker.slice(worker.indexOf('const sharedDashboardShell127='),worker.indexOf('function adminRouteTarget('))+';return rankingPageResponse;')(legacyHtml,homeHtml);
const plain=renderLegacy(new Request(origin+'/api/ranking-page?view=standby'));
assert.equal(plain.status,200);assert.ok(!(await plain.text()).includes('/api/ranking-audience'));
const measured=renderLegacy(new Request(origin+'/api/ranking-page?view=standby'),html=>rankingAudienceHtml(html,env,'legacy'));
assert.equal(measured.status,200);assert.ok((await measured.text()).includes('/api/ranking-audience'));
assert.equal(renderLegacy(new Request(origin+'/api/ranking-page',{method:'POST'})).status,405);
console.log('Legacy synchronous response contract and optional analytics injection passed');

const {DatabaseSync}=await import('node:sqlite');
const sqlite=new DatabaseSync(':memory:');
const fixtureDb={
 prepare(query){let values=[];return {bind(...args){values=args;return this;},run(){return sqlite.prepare(query).run(...values);},first(){return sqlite.prepare(query).get(...values);},all(){return {results:sqlite.prepare(query).all(...values)};}};},
 async batch(statements){sqlite.exec('BEGIN');try{const result=statements.map(s=>s.run());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}
};
const fixture={...env,KICK_GIFT_DB:fixtureDb};
const t=Date.parse('2026-12-15T19:59:58+09:00');
const record=async (at,patch={})=>assert.equal((await rankingHeartbeatRoute(ping(origin,{...valid,...patch}),fixture,()=>at)).status,200);
await record(t);
await record(t+1000,{surface:'legacy',view:'nico'});
await record(t+3000);
await record(t+3001,{session:'b'.repeat(32)});
await record(Date.parse('2026-12-16T00:00:00+09:00'));
const report=async at=>(await rankingAdminRoute(admin(true),fixture,{clock:()=>at})).json();
let actual=await report(t+3100);
assert.equal(actual.metrics.visitors,2);
assert.deepEqual(actual.metrics.hourly,[
 {day:rankingDay(t),hour:19,visitors:1},{day:rankingDay(t),hour:20,visitors:2}
]);
const ids=sqlite.prepare('SELECT actor FROM ranking_audience_hour_v1').all().map(r=>r.actor);
assert.equal(new Set(ids).size,4);
const dailyIds=new Set(sqlite.prepare('SELECT actor FROM ranking_audience_v1').all().map(r=>r.actor));
assert.ok(ids.every(id=>!dailyIds.has(id)&&id!==valid.session));
assert.ok(!ids.some(id=>JSON.stringify(actual).includes(id)));
const midnight=Date.parse('2026-12-16T00:00:00+09:00');
actual=await report(midnight);
assert.deepEqual(actual.metrics.hourly.at(-1),{day:rankingDay(midnight),hour:0,visitors:1});
sqlite.prepare('INSERT INTO ranking_audience_hour_v1 VALUES(?,?,?)').run(rankingDay(midnight)-30,0,'expired');
await report(midnight);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM ranking_audience_hour_v1 WHERE actor=?').get('expired').n,0);
assert.equal((await report(midnight+14*86400000)).metrics.hourly.length,0);
assert.ok(adminHtml.includes('時間帯別アクセス（日本時間）'));
sqlite.close();
console.log('Hourly ranking audience: real SQLite deduplication, privacy, JST boundaries, date range and retention passed');
