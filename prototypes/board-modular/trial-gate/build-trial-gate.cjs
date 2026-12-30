'use strict';
// Trial gate derived from exact prior OFFLINE proof. Not a home update bundle.
const fs=require('node:fs'),crypto=require('node:crypto');
const input=process.argv[2],output=process.argv[3];if(!input||!output)throw Error('usage: build-trial-gate.cjs exact-derived.json gated-offline.json');
const raw=fs.readFileSync(input),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
if(sha(raw)!=='e5db382e6e88c5ecd6e0d4ee0ff7c9c228c3c54cead3dadc8c3c3eba596e290e')throw Error('invalid exact offline input');
const j=JSON.parse(raw);let source=j.files['live-stats.cjs'];
function replace(a,b){if(source.split(a).length!==2)throw Error('trial gate anchor mismatch');source=source.replace(a,()=>b)}
replace("  let controller=null,starting=null,timer=null;",`  // Offline proof: only committed active core may process external board actions.
  function coreTrialBoardOpen(){
   let db;
   try{
    if(process.env.RANKING_OFFLINE_TEST!=='1'||process.env.RANKING_BOARD_MODULAR_STAGE_TEST!=='1'||process.env.RANKING_CORE_BOOTSTRAP_TRIAL==='1')return false;
    const seq=Number(process.env.RANKING_CORE_GATE_SEQ),data=process.env.RANKING_DATA_DIR;
    if(!Number.isSafeInteger(seq)||seq<1||typeof data!=='string'||!p0.isAbsolute(data))return false;
    const control=p0.join(p0.dirname(data),'.core-activation-proof','journal.sqlite');
    if(!fs0.lstatSync(control).isFile())return false;
    const {DatabaseSync}=require('node:sqlite');db=new DatabaseSync(control,{readOnly:true});
    db.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=0');
    const s=db.prepare('SELECT active,phase,run,pid FROM state WHERE id=1').get();
    return s?.active===seq&&s.pid===process.pid&&s.run==='running'&&['idle','staged'].includes(s.phase);
   }catch{return false}finally{try{db?.close()}catch{}}
  }
  let controller=null,starting=null,timer=null;`);
replace("timer=setInterval(()=>{if(controller.status().state==='ready')controller.update().catch(()=>{});else controller.boot().catch(()=>{});},250);", "timer=setInterval(()=>{if(controller.status().state==='ready'){if(coreTrialBoardOpen())controller.update().catch(()=>{});}else controller.boot().catch(()=>{});},250);");
replace("     const value=await c.call(headers,body);\n     if(JSON.parse(body).action==='health')return {...value,boardModule:{...c.status(),testChildPid:c.child?.pid||null}};",`     let action;try{action=JSON.parse(body)?.action}catch{}
     if(action!=='health'&&!coreTrialBoardOpen())throw Object.assign(Error('board maintenance'),{status:503});
     const value=await c.call(headers,body);
     if(action==='health')return {...value,boardModule:{...c.status(),testChildPid:c.child?.pid||null,externalBoardOpen:coreTrialBoardOpen()}};`);
j.files['live-stats.cjs']=source;
const bytes=Buffer.from(JSON.stringify(j)+'\n');
if(bytes.length>2*1024*1024||Object.values(j.files).some(s=>Buffer.byteLength(s)>512*1024))throw Error('original updater size gate');
fs.writeFileSync(output,bytes,{flag:'wx'});console.log('Trial-gated OFFLINE derivative only; SHA',sha(bytes),'bytes',bytes.length,'live-stats',Buffer.byteLength(source));
