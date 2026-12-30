'use strict';
// Review-only derivative of the exact protected #721 fixture. No production feed.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [input,boardInput,chatInput,derivedInput,out,boardOut,derivedOut]=process.argv.slice(2);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex');
const norm=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const raw=fs.readFileSync(input),oldDigest='35d86d851760b0fd8678b99f0cc8f9cf9ddcd9b5866ce9db7c444129db792ee0';
assert.equal(sha(raw),oldDigest,'exact protected #721 baseline');
let board=norm(boardInput),chat=norm(chatInput);
assert.equal(blob(board),'a5c6a186fe5a3473f75fffc0675b61452e573de2','exact category draft #778');
assert.equal(blob(chat),'fcfccc7f961ebeec28bd216aebb5412b23bc9ecc','exact home chat #772 module');
function rep(s,a,b){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,100));return s.replace(a,()=>b)}
board=rep(board,'allowCategoryPosting=null})','allowCategoryPosting=null,allowNewThreadAutoPublish=null})');
board=rep(board,' function categoryWritable(t){'," function autoPublishReady(){try{return typeof allowNewThreadAutoPublish==='function'&&allowNewThreadAutoPublish()===true}catch{return false}}\n function categoryWritable(t){");
board=rep(board,'   let id,num;','   const autoPublic=create&&autoPublishReady();const submissionState=autoPublic?\'public\':\'pending\';\n   let id,num;');
board=rep(board,"VALUES(?,?,?,?,'pending',1,?,?)\",p.category,title,now,now,previous,p.category==='talk'?0:1)","VALUES(?,?,?,?,?,1,?,?)\",p.category,title,now,now,submissionState,previous,p.category==='talk'?0:1)");
board=rep(board,"VALUES(?,?,?,?,?,'pending',?,?,?)\",id,num,name,body,now,posterId,adminPost?'admin':null,tripToken)","VALUES(?,?,?,?,?,?,?,?,?)\",id,num,name,body,now,submissionState,posterId,adminPost?'admin':null,tripToken)");
board=rep(board,"return {state:'pending',message:'管理者確認後に公開されます'};","return autoPublic?{state:'public',threadId:id,message:'新しいスレッドを公開しました'}:{state:'pending',message:'管理者確認後に公開されます'};");
board=rep(board,"...(categoryReady()?{activeCategoryPosting:true}:{})};","...(categoryReady()?{activeCategoryPosting:true}:{}),...(autoPublishReady()?{autoPublishNewThreads:true}:{})};");
// Check both feature flags only in the committed, authenticated sole board writer.
const j=JSON.parse(raw);assert.equal(j.version,'1.4.3');let s=j.files['live-stats.cjs'];
const a=s.indexOf('const bootCode=')+'const bootCode='.length,b=s.indexOf(',childCode=',a),e=s.indexOf(';\n',b);assert.ok(a>14&&b>a&&e>b);
assert.equal(blob(JSON.parse(s.slice(a,b))),'c4a04b107596fd44ba7a59227de8c8804fd7fb26');
let child=JSON.parse(s.slice(b+',childCode='.length,e));
child=rep(child,'store=impl.createBoard600({filename:dbPath,allowScheduledDeletion:committedWriter});',"store=impl.createBoard600({filename:dbPath,allowScheduledDeletion:committedWriter,allowCategoryPosting:()=>process.env.RANKING_BOARD_ACTIVE_CATEGORIES_ENABLED==='1'&&committedWriter(),allowNewThreadAutoPublish:()=>process.env.RANKING_BOARD_AUTO_PUBLISH_NEW_THREADS==='1'&&committedWriter()});");
s=s.slice(0,a)+JSON.stringify(board)+',childCode='+JSON.stringify(child)+s.slice(e);
s=rep(s,"BOARD_HOME_LINK_SECRET:temporary?crypto.randomBytes(32).toString('hex'):this.secret},stdio:","BOARD_HOME_LINK_SECRET:temporary?crypto.randomBytes(32).toString('hex'):this.secret,RANKING_BOARD_ACTIVE_CATEGORIES_ENABLED:!temporary&&process.env.RANKING_BOARD_ACTIVE_CATEGORIES_ENABLED==='1'?'1':'0',RANKING_BOARD_AUTO_PUBLISH_NEW_THREADS:!temporary&&process.env.RANKING_BOARD_AUTO_PUBLISH_NEW_THREADS==='1'?'1':'0'},stdio:");
s=rep(s,'let controller=null,starting=null,timer=null,coreStopping=false,drainPromise=null;','let controller=null,starting=null,timer=null,coreStopping=false,drainPromise=null;\n  module.exports.tvChatCommitted782=coreTrialBoardOpen;');
s=rep(s,'coreStopping=true;clearInterval(timer);',"coreStopping=true;clearInterval(timer);if(typeof module.exports.drainTvChat782==='function')module.exports.drainTvChat782();");
// The chat service has its own database; never open, initialize, purge or serve during trial/drain.
chat=rep(chat,'function makeTvChatHttp770({directory,secret,enabled,clock=Date.now}){','function makeTvChatHttp770({directory,secret,enabled,clock=Date.now,allow=()=>false}){');
chat=rep(chat,'let store=null,busy=0,timer=null;','let store=null,busy=0,timer=null,closed=false;\n const open=()=>{try{return !closed&&enabled&&allow()===true}catch{return false}};');
chat=rep(chat,'const getStore=initialize=>{if(!store){','const getStore=initialize=>{if(!open())throw fail(503,\'unavailable\');if(!store){');
chat=rep(chat,'try{store?.purge()}catch{}','try{if(open())store?.purge()}catch{}');
chat=rep(chat,'if(!enabled||!tag(secret)){','if(!open()||!tag(secret)){');
chat=rep(chat,"if(d.action==='init'){","if(!open())throw fail(503,'unavailable');\n   if(d.action==='init'){");
chat=rep(chat,'close(){clearInterval(timer);store?.close();store=null;}','close(){closed=true;clearInterval(timer);store?.close();store=null;}');
chat=rep(chat,'async function homeTvChatHttp770(req,res){','async function homeTvChatHttp770(req,res,allow){');
chat=rep(chat,'if(!enabled||!tag(secret)||secret===process.env.BOARD_HOME_LINK_SECRET','if(!enabled||typeof allow!==\'function\'||!allow()||!tag(secret)||secret===process.env.BOARD_HOME_LINK_SECRET');
chat=rep(chat,"secret,enabled});\n await defaultHttp770.http","secret,enabled,allow});\n await defaultHttp770.http");
chat=rep(chat,'function startTvChatCleanup770(){','function startTvChatCleanup770(allow){if(defaultHttp770||typeof allow!==\'function\'||!allow()||process.env.RANKING_TV_CHAT_ENABLED!==\'1\')return;');
chat=rep(chat,'makeTvChatHttp770({directory,secret,enabled});if(service.startExisting())','makeTvChatHttp770({directory,secret,enabled,allow});if(service.startExisting())');
chat=rep(chat,'module.exports={createTvChatStore770,makeTvChatHttp770,relaySignature770,homeTvChatHttp770,startTvChatCleanup770};','function closeTvChat782(){defaultHttp770?.close();defaultHttp770=null;}\nmodule.exports={createTvChatStore770,makeTvChatHttp770,relaySignature770,homeTvChatHttp770,startTvChatCleanup770,closeTvChat782};');
const embed=`
const tvHomeModule782=(()=>{const module={exports:{}};
${chat}
return module.exports;})();
const tvAllowed782=()=>module.exports.tvChatCommitted782?.()===true;
module.exports.homeTvChatHttp770=(req,res)=>tvHomeModule782.homeTvChatHttp770(req,res,tvAllowed782);
let tvCleanupWait782=null;
module.exports.startTvChatCleanup770=()=>{if(tvCleanupWait782||process.env.RANKING_TV_CHAT_ENABLED!=='1')return;tvCleanupWait782=setInterval(()=>{if(tvAllowed782()){clearInterval(tvCleanupWait782);tvCleanupWait782=null;tvHomeModule782.startTvChatCleanup770(tvAllowed782);}},3000);tvCleanupWait782.unref();};
module.exports.drainTvChat782=()=>{clearInterval(tvCleanupWait782);tvCleanupWait782=null;tvHomeModule782.closeTvChat782();};
const priorTvChatSource782=module.exports.activeGiftSource193;
module.exports.activeGiftSource193=function(source){const text=priorTvChatSource782(source),anchor="if(p==='/api/internal/board-v1')";if(text.split(anchor).length!==2)throw Error("tv chat route anchor changed");return text.replace(anchor,"if(p==='/api/internal/tv-shared-chat-v1'){require('./live-stats.cjs').homeTvChatHttp770(req,res);return;}"+anchor)+"\\nif(require.main===module)require('./live-stats.cjs').startTvChatCleanup770();\\n";};
`;
s+=embed;j.files['live-stats.cjs']=s;
const bytes=Buffer.from(JSON.stringify(j)+'\n'),digest=sha(bytes);
assert.equal(Object.keys(j.files).length,12);assert.ok(bytes.length<=2097152);for(const [k,v] of Object.entries(j.files))assert.ok(Buffer.byteLength(v)<=524288,k+' exceeds original updater cap');
fs.writeFileSync(out,bytes,{flag:'wx'});fs.writeFileSync(boardOut,board,{flag:'wx'});
const names=['bootstrap/bootstrap.cjs','staged/supervisor-guard.cjs','feeds/signed-feeds.cjs','operational/runtime-config.cjs','operational/runtime-controller.cjs','operational/service-status.cjs','compatibility/contract.cjs','compatibility/public-async-adapter.cjs','compatibility/reviewed-input-contract.cjs','activation/core-activation.cjs','operational-integrated/installer.cjs','operational-integrated/launcher.cjs'];
for(const n of names){let text=norm(path.join(derivedInput,n));if(['activation/core-activation.cjs','operational-integrated/installer.cjs','operational-integrated/launcher.cjs'].includes(n))text=rep(text,oldDigest,digest);const dest=path.join(derivedOut,n);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,text,{flag:'wx'});}
console.log('INTEGRATED OFFLINE ONLY',digest,'board blob',blob(board),'files',Object.keys(j.files).length,'bytes',bytes.length,'live-stats',Buffer.byteLength(s));
