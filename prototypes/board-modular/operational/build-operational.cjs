'use strict';
// Separate operational OFFLINE derivative, preserving all earlier fixed proofs.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),raw=fs.readFileSync(process.argv[2]),output=process.argv[3];
if(!output||sha(raw)!=='72fc834d7733f40e6257ff92b3c199ea7dd8f40a485278378b5adf3a6ab7f74c')throw Error('exact gated input required');
const norm=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),prior=norm(path.join(__dirname,'../staged/manager.cjs')),next=norm(path.join(__dirname,'board-manager.cjs')),status=norm(path.join(__dirname,'service-status.cjs'));
const j=JSON.parse(raw);let source=j.files['live-stats.cjs'];
function replace(a,b){if(source.split(a).length!==2)throw Error('operational anchor mismatch: '+a.slice(0,40));source=source.replace(a,()=>b)}
replace(prior,next);
replace("const p=u.pathname;if(p==='/api/internal/board-v1')","const p=u.pathname;if(p==='/api/update-service-status'){const status=require('./live-stats.cjs').operationalUpdateStatus;if(typeof status==='function')return status(req,res);return send(req,res,{},404);}if(p==='/api/internal/board-v1')");
replace("  let controller=null,starting=null,timer=null;",`  let controller=null,starting=null,timer=null,coreStopping=false,drainPromise=null;
  const operationalStatus=(()=>{const module={exports:{}};${status}\nreturn module.exports})();
  module.exports.operationalUpdateStatus=(req,res)=>operationalStatus.respond(req,res,process.env.RANKING_DATA_DIR);
  process.on('message',message=>{
   if(message?.kind!=='ranking-board-drain'||typeof message.token!=='string'||!/^[a-f0-9]{32}$/.test(message.token))return;
   coreStopping=true;clearInterval(timer);
   if(!drainPromise)drainPromise=(async()=>{
    if(process.env.RANKING_OPERATIONAL_DRAIN_FAIL_TEST==='1')throw Error('fixture drain failure');
    if(starting)await starting;
    if(controller)await controller.drainForCoreStop();
    return true;
   })();
   drainPromise.then(()=>{if(process.connected)process.send({kind:'ranking-board-drained',token:message.token,ok:true})},()=>{if(process.connected)process.send({kind:'ranking-board-drained',token:message.token,ok:false})});
  });`);
replace("if(process.env.RANKING_OFFLINE_TEST!=='1'||process.env.RANKING_BOARD_MODULAR_STAGE_TEST!=='1'||process.env.RANKING_CORE_BOOTSTRAP_TRIAL==='1')return false;","if(coreStopping||process.env.RANKING_OFFLINE_TEST!=='1'||process.env.RANKING_BOARD_MODULAR_STAGE_TEST!=='1'||process.env.RANKING_CORE_BOOTSTRAP_TRIAL==='1')return false;");
replace("  async function ready(){\n   if(!controller){","  async function ready(){\n   if(coreStopping)throw Error('board stopping');\n   if(!controller){");
// This new route is absent in standard/gated source; no production activation.
j.files['live-stats.cjs']=source;
const bytes=Buffer.from(JSON.stringify(j)+'\n');if(bytes.length>2*1024*1024||Object.values(j.files).some(s=>Buffer.byteLength(s)>512*1024))throw Error('original updater size limit');
fs.writeFileSync(output,bytes,{flag:'wx'});console.log('Operational OFFLINE derivative only SHA',sha(bytes),'bundle',bytes.length,'live-stats',Buffer.byteLength(source));
