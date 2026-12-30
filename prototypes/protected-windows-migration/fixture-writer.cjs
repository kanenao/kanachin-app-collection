'use strict';
const http=require('node:http'),{DatabaseSync}=require('node:sqlite');
if(process.env.RANKING_PROTECTED_MIGRATION_FIXTURE!=='1'||!process.connected)process.exit(2);
const [database,taskId,version,token]=process.argv.slice(2);let lock,server;
try{lock=new DatabaseSync(database);lock.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE')}catch{try{lock?.close()}catch{}process.exit(3)}
server=http.createServer((req,res)=>{if(req.url!=='/health'){res.statusCode=404;res.end();return}res.setHeader('content-type','application/json');res.end(JSON.stringify({taskId,version,token,pid:process.pid}))});
server.listen(0,'127.0.0.1',()=>process.send({kind:'ready',port:server.address().port,taskId,version,token,pid:process.pid}));
let stopping=false;function stop(){if(stopping)return;stopping=true;server.close(()=>{lock.close();process.exit(0)})}
process.on('message',m=>{if(m?.kind==='shutdown'&&m.token===token)stop()});process.once('disconnect',stop);
