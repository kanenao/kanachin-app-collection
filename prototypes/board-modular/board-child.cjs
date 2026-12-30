'use strict';
// Non-production proof. No public HTTP listener. The child uses parent IPC only.
const {createHash}=require('node:crypto'),fs=require('node:fs');
const [mode,source,expected,db]=process.argv.slice(2);
let store,accept;
const send=o=>{if(process.connected)process.send(o)};
function close(){try{store?.close()}catch{}}
process.once('disconnect',()=>{close();process.exit(0)});
try{
 if(createHash('sha256').update(fs.readFileSync(source)).digest('hex')!==expected)throw Error('digest mismatch');
 const impl=require(source);
 store=impl.createBoard600({filename:db});
 accept=impl.createBoardRelay600({store,secret:process.env.BOARD_HOME_LINK_SECRET});
 const h=store.handle('health',{});
 if(h.state!=='ready'||h.schema!==1||h.perThread!==1000||h.nextThreads!==true||h.reversibleThreadRemoval!==true||h.persistentPosterId!==true||h.verifiedAdminPosting!==true)throw Error('incompatible board API');
 if(mode==='preflight'){close();send({kind:'ready',health:h});process.disconnect();}
 else if(mode==='serve'){
  process.on('message',m=>{
   if(m?.kind==='drain'){close();process.disconnect();return;}
   if(m?.kind!=='request')return;
   try{send({kind:'result',id:m.id,ok:true,data:accept(m.headers,m.body)});}
   catch(e){send({kind:'result',id:m.id,ok:false,status:[400,401,403,404,409,413,423,429,503].includes(e.status)?e.status:503});}
  });
  send({kind:'ready',health:h});
 }else throw Error('bad mode');
}catch{close();send({kind:'failed'});if(process.connected)process.disconnect();process.exitCode=1;}
