'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [base,boardFile,chatFile,gateFile,out]=process.argv.slice(2),raw=fs.readFileSync(base);
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),'e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06');
const b=JSON.parse(raw);assert.equal(b.version,'1.4.6');let s=b.files['live-stats.cjs'];
const board=fs.readFileSync(boardFile,'utf8'),chat=fs.readFileSync(chatFile,'utf8'),gate=fs.readFileSync(gateFile,'utf8');
assert.ok(board.includes('committedWriter=()=>false')&&chat.includes('committedWriter=()=>false')&&gate.includes('makeLiveCapabilityGate920'));
function rep(a,c){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,100));s=s.replace(a,()=>c)}
const opening="const moduleBoard600=(()=>{const module={exports:{}};",closing="return module.exports})();";const i=s.indexOf(opening),j=s.indexOf(closing,i);assert.ok(i>=0&&j>i);
s=s.slice(0,i+opening.length)+board+s.slice(j);
rep('let boardStore600=null,boardAccept600=null,boardBusy600=0;','let boardStore600=null,boardAccept600=null,boardBusy600=0,boardTimer600=null;');
rep(" if(process.env.RANKING_BOARD_ENABLED!=='1'||"," if(!committedWriter921()||process.env.RANKING_BOARD_ENABLED!=='1'||");
rep("boardStore600=moduleBoard600.createBoard600({filename});","boardStore600=moduleBoard600.createBoard600({filename,committedWriter:committedWriter921,allowCategoryPosting:()=>process.env.RANKING_BOARD_ACTIVE_CATEGORIES_ENABLED==='1',allowNewThreadAutoPublish:()=>process.env.RANKING_BOARD_AUTO_PUBLISH_NEW_THREADS==='1'});");
rep("boardAccept600=moduleBoard600.createBoardRelay600({store:boardStore600,secret:process.env.BOARD_HOME_LINK_SECRET});","const accept921=moduleBoard600.createBoardRelay600({store:boardStore600,secret:process.env.BOARD_HOME_LINK_SECRET});boardAccept600=(...args)=>{if(!committedWriter921())throw Object.assign(Error('board unavailable'),{status:503});return accept921(...args)};");
rep("const boardTimer600=setInterval(()=>{try{boardStore600.purgeExpired()}catch{}},3600000);","boardTimer600=setInterval(()=>{try{if(committedWriter921())boardStore600?.purgeExpired()}catch{}},3600000);");
s+=`
const gateModule921=(()=>{const module={exports:{}};
${gate}
return module.exports;})();
const chatModule921=(()=>{const module={exports:{}};
${chat}
return module.exports;})();
let chatService921=null,capabilityGate921=null;
function drain921(){clearInterval(boardTimer600);boardTimer600=null;try{boardStore600?.close()}catch{}boardStore600=null;boardAccept600=null;try{chatService921?.close()}catch{}chatService921=null;}
function committedWriter921(){return capabilityGate921?.committedWriter()===true;}
module.exports.announceHomeCapability921=()=>{if(capabilityGate921)return;capabilityGate921=gateModule921.makeLiveCapabilityGate920({version:'1.4.6',codeDir:__dirname,onDrain:drain921});capabilityGate921.announceBoundListener();};
module.exports.homeTvChatHttp921=async(req,res)=>{
 const secret=process.env.TV_CHAT_HOME_LINK_SECRET,enabled=process.env.RANKING_TV_CHAT_ENABLED==='1';
 if(!committedWriter921()||!enabled||!/^[a-f0-9]{64}$/.test(secret||'')||[process.env.BOARD_HOME_LINK_SECRET,process.env.REPORTER_HOME_LINK_SECRET,process.env.KICK_CLIENT_SECRET].includes(secret)){if(!res.headersSent){res.writeHead(503,{'content-type':'application/json','cache-control':'no-store','connection':'close'});res.end(JSON.stringify({status:'unavailable'}));}return;}
 if(!chatService921)chatService921=chatModule921.makeTvChatHttp770({directory:process.env.RANKING_DATA_DIR||p0.resolve(root0,'data'),secret,enabled,committedWriter:committedWriter921});
 await chatService921.http(req,res);
};
const prior921=module.exports.activeGiftSource193;
module.exports.activeGiftSource193=function(source){
 const out921=prior921(source),route="if(p==='/api/internal/board-v1')",bind="server.listen(PORT,'127.0.0.1',()=>{";
 if(out921.split(route).length!==2||out921.split(bind).length!==2)throw Error('exact capability source anchor changed');
 return out921.replace(route,"if(p==='/api/internal/tv-shared-chat-v1'){require('./live-stats.cjs').homeTvChatHttp921(req,res);return;}"+route).replace(bind,bind+"require('./live-stats.cjs').announceHomeCapability921();");
};
`;
assert.ok(Buffer.byteLength(s)<=524288);
const fixture={...b,files:{...b.files,'live-stats.cjs':s}};
assert.ok(Buffer.byteLength(JSON.stringify(fixture)+'\n')<=2097152);
fs.mkdirSync(out,{recursive:true});for(const [file,value] of Object.entries(fixture.files))fs.writeFileSync(path.join(out,file),value);
console.log('Exact stable core fixture: embedded real board/chat/gate <= original updater limits',Buffer.byteLength(s));
