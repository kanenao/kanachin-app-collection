'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),baseSha='4c3a85627d47a7c0b73642b43b77b3279d8f7f3c0ed081bcaf96df2e4fdb32f9';
function buildBoard141684(raw,old,source){
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),baseSha,'exact 1.4.0 input');
 old=old.replace(/\r\n/g,'\n');source=source.replace(/\r\n/g,'\n');
 const b=JSON.parse(raw);assert.equal(b.version,'1.4.0');assert.equal(b.schema,1);assert.equal(Object.keys(b.files).length,12);
 assert.equal(b.files['live-stats.cjs'].split(old).length,2,'old board embedded source exact');
 assert.ok(!b.files['live-stats.cjs'].includes('board_next_reserved684'),'already migrated source');
 b.files['live-stats.cjs']=b.files['live-stats.cjs'].replace(old,()=>source);
 b.version='1.4.1';for(const k of Object.keys(b.files)){b.files[k]=b.files[k].replaceAll('1.4.0','1.4.1');assert.ok(Buffer.byteLength(b.files[k])<=512*1024,k);}
 const output=JSON.stringify(b);assert.ok(Buffer.byteLength(output)<=2*1024*1024);return output;
}
if(require.main===module){
 const base=process.argv[2]||path.join(root,'live-ranking-updates/v1.4.0.json'),out=process.argv[3]||path.join(root,'live-ranking-updates/v1.4.1.json');
 const result=buildBoard141684(fs.readFileSync(base),fs.readFileSync(path.join(root,'rankings/board-home-653.cjs'),'utf8'),fs.readFileSync(path.join(root,'rankings/board-home-684.cjs'),'utf8'));
 fs.writeFileSync(out,result);console.log('1.4.1',crypto.createHash('sha256').update(result).digest('hex'));
}
module.exports={buildBoard141684,baseSha};
