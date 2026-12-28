'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),baseSha='5ac67b5145fa8a140c68416682da7cb758af22069dc236c50e12684dbd9a81ce';
function buildBoard140653(raw,old,source){
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),baseSha,'exact 1.3.1 input');
 old=old.replace(/\r\n/g,'\n');source=source.replace(/\r\n/g,'\n');
 const b=JSON.parse(raw);assert.equal(b.version,'1.3.1');assert.equal(b.schema,1);assert.equal(Object.keys(b.files).length,12);
 assert.equal(b.files['live-stats.cjs'].split(old).length,2,'old board embedded source exact');
 assert.ok(!b.files['live-stats.cjs'].includes('board_next_active653'),'already migrated source');
 b.files['live-stats.cjs']=b.files['live-stats.cjs'].replace(old,()=>source);
 b.version='1.4.0';for(const k of Object.keys(b.files)){b.files[k]=b.files[k].replaceAll('1.3.1','1.4.0');assert.ok(Buffer.byteLength(b.files[k])<=512*1024,k);}
 const output=JSON.stringify(b);assert.ok(Buffer.byteLength(output)<=2*1024*1024);return output;
}
if(require.main===module){
 const base=process.argv[2]||path.join(root,'live-ranking-updates/v1.3.1.json'),out=process.argv[3]||path.join(root,'live-ranking-updates/v1.4.0.json');
 const result=buildBoard140653(fs.readFileSync(base),fs.readFileSync(path.join(root,'rankings/board-home-600.cjs'),'utf8'),fs.readFileSync(path.join(root,'rankings/board-home-653.cjs'),'utf8'));
 fs.writeFileSync(out,result);console.log('1.4.0',crypto.createHash('sha256').update(result).digest('hex'));
}
module.exports={buildBoard140653,baseSha};
