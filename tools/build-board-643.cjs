'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {embedBoard600}=require('./embed-board-home-600.cjs');
const root=path.join(__dirname,'..'),baseSha='744c3c90721cadc21c518da8f0bb431f99af8fd991389241659e8f5a125de515';
function buildBoard643(raw,source){
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),baseSha,'exact v1.1.0 base expected');
 const bundle=JSON.parse(raw);assert.equal(bundle.schema,1);assert.equal(bundle.version,'1.1.0');assert.equal(Object.keys(bundle.files).length,12);
 const next=embedBoard600(bundle,source.replace(/\r\n/g,'\n'));next.version='1.2.0';
 for(const name of Object.keys(next.files))next.files[name]=next.files[name].replaceAll('1.1.0','1.2.0');
 const content=JSON.stringify(next);
 assert.ok(Buffer.byteLength(content)<=2*1024*1024);for(const name of Object.keys(next.files))assert.ok(Buffer.byteLength(next.files[name])<=512*1024,name);
 return content;
}
if(require.main===module){
 const src=process.argv[2]||path.join(root,'live-ranking-updates/v1.1.0.json'),out=process.argv[3]||path.join(root,'live-ranking-updates/v1.2.0.json');
 const result=buildBoard643(fs.readFileSync(src),fs.readFileSync(path.join(root,'rankings/board-home-600.cjs'),'utf8'));
 fs.writeFileSync(out,result);console.log('v1.2.0',crypto.createHash('sha256').update(result).digest('hex'));
}
module.exports={buildBoard643,baseSha};
