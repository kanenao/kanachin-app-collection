'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createPersistentViewerStore:make}=require('../tools/kick-viewer-persistence.cjs');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'kick-viewers-')),dir=path.join(root,'data'),file=path.join(dir,'kick-viewer-observations-v1.json');
const t=1800000000000,row={id:'fixture',kickBroadcasterId:'123',kickStreamId:'456',startedAt:t,viewers:100},snap=(at,viewers)=>({at,source:'Kick公式API',stale:false,rows:[{...row,viewers}]});
try{
 const s=make(dir);a.equal(s.load(t).status,'missing');a.equal(s.flush(t).status,'clean');
 a.equal(s.ingest(snap(t+60000,100),t+60000),1);a.equal(s.load(t+60000).status,'pending-write');
 a.equal(s.flush(t+60000).status,'saved');
 a.equal(s.ingest(snap(t+90000,200),t+90000),1);a.equal(s.flush(t+90000).status,'deferred');
 a.equal(s.flush(t+90000,{force:true}).status,'saved');
 const restored=make(dir);a.equal(restored.load(t+90000).status,'loaded');a.equal(restored.summary(row,t+90000).average,150);
 fs.writeFileSync(file,'{corrupt');a.equal(restored.load(t+90000).status,'invalid');a.equal(restored.summary(row,t+90000).average,150);
 const blocked=path.join(root,'blocked');fs.writeFileSync(blocked,'file');const retry=make(blocked);
 retry.ingest(snap(t+60000,100),t+60000);a.equal(retry.flush(t+60000).status,'write-failed');fs.unlinkSync(blocked);
 a.equal(retry.flush(t+61000).status,'saved');a.equal(retry.flush(t+62000).status,'clean');
 a.deepEqual(fs.readdirSync(blocked),['kick-viewer-observations-v1.json']);
 console.log('Kick viewer persistence: round trip, throttle, corrupt data, failed write retry, temp cleanup passed');
}finally{fs.rmSync(root,{recursive:true,force:true});}
