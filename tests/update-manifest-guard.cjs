'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'..','live-ranking-updates');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
assert.equal(manifest.schema,1);
assert.equal(manifest.channel,'stable');
assert.match(manifest.version,/^0\.5\.\d+$/);
assert.equal(manifest.bundle,'v'+manifest.version+'.json');
const raw=fs.readFileSync(path.join(dir,manifest.bundle));
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),manifest.sha256,'stable bundle SHA-256 mismatch');
const stable=JSON.parse(raw.toString('utf8'));
assert.equal(stable.version,manifest.version);
assert.equal(Object.keys(stable.files||{}).length,12);
function checkFiles(bundle,label){
 assert.equal(bundle.schema,1,label+' schema');
 assert.deepEqual(Object.keys(bundle.files||{}).sort(),Object.keys(stable.files).sort(),label+' file set');
 let total=0;
 for(const [name,content] of Object.entries(bundle.files)){
 assert.equal(typeof content,'string',name);
 const bytes=Buffer.byteLength(content,'utf8');
 assert.ok(bytes>0&&bytes<=512*1024,label+' / '+name+' must be 1..524288 bytes; actual '+bytes+' bytes, excess '+Math.max(0,bytes-512*1024));
 total+=bytes;
}
assert.ok(total<=2*1024*1024,label+' exceeds 2 MiB total limit');
 console.log(label+' bundle size: '+total+' bytes');
}
checkFiles(stable,'Stable '+manifest.version);
for(const name of process.argv.slice(2)){
 assert.match(name,/^v0\.5\.\d+-candidate\.json$/,'candidate filename required');
 const candidate=JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
 assert.equal(candidate.version,name.slice(1,-15),'candidate version mismatch');
 checkFiles(candidate,name);
}
console.log('Stable manifest, SHA-256, 12-file bundle and per-file/total updater limits passed: '+manifest.version);
