'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const src=process.argv[2]||path.join(__dirname,'../live-ranking-updates/v0.5.246.json'),out=process.argv[3]||path.join(__dirname,'../live-ranking-updates/v0.5.247.json');
const raw=fs.readFileSync(src),bundle=JSON.parse(raw);assert.equal(bundle.schema,1);assert.equal(bundle.version,'0.5.246');assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),'c6d0cf0ae6ba89dc58a00b8d06fc893fd8c04b3fadbde7314ab4d0bdc26ecd10');
const old=fs.readFileSync(path.join(__dirname,'listener-gifts-379.cjs'),'utf8').replace(/\r\n/g,'\n'),next=fs.readFileSync(path.join(__dirname,'listener-gifts-615.cjs'),'utf8').replace(/\r\n/g,'\n'),prefix="new Function('require','module','exports',",suffix=")(require,listenerGiftModule375,listenerGiftModule375.exports);",before=prefix+JSON.stringify(old)+suffix,after=prefix+JSON.stringify(next)+suffix;
assert.equal(bundle.files['live-stats.cjs'].split(before).length,2);bundle.files['live-stats.cjs']=bundle.files['live-stats.cjs'].replace(before,after);
bundle.version='0.5.247';for(const name of Object.keys(bundle.files))bundle.files[name]=bundle.files[name].replaceAll('0.5.246','0.5.247');
const content=JSON.stringify(bundle);fs.writeFileSync(out,content);console.log('v'+bundle.version,crypto.createHash('sha256').update(content).digest('hex'));
