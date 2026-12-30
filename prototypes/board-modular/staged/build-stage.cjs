'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const input=process.argv[2],out=process.argv[3];
if(!input||!out)throw Error('usage: build-stage.cjs exact-v1.4.3.json derived-test.json');
const raw=fs.readFileSync(input);
if(sha(raw)!=='79088f9b1772ca024fb361a161a07ed223d8907aad756e89fe852f1281f761d7')throw Error('invalid immutable #692 candidate');
const j=JSON.parse(raw),file=j.files['live-stats.cjs'];
const start="const moduleBoard600=(()=>{const module={exports:{}};",end="\nreturn module.exports})();";
const i=file.indexOf(start),z=file.indexOf(end,i);if(i<0||z<0)throw Error('board boundary');
const board=file.slice(i+start.length,z)+'\n';
const manager=fs.readFileSync(path.join(__dirname,'manager.cjs'),'utf8').replace(/\r\n/g,'\n');
const child=fs.readFileSync(path.join(__dirname,'child.cjs'),'utf8').replace(/\r\n/g,'\n');
const anchor='send(200,accept(req.headers,body));';if(file.split(anchor).length!==2)throw Error('relay boundary');
const appended=`
 // This derived stage is OFFLINE_TEST gated; not a deployable home release.
 if(process.env.RANKING_OFFLINE_TEST==='1'&&process.env.RANKING_BOARD_MODULAR_STAGE_TEST==='1'){
  const factory=(()=>{const module={exports:{}};${manager}\nreturn module.exports})();
  const bootCode=${JSON.stringify(board)},childCode=${JSON.stringify(child)};
  let controller=null,starting=null,timer=null;
  const originalBoard=module.exports.homeBoardHttp600;
  async function ready(){
   if(!controller){
    const data=process.env.RANKING_DATA_DIR;
    if(!data||!process.env.BOARD_TEST_MODULE_PUBLIC_KEY||!process.env.BOARD_TEST_MODULE_PACKAGE_DIR)throw Error('test configuration');
    controller=new factory.BoardModuleStage({data,bootstrap:bootCode,childCode,key:process.env.BOARD_TEST_MODULE_PUBLIC_KEY,secret:process.env.BOARD_HOME_LINK_SECRET,packageDir:process.env.BOARD_TEST_MODULE_PACKAGE_DIR});
    timer=setInterval(()=>{if(controller.status().state==='ready')controller.update().catch(()=>{});else controller.boot().catch(()=>{});},250);timer.unref();
   }
   if(controller.status().state!=='ready'&&!starting){starting=controller.boot().finally(()=>{starting=null})}
   if(starting)await starting;
   return controller;
  }
  module.exports.homeBoardHttp600=async function(req,res){
   if(process.env.RANKING_BOARD_ENABLED!=='1'||typeof process.env.BOARD_HOME_LINK_SECRET!=='string'||process.env.BOARD_HOME_LINK_SECRET.length<32)return originalBoard(req,res);
   try{
    const c=await ready();
    await moduleBoard600.boardHttp600(req,res,async(headers,body)=>{
     const value=await c.call(headers,body);
     if(JSON.parse(body).action==='health')return {...value,boardModule:{...c.status(),testChildPid:c.child?.pid||null}};
     return value;
    });
   }catch{if(!res.headersSent&&!res.destroyed){res.writeHead(503,{'content-type':'application/json','cache-control':'no-store','connection':'close'});res.end(JSON.stringify({error:'board unavailable'}))}}
  };
 }
`;
j.files['live-stats.cjs']=file.replace(anchor,'send(200,await accept(req.headers,body));')+'\n'+appended;
const result=JSON.stringify(j)+'\n';if(Buffer.byteLength(result)>2*1024*1024||Object.values(j.files).some(s=>Buffer.byteLength(s)>512*1024))throw Error('original updater size limit');
fs.writeFileSync(out,result,{flag:'wx'});console.log('Derived offline stage only; live-stats bytes',Buffer.byteLength(j.files['live-stats.cjs']),'bundle bytes',Buffer.byteLength(result),'sha',sha(result));
