'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const [mode,source,sha,dbPath,lockPath]=process.argv.slice(2);
let lock,store,timer,closed=false;
function close(){if(closed)return;closed=true;clearInterval(timer);try{store?.close()}catch{process.exit(1)}try{lock?.close()}catch{}}
function send(m){if(process.connected)process.send(m)}
process.once('disconnect',()=>{close();process.exit(0)});
try{
 lock=new DatabaseSync(lockPath);
 lock.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');
 if(crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex')!==sha)throw Error('invalid module');
 const impl=require(source);
 store=impl.createBoard600({filename:dbPath});
 const accept=impl.createBoardRelay600({store,secret:process.env.BOARD_HOME_LINK_SECRET});
 const h=store.handle('health',{});
 if(h.state!=='ready'||h.schema!==1||h.perThread!==1000||h.nextThreads!==true||h.hardThreadDeletion!==true||h.persistentPosterId!==true||h.reversibleThreadRemoval!==true||h.verifiedAdminPosting!==true)throw Error('incompatible module');
 if(mode==='preflight'){close();send({kind:'ready'});process.disconnect();}
 else if(mode==='serve'){
  timer=setInterval(()=>{try{store.purgeExpired()}catch{}},3600000);timer.unref();
  process.on('message',m=>{
   if(m?.kind==='drain'){close();process.disconnect();return}
   if(m?.kind!=='request')return;
   try{send({kind:'result',id:m.id,ok:true,data:accept(m.headers,m.body)})}
   catch(e){send({kind:'result',id:m.id,ok:false,status:[400,401,403,404,409,413,423,429,503].includes(e.status)?e.status:503})}
  });send({kind:'ready'});
 }else throw Error('mode');
}catch{send({kind:'failed'});if(process.connected)process.disconnect();process.exitCode=1;}
