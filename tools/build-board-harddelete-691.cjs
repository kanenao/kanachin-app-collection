'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),baseSha='c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b';
function buildBoard143691(raw,old,source){
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),baseSha,'exact 1.4.2 input');
 old=old.replace(/\r\n/g,'\n');source=source.replace(/\r\n/g,'\n');
 const b=JSON.parse(raw);assert.equal(b.version,'1.4.2');assert.equal(b.schema,1);assert.equal(Object.keys(b.files).length,12);
 assert.equal(b.files['live-stats.cjs'].split(old).length,2,'old board embedded source exact');
 assert.ok(!b.files['live-stats.cjs'].includes('permanent_deleted INTEGER'),'already migrated source');
 b.files['live-stats.cjs']=b.files['live-stats.cjs'].replace(old,()=>source);
 b.version='1.4.3';for(const k of Object.keys(b.files)){b.files[k]=b.files[k].replaceAll('1.4.2','1.4.3');assert.ok(Buffer.byteLength(b.files[k])<=512*1024,k);}
 const output=JSON.stringify(b);assert.ok(Buffer.byteLength(output)<=2*1024*1024);return output;
}
if(require.main===module){
 const base=process.argv[2]||path.join(root,'live-ranking-updates/v1.4.2.json'),out=process.argv[3]||path.join(root,'live-ranking-updates/v1.4.3.json');
 const result=buildBoard143691(fs.readFileSync(base),fs.readFileSync(path.join(root,'rankings/board-home-689.cjs'),'utf8'),fs.readFileSync(path.join(root,'rankings/board-home-691.cjs'),'utf8'));
 fs.writeFileSync(out,result);console.log('1.4.3',crypto.createHash('sha256').update(result).digest('hex'));
}
module.exports={buildBoard143691,baseSha};
