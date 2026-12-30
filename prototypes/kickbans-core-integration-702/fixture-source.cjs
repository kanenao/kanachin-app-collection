'use strict';
// Test-only local response fixture. No default or actual network transport.
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
function createBanIntegrationFixture(data){
 if(process.env.RANKING_OFFLINE_TEST!=='1'||process.env.RANKING_BAN_SHARED_FIXTURE!=='1'||!path.isAbsolute(data)||path.basename(data)!=='core-data-fixture')throw Error('offline source only');
 const root=path.dirname(data),marker=path.join(root,'core-activation-fixture.json'),source=path.join(data,'ban-history-source-fixture.json');
 function readFile(file,max){const st=fs.lstatSync(file);if(!st.isFile()||st.size>max)throw Error('fixture file unsafe');return JSON.parse(fs.readFileSync(file,'utf8'))}
 const token=readFile(marker,1024).token;if(!/^[a-f0-9]{32}$/.test(token))throw Error('fixture marker');
 function doc(){const d=readFile(source,65536);if(d.schema!==1||d.token!==token||!Number.isSafeInteger(d.now)||Math.abs(d.now-Date.now())>100*86400000)throw Error('fixture source invalid');return d}
 function committed(){
  let db;try{if(process.env.RANKING_CORE_BOOTSTRAP_TRIAL==='1')return false;const seq=Number(process.env.RANKING_CORE_GATE_SEQ),j=path.join(root,'.core-activation-proof','journal.sqlite');if(!fs.lstatSync(j).isFile()||!Number.isSafeInteger(seq))return false;db=new DatabaseSync(j,{readOnly:true});db.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=1200');const s=db.prepare('SELECT active,phase,run,pid FROM state WHERE id=1').get();return s?.active===seq&&s.pid===process.pid&&s.run==='running'&&['idle','staged'].includes(s.phase)}catch{return false}finally{try{db?.close()}catch{}}
 }
 async function fetcher(url,opt){
  if(!committed()||opt.method!=='GET'||opt.redirect!=='error'||opt.signal?.aborted)throw Error('fixture gate closed');
  const d=doc();let r;if(url==='https://api.kickbans.app/actions/recent')r=d.recent;else{const m=/^https:\/\/api\.kickbans\.app\/users\/([a-z0-9_-]{1,40})$/.exec(url);if(!m||!Object.hasOwn(d.users||{},m[1]))throw Error('fixture source not allowlisted');r=d.users[m[1]]}
  if(![200,403,429,503].includes(r?.status))throw Error('fixture response invalid');
  return new Response(JSON.stringify(r.body||{}),{status:r.status,headers:{'content-type':'application/json',...(r.status===429?{'retry-after':'600'}:{})}});
 }
 return {clock:()=>doc().now,fetcher,committed,token};
}
module.exports={createBanIntegrationFixture};
