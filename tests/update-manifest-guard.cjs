'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'..','live-ranking-updates');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
assert.equal(manifest.schema,1);
assert.equal(manifest.channel,'stable');
assert.match(manifest.version,/^0\\.5\\.\\d+$/);
assert.equal(manifest.bundle,'v'+manifest.version+'.json');
const raw=fs.readFileSync(path.join(dir,manifest.bundle));
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),manifest.sha256,'stable bundle SHA-256 mismatch');
const bundle=JSON.parse(raw.toString('utf8'));
assert.equal(bundle.version,manifest.version);
assert.equal(Object.keys(bundle.files||{}).length,12);
let total=0;
for(const [name,content] of Object.entries(bundle.files)){
 assert.equal(typeof content,'string',name);
 const bytes=Buffer.byteLength(content,'utf8');
 assert.ok(bytes<=512*1024,name+' exceeds 512 KiB updater file limit: '+bytes);
 total+=bytes;
}
assert.ok(total<=2*1024*1024,'stable update exceeds 2 MiB total limit');
console.log('Stable manifest, SHA-256, 12-file bundle and per-file/total updater limits passed: '+manifest.version);
