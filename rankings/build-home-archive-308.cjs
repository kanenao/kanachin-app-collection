'use strict';
// Construct a whitelist-compatible updater bundle without modifying the
// immutable v0.5.193 release. The server and details wrappers are at 512 KiB;
// embed the trusted archive modules in the smaller live-stats wrapper.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=process.argv[2]||path.join(root,'live-ranking-updates'),src=process.argv[3]||path.join(root,'live-ranking-updates','v0.5.193.json'),version=process.argv[4]||'0.5.194',bundle=JSON.parse(fs.readFileSync(src,'utf8'));assert.equal(bundle.version,'0.5.193');bundle.version=version;
for(const k of Object.keys(bundle.files))bundle.files[k]=bundle.files[k].replaceAll('0.5.193',version);
const thumb324=require('./thumb-history-324.cjs');bundle.files['details.cjs']=thumb324.patchThumbDetails324(bundle.files['details.cjs']);
const names=['creator-history','creator-search','creator-daily','creator-gifts','creator-gift-archive','creator-insights','kick-observations','kick-estimates-shared','kick-viewer-archive','home-archive-relay','live-reporter','reporter-home-320','nico-achievements-321'],table={};
for(const name of names){let code=fs.readFileSync(path.join(__dirname,name+'.mjs'),'utf8'),exports=[];code=code.replace(/^import\s+({[^}]+})\s+from\s+['"]\.\/([^'"]+)['"];?/gm,(_,binding,file)=>'const '+binding+'=require('+JSON.stringify(file)+');');code=code.replace(/^export\s+(async\s+)?(function|const|let|class)\s+(\w+)/gm,(_,a,b,c)=>{exports.push(c);return (a||'')+b+' '+c;});assert.ok(!/^export\s|^import\s/m.test(code));table[name+'.mjs']=code+'\nObject.assign(module.exports,{'+exports.join(',')+'});';}
table['./ranking-acquisition-325.cjs']=fs.readFileSync(path.join(__dirname,'ranking-acquisition-325.cjs'),'utf8');
table['./gift-usage-338.cjs']=fs.readFileSync(path.join(__dirname,'gift-usage-338.cjs'),'utf8');
table['./reporter-home-320.cjs']=fs.readFileSync(path.join(__dirname,'reporter-home-320.cjs'),'utf8');
table['./ended-events-318.cjs']=fs.readFileSync(path.join(__dirname,'ended-events-318.cjs'),'utf8');
table['./downtime-recovery.cjs']=fs.readFileSync(path.join(__dirname,'downtime-recovery.cjs'),'utf8');
table['./kick-raid-commands-319.cjs']=fs.readFileSync(path.join(__dirname,'kick-raid-commands-319.cjs'),'utf8');
table['./disk-compression-323.cjs']=fs.readFileSync(path.join(__dirname,'disk-compression-323.cjs'),'utf8');
table['home-archive.cjs']=fs.readFileSync(path.join(__dirname,'home-archive.cjs'),'utf8');
const loader=`
const patchThumbHistory324=${thumb324.patchThumbHistory324.toString()};
const homeArchiveModules308=${JSON.stringify(table)};
const homeArchiveCache308=new Map();
function homeArchiveRequire308(name){if(!Object.hasOwn(homeArchiveModules308,name))return require(name);if(homeArchiveCache308.has(name))return homeArchiveCache308.get(name).exports;const mod={exports:{}};homeArchiveCache308.set(name,mod);new Function('require','module','exports',homeArchiveModules308[name])(homeArchiveRequire308,mod,mod.exports);return mod.exports;}
const homeArchiveApi308=Object.assign({},...${JSON.stringify(names.map(n=>n+'.mjs'))}.map(homeArchiveRequire308),homeArchiveRequire308('home-archive.cjs'),homeArchiveRequire308('./kick-raid-commands-319.cjs'),homeArchiveRequire308('./reporter-home-320.cjs'),homeArchiveRequire308('./ranking-acquisition-325.cjs'),homeArchiveRequire308('./gift-usage-338.cjs'));
module.exports.homeArchiveApi308=homeArchiveApi308;
const baseActiveGiftSource308=module.exports.activeGiftSource193;
module.exports.activeGiftSource193=function(source){
 source=baseActiveGiftSource308(source);
 const insert="let homeArchiveInstance308=null,homeArchiveTimer308=null,reporterHome320=null;let rankAcquisition325=null;function getRankAcquisition325(){return rankAcquisition325??=require('./live-stats.cjs').homeArchiveApi308.createRankingAcquisition325(process.env.RANKING_DATA_DIR||require('node:path').join(__rankingBase,'data'));}function getReporterHome320(){return reporterHome320??=require('./live-stats.cjs').homeArchiveApi308.createReporterHome320(process.env.RANKING_DATA_DIR||require('node:path').join(__rankingBase,'data'),process.env.KICK_CLIENT_SECRET);}function getHomeArchive308(){if(!homeArchiveInstance308){const la=require('./live-stats.cjs').homeArchiveApi308;homeArchiveInstance308=la.createHomeArchive308(process.env.RANKING_DATA_DIR||require('node:path').join(__rankingBase,'data'),la);}return homeArchiveInstance308;}function homeArchiveTick308(){try{const a=getHomeArchive308(),la=require('./live-stats.cjs').homeArchiveApi308;void a.capture(snapshot,()=>giftNewsResponse180(),()=>nicoGiftEvents.summary(),()=>homeKick.giftRank143(kickFx162),(snap,now)=>la.fullGiftRows308(snap,require('./live-stats.cjs'),now),()=>homeKick.pendingRaidCommands319(),ids=>homeKick.ackRaidCommands319(ids));void a.migrate().catch(()=>{});}catch{}}\\n";
 const patch=(from,to)=>{if(source.split(from).length!==2)throw Error('home archive anchor '+from);source=source.replace(from,()=>to);};
 // Enrich the existing verified Webhook transaction, not arbitrary/public chat history.
 patch("PRIMARY KEY(bid,kind,day));');", "PRIMARY KEY(bid,kind,day));');require('./live-stats.cjs').homeArchiveApi308.initKickCommands319(db);");
 patch("if(Number(result.changes)){if(type!==chat){let before=", "if(Number(result.changes)){if(type===chat)require('./live-stats.cjs').homeArchiveApi308.recordKickCommand319(db,p,targets,at,secret,message);if(type!==chat){let before=");
 patch("return {sync,handle,apply,health,processEvent,giftFor,", "return {sync,handle,apply,health,processEvent,giftFor,pendingRaidCommands319:()=>require('./live-stats.cjs').homeArchiveApi308.pendingKickCommands319(db),ackRaidCommands319:ids=>require('./live-stats.cjs').homeArchiveApi308.ackKickCommands319(db,ids),");
 patch('function refresh(){',insert+'function refresh(){');
 patchThumbHistory324(source,patch);
 patch("if(p==='/api/kick-webhook')return void homeKick.handle(req,res);","if(p==='/api/internal/reporter-store-320'||p==='/api/reporter-public-321'){res.removeHeader('Access-Control-Allow-Origin');void getReporterHome320().handle(req,res);return;}if(p==='/api/kick-webhook')return void homeKick.handle(req,res);");
 patch('snapshot={status:n.rows.length','snapshot={rankingAcquisition325:getRankAcquisition325().view(),homeArchive308:homeArchiveInstance308?homeArchiveInstance308.health():{ready:false},status:n.rows.length');
 patch('function schedule(name,fn,...args){return scheduleBase191(name,async(...params)=>{try{return await fn(...params);}catch(e){homeError191(name,e);throw e;}},...args);}',"function schedule(name,fn,...args){return scheduleBase191(name,async(...params)=>{try{return await (['niconico','kick','bridge'].includes(name)?getRankAcquisition325().run(name,fn,...params):fn(...params));}catch(e){homeError191(name,e);throw e;}},...args);}");
 patch("if(p==='/api/nico-gift-news')","if(p.startsWith('/api/home-archive/')){try{getHomeArchive308().route(u).then(d=>send(req,res,d,d.status==='error'?400:200)).catch(()=>send(req,res,{status:'unavailable',rows:[]},503));}catch{return send(req,res,{status:'unavailable',rows:[]},503);}return;}if(p==='/api/nico-gift-news')");
 patch('refresh();setInterval(refresh,10000).unref();',"refresh();if(process.env.RANKING_OFFLINE_TEST!=='1'){getReporterHome320();homeArchiveTick308();homeArchiveTimer308=setInterval(homeArchiveTick308,15000);homeArchiveTimer308.unref();}setInterval(refresh,10000).unref();");
 patch('async function bridgeUpdate(){',"async function bridgeUpdate(){const direct=publicRows.kick,age=Date.now()-Date.parse(direct?.at);if(direct?.source==='Kick公式API'&&!direct.stale&&direct.rows?.length&&age>=0&&age<=90000){delete errors.bridge_kick;delete errors.bridge;return 60000;}");
 return source;
};
`;
bundle.files['live-stats.cjs']+='\n'+loader;
let total=0;for(const [k,v] of Object.entries(bundle.files)){const n=Buffer.byteLength(v);assert.ok(n<=512*1024,k+' '+n);total+=n;}assert.ok(total<=2*1024*1024);
fs.mkdirSync(dir,{recursive:true});const data=Buffer.from(JSON.stringify(bundle)),file='v'+version+'.json';fs.writeFileSync(path.join(dir,file),data);const manifest={schema:1,channel:'stable',version,bundle:file,sha256:crypto.createHash('sha256').update(data).digest('hex')};fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log(file,manifest.sha256,'bytes',data.length,'unpacked',total);
