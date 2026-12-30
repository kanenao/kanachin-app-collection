'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),norm=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const [input,shared,output]=process.argv.slice(2),raw=fs.readFileSync(input);
assert.equal(sha(raw),'75dfe6bc39011d97629548c7ab83d6b27741e16c9fc781deb385376bebbe5dae');
const j=JSON.parse(raw);assert.equal(j.version,'1.4.3');j.version='1.4.4';for(const [k,v] of Object.entries(j.files))j.files[k]=v.replaceAll('1.4.3','1.4.4');
let s=j.files['live-stats.cjs'];const a=s.indexOf('const homeArchiveModules308=')+'const homeArchiveModules308='.length,b=s.indexOf(';\n',a);assert.ok(a>26&&b>a);
const modules=JSON.parse(s.slice(a,b));assert.ok(!Object.hasOwn(modules,'./kickbans-shared-697.cjs'));
modules['./kickbans-shared-697.cjs']=norm(shared);modules['./ban-integration-fixture.cjs']=norm(path.join(__dirname,'fixture-source.cjs'));
let h=modules['home-archive.cjs'];const hr=(x,y)=>{assert.equal(h.split(x).length,2,x);h=h.replace(x,()=>y)};
hr("const {createRecovery315}=require('./downtime-recovery.cjs');","const {createRecovery315}=require('./downtime-recovery.cjs');\nconst {createKickBansShared697}=require('./kickbans-shared-697.cjs');");
hr('achievementFetcher=fetch}={})','achievementFetcher=fetch,banHistoryFetcher=fetch,banHistoryClock=clock,banHistoryEnabled=false}={})');
hr('state.monitor312={load:null,history:[]};',"const banHistory697=createKickBansShared697(db,m,{fetcher:banHistoryFetcher,clock:banHistoryClock,enabled:banHistoryEnabled===true&&process.env.RANKING_OFFLINE_TEST==='1'});\n state.monitor312={load:null,history:[]};");
hr('state.lastCapture=now;state.error=null;','state.lastCapture=now;state.error=null;'); // actual offline collector tick via private fixture IPC below, never from read route
hr("if(path==='annual-ranking')","if(path==='kickbans-history-697'){if(u.search)return {status:'error',rows:[]};return banHistory697.read();}\n  if(path==='annual-ranking')");
hr('close:()=>{diskCompression.close();db.close();},storage:S','close:()=>{banHistory697.stop();diskCompression.close();db.close();},storage:S,...(process.env.RANKING_OFFLINE_TEST===\'1\'?{banHistoryFixture697:banHistory697}:{})');
modules['home-archive.cjs']=h;s=s.slice(0,a)+JSON.stringify(modules)+s.slice(b);
const sr=(x,y)=>{assert.equal(s.split(x).length,2,x.slice(0,120));s=s.replace(x,()=>y)};
sr("homeArchiveRequire308('./gift-usage-338.cjs'));","homeArchiveRequire308('./gift-usage-338.cjs'),homeArchiveRequire308('./ban-integration-fixture.cjs'));");
const i=s.indexOf('const insert="let homeArchiveInstance308=')+'const insert='.length,z=s.indexOf('";\n const patch=',i)+1;assert.ok(i>13&&z>i);let insert=JSON.parse(s.slice(i,z));
const ir=(x,y)=>{assert.equal(insert.split(x).length,2,x);insert=insert.replace(x,()=>y)};
ir('let homeArchiveInstance308=null,homeArchiveTimer308=null,reporterHome320=null;','let homeArchiveInstance308=null,homeArchiveTimer308=null,reporterHome320=null,banFixture702=null,banPending702=null,banStopping702=false;');
ir("function getHomeArchive308(){if(!homeArchiveInstance308){const la=require('./live-stats.cjs').homeArchiveApi308;homeArchiveInstance308=la.createHomeArchive308(process.env.RANKING_DATA_DIR||require('node:path').join(__rankingBase,'data'),la);}return homeArchiveInstance308;}",
`function getHomeArchive308(){if(banStopping702)throw Error('fixture archive draining');if(!homeArchiveInstance308){const la=require('./live-stats.cjs').homeArchiveApi308,data=process.env.RANKING_DATA_DIR||require('node:path').join(__rankingBase,'data');let opts={};if(process.env.RANKING_OFFLINE_TEST==='1'&&process.env.RANKING_BAN_SHARED_FIXTURE==='1'){banFixture702=la.createBanIntegrationFixture(data);opts={banHistoryEnabled:true,banHistoryFetcher:banFixture702.fetcher,banHistoryClock:banFixture702.clock,recoveryEnabled:false,endedEventEnabled:false};}homeArchiveInstance308=la.createHomeArchive308(data,la,opts);}return homeArchiveInstance308;}
if(process.env.RANKING_OFFLINE_TEST==='1'&&process.env.RANKING_BAN_SHARED_FIXTURE==='1'){
 require('./live-stats.cjs').drainBanIntegration702=async()=>{banStopping702=true;try{homeArchiveInstance308?.banHistoryFixture697?.stop();await banPending702;}finally{if(homeArchiveInstance308){homeArchiveInstance308.close();homeArchiveInstance308=null;}}};
 process.on('message',msg=>{if(msg?.kind!=='ranking-ban-fixture-tick'||typeof msg.request!=='string'||!/^[-a-z0-9]{1,64}$/.test(msg.request)||banStopping702||banPending702)return;
  try{const a=getHomeArchive308();if(!banFixture702||msg.token!==banFixture702.token||!banFixture702.committed())throw Error('not committed');banPending702=Promise.resolve(a.banHistoryFixture697.tick()).then(()=>{if(process.connected)process.send({kind:'ranking-ban-fixture-result',request:msg.request,ok:true});},()=>{if(process.connected)process.send({kind:'ranking-ban-fixture-result',request:msg.request,ok:false});}).finally(()=>{banPending702=null});}catch{if(process.connected)process.send({kind:'ranking-ban-fixture-result',request:msg.request,ok:false})}
 });
}
`);
s=s.slice(0,i)+JSON.stringify(insert)+s.slice(z);
sr('if(controller)await controller.drainForCoreStop();','if(controller)await controller.drainForCoreStop();\n    if(typeof module.exports.drainBanIntegration702===\'function\')await module.exports.drainBanIntegration702();');
j.files['live-stats.cjs']=s;
const result=Buffer.from(JSON.stringify(j)+'\n');assert.ok(result.length<=2*1024*1024);for(const [k,v] of Object.entries(j.files))assert.ok(Buffer.byteLength(v)<=512*1024,k);
fs.writeFileSync(output,result,{flag:'wx'});console.log('OFFLINE signed-core target only',sha(result),result.length,Buffer.byteLength(s));
