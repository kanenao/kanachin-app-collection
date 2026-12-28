'use strict';
// Pure integration for the existing allowlisted 12-file home bundle. No manifest or release writes.
// Call only from a separately approved future candidate build against its exact latest base.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function embedBoard600(bundle,boardSource){
 assert.equal(bundle.schema,1);assert.equal(Object.keys(bundle.files).length,12);
 assert.ok(typeof bundle.files['live-stats.cjs']==='string'&&typeof bundle.files['server.cjs']==='string');
 assert.equal((bundle.files['server.cjs'].match(/source0=require\('\.\/live-stats\.cjs'\)\.activeGiftSource193\(source0\)/g)||[]).length,1,'existing compiled-source hook moved');
 assert.ok(!bundle.files['live-stats.cjs'].includes('homeBoardHttp600'),'already integrated');
 const suffix='\n// Board source is isolated from other modules and does not create its DB unless enabled.\nconst moduleBoard600=(()=>{const module={exports:{}};'+boardSource+'\nreturn module.exports})();\n'+String.raw`
let boardStore600=null,boardAccept600=null,boardBusy600=0;
module.exports.homeBoardHttp600=async function(req,res){
 const reject=(status,error)=>{if(!res.headersSent&&!res.destroyed){res.writeHead(status,{'content-type':'application/json','connection':'close','cache-control':'no-store'});res.end(JSON.stringify({error}));}};
 if(process.env.RANKING_BOARD_ENABLED!=='1'||typeof process.env.BOARD_HOME_LINK_SECRET!=='string'||process.env.BOARD_HOME_LINK_SECRET.length<32){reject(503,'board disabled');return;}
 if(boardBusy600>=8){reject(429,'board busy');return;}
 boardBusy600++;
 try{
  if(!boardStore600){
   const dir=process.env.RANKING_DATA_DIR||p0.resolve(root0,'data'),filename=p0.join(dir,'board-v1.sqlite');fs0.mkdirSync(dir,{recursive:true});
   if(fs0.existsSync(filename)&&!fs0.lstatSync(filename).isFile())throw Error('unsafe board database');
   boardStore600=moduleBoard600.createBoard600({filename});
   boardAccept600=moduleBoard600.createBoardRelay600({store:boardStore600,secret:process.env.BOARD_HOME_LINK_SECRET});
   const boardTimer600=setInterval(()=>{try{boardStore600.purgeExpired()}catch{}},3600000);boardTimer600.unref();
  }
  await moduleBoard600.boardHttp600(req,res,boardAccept600);
 }catch{reject(503,'board storage unavailable')}finally{boardBusy600--}
};
const existingBoardPatch600=module.exports.activeGiftSource193;
module.exports.activeGiftSource193=function(source){
 const patched=existingBoardPatch600(source);
 const anchor="const p=u.pathname;res.setHeader('Content-Type','application/json; charset=utf-8');";
 if(patched.split(anchor).length!==2)throw Error('board source HTTP anchor changed');
 return patched.replace(anchor,"const p=u.pathname;if(p==='/api/internal/board-v1'){require('./live-stats.cjs').homeBoardHttp600(req,res);return;}res.setHeader('Content-Type','application/json; charset=utf-8');");
};
`;
 const next={...bundle,files:{...bundle.files,'live-stats.cjs':bundle.files['live-stats.cjs']+suffix}};
 assert.ok(Buffer.byteLength(next.files['live-stats.cjs'])<=512*1024,'home module cap exceeded');
 assert.ok(Buffer.byteLength(JSON.stringify(next)+'\n')<=2*1024*1024,'bundle cap exceeded');
 return next;
}
module.exports={embedBoard600};
