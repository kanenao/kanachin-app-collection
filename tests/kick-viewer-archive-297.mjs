import assert from 'node:assert/strict';
import {migrateViewerArchive297,saveViewerArchive297,readViewerArchive297,validViewerQuery297} from '../rankings/kick-viewer-archive.mjs';
const mem=new Map(),storage={get:async k=>Array.isArray(k)?new Map(k.filter(x=>mem.has(x)).map(x=>[x,mem.get(x)])):mem.get(k),put:async o=>{for(const [k,v] of Object.entries(o))mem.set(k,structuredClone(v));},list:async opts=>new Map([...mem.entries()].filter(([k])=>k.startsWith(opts.prefix)&&(!opts.start||k>=opts.start)&&(!opts.end||k<opts.end)).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,opts.limit))};
const now=Date.now(),start=now-600000,track=(id,broadcaster,value,at=now-1000)=>({id,broadcaster,start,name:id,points:[[at-60000,value-1],[at,value]],engagement:[]});
const state={schema:1,lastWrite:now,events:[],tracks:[track('alpha',11,101),track('beta',12,101),track('gamma',13,51),track('stale',14,101,now-100000)]};
await migrateViewerArchive297(storage,state,now);const migration=(await readViewerArchive297(storage,{},now)).rows;assert.ok(migration.length);assert.ok(migration.every(d=>d.kind==='raw'&&d.rows.every(r=>r.real===null&&r.rawRank===null)));
assert.equal(await saveViewerArchive297(storage,state,now),3);assert.equal(await saveViewerArchive297(storage,state,now),0);
let d=await readViewerArchive297(storage,{},now);assert.equal(d.rows[0].kind,'rank');assert.deepEqual(d.rows[0].rows.map(r=>[r.rawRank,r.realRank,r.powerRank]),[[1,undefined,undefined],[1,undefined,undefined],[3,undefined,undefined]]);
assert.ok(d.rows[0].rows.every(r=>r.at===now-1000&&r.real===null&&r.power===null&&r.model==='persistence-531'));
const next=now+180000,changed={...state,tracks:[track('alpha',11,200,next-1000),track('beta',12,101,next-1000),track('gamma',13,61,next-1000)]};await saveViewerArchive297(storage,changed,next);
const query={creator:'u11',start,through:next+1};let own=await readViewerArchive297(storage,query,next+100*86400000);assert.ok(own.rows.some(x=>x.kind==='raw'&&x.raw===100));assert.ok(own.rows.some(x=>x.kind==='rank'&&x.raw===200));assert.ok(own.rows.every(r=>r.id==='alpha'&&r.start===start));assert.equal(own.retention,'no-expiry');
for(let i=1;i<70;i++){const t=next+i*180000;await saveViewerArchive297(storage,{...state,tracks:[track('alpha',11,500+i,t-1000)]},t);}
own=await readViewerArchive297(storage,{creator:'u11',start,through:next+70*180000},next+100*86400000);assert.equal(own.rows.length,60);assert.ok(own.nextCursor);const old=await readViewerArchive297(storage,{creator:'u11',start,through:next+70*180000,before:own.nextCursor},next+100*86400000);assert.ok(old.rows.some(r=>r.raw===101&&r.kind==='rank'));assert.ok(old.rows.every(r=>!own.rows.some(x=>x.key===r.key)));
assert.equal((await readViewerArchive297(storage,{creator:'u99',start,through:next+1},next)).rows.length,0);
assert.equal((await readViewerArchive297(storage,{creator:'u11',start:start+1,through:next+1},next)).rows.length,0);
assert.ok(!validViewerQuery297({creator:'u11',start,through:next,before:'bad'}));
console.log('Viewer archive: immutable cohort, ties, zero/missing distinction, raw-only migration, historical pagination, exact session/user, no-expiry passed');
