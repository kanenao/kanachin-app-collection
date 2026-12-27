'use strict';
// Import only completed local media files explicitly placed by the owner into the authorized inbox.
// No network, stream discovery, download, recording, transcoding or public media-serving routes.
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const match498=name=>/^(lv\d{5,15})(?:[_-][^\\/]{1,150})?\.(mp4|mkv|webm|ts|mov)$/i.exec(name);
function createAuthorizedRecordingArchive498(dir,{clock=Date.now,stableMs=120000,minReserve=2*1024*1024*1024}={}){
 const inbox=path.join(dir,'nico-authorized-recording-inbox'),archive=path.join(dir,'nico-local-recording-archive'),file=path.join(dir,'nico-local-recording-index-v1.sqlite');let db=null,busy=false;
 function open(){if(db)return db;fs.mkdirSync(dir,{recursive:true});db=new DatabaseSync(file);db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=1000; CREATE TABLE IF NOT EXISTS recordings(key TEXT PRIMARY KEY,program TEXT NOT NULL,filename TEXT NOT NULL,bytes INTEGER NOT NULL,importedAt INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS recordings_program498 ON recordings(program)");return db;}
 async function run(){if(busy)return 60000;busy=true;try{
  await fsp.mkdir(inbox,{recursive:true});await fsp.mkdir(archive,{recursive:true});if(!(await fsp.lstat(inbox)).isDirectory()||!(await fsp.lstat(archive)).isDirectory())return 60000;
  // Do not follow a symlink/junction to another directory. The owner must use this designated inbox.
  if(path.resolve(await fsp.realpath(inbox))!==path.resolve(inbox)||path.resolve(await fsp.realpath(archive))!==path.resolve(archive))return 60000;
  const d=open(),exists=d.prepare('SELECT key FROM recordings WHERE key=?'),insert=d.prepare('INSERT OR IGNORE INTO recordings(key,program,filename,bytes,importedAt) VALUES(?,?,?,?,?)');
  const names=(await fsp.readdir(inbox,{withFileTypes:true})).filter(x=>x.isFile()&&match498(x.name)).sort((a,b)=>a.name.localeCompare(b.name));
  for(const entry of names){const m=match498(entry.name),source=path.join(inbox,entry.name),before=await fsp.lstat(source);if(!before.isFile()||before.isSymbolicLink()||before.size<=0||!Number.isSafeInteger(before.size)||clock()-before.mtimeMs<stableMs)continue;
   const key=crypto.createHash('sha256').update(entry.name+'|'+before.size+'|'+before.mtimeMs).digest('hex');if(exists.get(key))continue;
   const name=m[1].toLowerCase()+'_'+key.slice(0,24)+'.'+m[2].toLowerCase(),dest=path.join(archive,name);
   let old=null;try{old=await fsp.lstat(dest);}catch(e){if(e.code!=='ENOENT')throw e;}
   if(old){if(old.isFile()&&!old.isSymbolicLink()&&old.size===before.size)insert.run(key,m[1].toLowerCase(),name,before.size,clock());continue;}
   if(typeof fsp.statfs==='function'){const disk=await fsp.statfs(archive);if(Number(disk.bavail)*Number(disk.bsize)<before.size+minReserve)return 120000;}
   const tmp=dest+'.partial-'+crypto.randomBytes(6).toString('hex');try{await fsp.copyFile(source,tmp,fs.constants.COPYFILE_EXCL);const after=await fsp.lstat(source),saved=await fsp.lstat(tmp);if(!after.isFile()||after.isSymbolicLink()||after.size!==before.size||after.mtimeMs!==before.mtimeMs||saved.size!==before.size)continue;
    // Do not overwrite or remove originals. Destination is a unique archive-owned path.
    await fsp.rename(tmp,dest);insert.run(key,m[1].toLowerCase(),name,saved.size,clock());return 10000;
   }finally{try{await fsp.unlink(tmp);}catch{}}
  }
 }catch{}finally{busy=false;}return 60000;}
 function summaries(rows){if(!fs.existsSync(file))return rows;try{const d=open(),q=d.prepare('SELECT COUNT(*) AS n,COALESCE(SUM(bytes),0) AS bytes FROM recordings WHERE program=?');return rows.map(r=>{const x=q.get(r.id);return x.n>0?{...r,localRecordingCount:x.n,localRecordingBytes:x.bytes}:r;});}catch{return rows;}}
 return {run,summaries,inbox,archive,close(){db?.close();db=null;}};
}
module.exports={createAuthorizedRecordingArchive498,match498};
