'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const base=path.resolve(__dirname,'..');
const file=path.join(base,'live-ranking-updates','v1.4.2.json');
const raw=fs.readFileSync(file);
const expected='c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b';
if(crypto.createHash('sha256').update(raw).digest('hex')!==expected)throw Error('stable base bytes mismatch');
const bundle=JSON.parse(raw),ver='1.4.4';
if(bundle.version!=='1.4.2')throw Error('unexpected stable version');
bundle.version=ver;
for(const k of ['server.cjs','dashboard.html']){
 if(!bundle.files[k].includes('1.4.2'))throw Error('version anchor missing');
 bundle.files[k]=bundle.files[k].replaceAll('1.4.2',ver);
}
const code=fs.readFileSync(path.join(base,'rankings','home-web-bridge-902.cjs'),'utf8');
// The known updater permits only its 12 files. Embed the isolated bridge in the
// existing image-relay module with ample byte headroom; don't replace the collector.
bundle.files['image-relay.cjs']+='\n;(()=>{const module902={exports:{}};\n'+code.replace('module.exports={createHomeWebBridge902,patchHomeWeb902};','module902.exports={createHomeWebBridge902,patchHomeWeb902};')+'\nconst p=module.exports.kickArchiveAndStillsSource;module.exports.kickArchiveAndStillsSource=s=>module902.exports.patchHomeWeb902(p(s));module.exports.bridgeHomeWeb902=module902.exports.createHomeWebBridge902();})();\n';
let total=0;for(const [name,text] of Object.entries(bundle.files)){const size=Buffer.byteLength(text);if(size>512*1024)throw Error(name+' exceeds uploader per-file limit');total+=size;}if(total>2*1024*1024)throw Error('bundle size');
const output=JSON.stringify(bundle,null,2)+'\n',out=process.argv[2];if(Buffer.byteLength(output)>2*1024*1024)throw Error('download limit');
if(out)fs.writeFileSync(out,output);
console.log('candidate',ver,'files',Object.keys(bundle.files).length,'decoded bytes',total,'sha256',crypto.createHash('sha256').update(output).digest('hex'));
