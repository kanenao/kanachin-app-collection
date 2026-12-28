const assert=require('node:assert/strict'),fs=require('node:fs');
const d=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.249.json','utf8')),previous=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.248.json','utf8'));
assert.equal(d.version,'0.5.249');
for(const [name,s] of Object.entries(d.files)){assert.doesNotMatch(s,/kicktrends|KICK_REFERENCE_SYNC/i,name);if(!['server.cjs','details.cjs'].includes(name))assert.equal(s,previous.files[name].replaceAll('0.5.248','0.5.249'),name);}
assert.match(d.files['details.cjs'],/attachNicoTrend621\(scored.rows,now,!stale&&current.source==='ニコニコ生放送・公式直接取得'\)/);
const source=d.files['details.cjs'],i=source.indexOf('function createNicoTrend621(){'),j=source.indexOf('const nicoTrend621=',i);
assert(i>=0&&j>i);const {createNicoTrend621}=new Function(source.slice(i,j)+'\nreturn {createNicoTrend621}')();
const trend=createNicoTrend621(),now=Math.floor(Date.now()/60000)*60000,start=now-7200000;
const row=(at,value=100,confidence='medium',extra={})=>({id:'lv123456789',startedAt:new Date(start).toISOString(),nicoConcurrentEstimate:{at,value,confidence,initial:false,model:'arrival-cohort-survival-v3'},...extra});
let rows;for(let k=0;k<=65;k++){const t=now-(65-k)*60000;rows=trend.attach([row(t,k+100)],t,true);}
assert.equal(trend.size(),1);assert.equal(rows[0].nicoAudienceTrail621.points.length,13);assert.equal(rows[0].nicoAudienceTrail621.points.at(-1)[0],now);assert.equal(rows[0].nicoAudienceTrail621.points.at(-1)[1],165);
assert.equal(trend.attach([row(now+10000,166)],now+10000,true)[0].nicoAudienceTrail621.points.length,12,'same minute replaces with real timestamp, not fake floor');
assert.equal(trend.attach([row(now+20000,167,'low')],now+20000,true)[0].nicoAudienceTrail621,undefined);
assert.equal(trend.attach([row(now+30000,168)],now+30000,true)[0].nicoAudienceTrail621.points.length,1);
assert.equal(trend.attach([row(now+30000,999)],now+30000,true)[0].nicoAudienceTrail621,undefined,'same timestamp conflict');
assert.equal(trend.attach([row(now+60000,169)],now+60000,true)[0].nicoAudienceTrail621.points.length,1);
assert.equal(trend.attach([row(now+300000,170)],now+300000,true)[0].nicoAudienceTrail621.points.length,1,'gap resets');
assert.equal(trend.attach([row(now+360000,171,'medium',{rankObservationHeld:{visitors:{}}})],now+360000,true)[0].nicoAudienceTrail621,undefined);
assert.equal(trend.attach([row(now+420000)],now+420000,false)[0].nicoAudienceTrail621,undefined);assert.equal(trend.size(),0);
assert.equal(trend.attach([row(now+480000),row(now+480000)],now+480000,true)[0].nicoAudienceTrail621,undefined);assert.equal(trend.size(),0);
const w=fs.readFileSync('worker.js','utf8'),a=w.indexOf('    const trail=r.nicoAudienceTrail621,'),b=w.indexOf('    const gy=r.nicoGiftIncomeEstimate;',a);
assert(a>=0&&b>a);const project=new Function('r','row','d','cv','num',w.slice(a,b)+'\nreturn row;');
const validRows=trend.attach([row(now+540000)],now+540000,true),r=validRows[0],dSource={niconicoSource:'ニコニコ生放送・公式直接取得'},cv=r.nicoConcurrentEstimate;
const run=(raw,source=dSource)=>project(raw,{startedAt:raw.startedAt,nicoConcurrentEstimate:cv},source,cv,v=>Number.isSafeInteger(v)&&v>=0?v:null);
assert.equal(run(r).nicoAudienceTrail621.points.length,1);assert.equal(run(r,{niconicoSource:'Cloudflare snapshot'}).nicoAudienceTrail621,undefined);assert.equal(run({...r,nicoAudienceTrail621:{...r.nicoAudienceTrail621,model:'bad'}}).nicoAudienceTrail621,undefined);
console.log('Nico same-show minute RAM bounds, stale/gap/quality/conflict, worker projection and v248 protections PASS');
