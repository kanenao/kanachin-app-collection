import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';import zlib from 'node:zlib';import {buildSharedWorker902} from '../tools/home-web-905.mjs';
const base='live-ranking-updates/',r=p=>fs.readFileSync(p),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const m=JSON.parse(r(base+'home-summon-911.json')),b=r(base+'v1.4.6.json'),addon=r(base+m.filename),old=JSON.parse(r(base+'v1.4.5.json')),c=JSON.parse(b);
assert.equal(m.version,'1.4.6');assert.equal(sha(b),m.bundleSHA256);assert.equal(sha(addon),m.sha256);assert.ok(b.length<2*1024*1024&&addon.length<2*1024*1024);
assert.equal(JSON.parse(r(base+'manifest.json')).version,'1.4.5');
for(const f of Object.keys(old.files))if(!['server.cjs','dashboard.html','image-relay.cjs','live-stats.cjs'].includes(f))assert.equal(c.files[f],old.files[f]);
const decoded=JSON.parse(zlib.brotliDecompressSync(addon));assert.equal(decoded.worker,await buildSharedWorker902());assert.equal(decoded.adapter,r('tools/home-web-905.mjs').toString());assert.ok(c.files['image-relay.cjs'].includes(m.sha256));console.log('summon candidate source parity, immutable stable and hash pass');
