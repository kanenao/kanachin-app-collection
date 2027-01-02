import fs from 'node:fs';import assert from 'node:assert/strict';
const s=fs.readFileSync('rankings/home-archive.cjs','utf8'),a=s.indexOf('function makeRaidDepartureQueue940('),b=s.indexOf('function createHomeArchive308(',a);assert.ok(a>=0&&b>a);
const create=new Function(s.slice(a,b)+';return makeRaidDepartureQueue940')();
let now=Date.now(),start=now-3600000;const q=create(()=>now),check=(id,at=now)=>({id,lastAt:at-20000,key:'kick-raid-archive-288:'+at+':receiver'+id+':'+start});
q.offer(['a','b','c','d','e'].map(x=>check(x)));assert.equal(q.size(),5);assert.equal(q.take().length,3);assert.equal(q.size(),2);now+=15000;q.offer([check('f')]);assert.equal(q.take().length,3);q.offer([check('g')]);now+=81000;assert.equal(q.take().length,0,'past evidence deadline must not be promoted');
q.offer(Array.from({length:20},(_,i)=>check('id'+i)));assert.equal(q.size(),12);assert.equal(q.take().length,3);assert.match(s,/raidDepartureQueue940\.offer\(batch\)/);console.log('Departure queue: bounded, preserved during cooldown, expired before verification PASS');
