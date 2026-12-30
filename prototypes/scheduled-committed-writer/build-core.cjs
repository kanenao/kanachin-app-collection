'use strict';
// OFFLINE derivative of exact #708 core; never a stable bundle or production feed.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [input,output]=process.argv.slice(2),raw=fs.readFileSync(input),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),norm=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
assert.equal(sha(raw),'b9b94f275cbd2f60c2610540f09074ed4fe03235e188ad77d6b42e7e339810b7');
const j=JSON.parse(raw);assert.equal(j.version,'1.4.4');j.version='1.4.5';for(const k of Object.keys(j.files))j.files[k]=j.files[k].replaceAll('1.4.4','1.4.5');
const root=path.join(__dirname,'../board-modular'),manager=norm(path.join(root,'operational/board-manager.cjs')),child=norm(path.join(root,'staged/child.cjs'));
function edit(s,a,b){assert.equal(s.split(a).length,2,'anchor: '+a.slice(0,80));return s.replace(a,()=>b)}
const newManager=edit(manager,"path.join(this.root,'writer.sqlite')],{env:","path.join(this.root,'writer.sqlite'),String(p.manifest.sequence),process.env.RANKING_OFFLINE_TEST==='1'&&process.env.RANKING_BOARD_MODULAR_STAGE_TEST==='1'&&process.env.RANKING_CORE_BOOTSTRAP_TRIAL!=='1'?String(process.env.RANKING_CORE_GATE_SEQ||''):'',String(process.pid)],{env:");
let newChild=edit(child,"const [mode,source,sha,dbPath,lockPath]=process.argv.slice(2);","const [mode,source,sha,dbPath,lockPath,boardSeq,coreSeq,parentPid]=process.argv.slice(2);\nconst path=require('node:path');");
newChild=edit(newChild,"try{\n lock=new DatabaseSync(lockPath);",`// Runtime-owned writer gate. No flag alone permits automatic deletion.
function committedWriter(){
 if(mode!=='serve'||closed||!lock||!process.connected||process.ppid!==Number(parentPid)||!Number.isSafeInteger(Number(coreSeq))||Number(coreSeq)<1||!Number.isSafeInteger(Number(boardSeq))||Number(boardSeq)<2||!path.isAbsolute(dbPath)||path.basename(dbPath)!=='board-v1.sqlite')return false;
 const data=path.dirname(dbPath),control=path.join(data,'board-modular','control.sqlite'),journal=path.join(path.dirname(data),'.core-activation-proof','journal.sqlite');
 if(path.resolve(lockPath)!==path.join(data,'board-modular','writer.sqlite'))return false;
 let core,board;
 try{
  if(!fs.lstatSync(journal).isFile()||!fs.lstatSync(control).isFile())return false;
  core=new DatabaseSync(journal,{readOnly:true});core.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=0');
  const c=core.prepare('SELECT active,phase,run,pid FROM state WHERE id=1').get();
  if(c?.active!==Number(coreSeq)||c.pid!==Number(parentPid)||c.run!=='running'||!['idle','staged'].includes(c.phase))return false;
  board=new DatabaseSync(control,{readOnly:true});board.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=0');
  const b=board.prepare('SELECT floor,active,pending FROM release WHERE id=1').get(),m=JSON.parse(b.active).manifest;
  return b.pending===null&&b.floor>=Number(boardSeq)&&m?.service==='board'&&m.abi===1&&m.sequence===Number(boardSeq)&&m.sha256===sha;
 }catch{return false}finally{try{board?.close()}catch{}try{core?.close()}catch{}}
}
try{
 lock=new DatabaseSync(lockPath);`);
newChild=edit(newChild,"store=impl.createBoard600({filename:dbPath});","store=impl.createBoard600({filename:dbPath,allowScheduledDeletion:committedWriter});");
let s=j.files['live-stats.cjs'];s=edit(s,manager,newManager);s=edit(s,JSON.stringify(child),JSON.stringify(newChild));j.files['live-stats.cjs']=s;
const out=Buffer.from(JSON.stringify(j)+'\n');assert.equal(Object.keys(j.files).length,12);assert.ok(out.length<=2*1024*1024);for(const [k,v] of Object.entries(j.files))assert.ok(Buffer.byteLength(v)<=512*1024,k);
fs.writeFileSync(output,out,{flag:'wx'});console.log('OFFLINE scheduled gate core',sha(out),'files',Object.keys(j.files).length,'bytes',out.length,'live-stats',Buffer.byteLength(s));
