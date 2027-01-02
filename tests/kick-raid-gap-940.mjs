import fs from 'node:fs';
import assert from 'node:assert/strict';
const src=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),validId=(_,id)=>/^[a-z0-9_-]{1,40}$/.test(id||'');
const cs={rows:new Map(),checkedAt:0},as={rows:new Map(),checkedAt:0};
const mergeCmd=new Function('kickCommands319','validId',src.slice(src.indexOf('function mergeKickCommands319('),src.indexOf('async function updateKickCommands367('))+';return mergeKickCommands319;')(cs,validId);
const mergeArch=new Function('kickRaidArchive288','validId',src.slice(src.indexOf('function raidArchiveKey288('),src.indexOf('function raidArchiveRows288('))+';return mergeRaidArchive288;')(as,validId);
const cmd=(id,at)=>({id:id.repeat(64),from:'alpha',to:'beta',at,confirmed:false,targetVerified:true,kind:'raid'});
const obs=(id,at)=>({id,start:now-7200000,at,before:100,after:120,delta:20,confirmed:false,kind:'viewer-surge'});
const cc=(r)=>'kick-command-319:'+r.at+':'+r.id, ac=r=>'kick-raid-archive-288:'+r.at+':'+r.id+':'+r.start;
for(const [st,merge,mk,cur] of [[cs,(doc,older)=>mergeCmd(doc,older),cmd,cc],[as,(doc,older)=>mergeArch(doc,older,now),obs,ac]]){
 const a=mk('a',now-90000),b=mk('b',now-100000),c=mk('c',now-30000),d=mk('d',now-60000),e=mk('e',now-5000),doc=(rows,nextCursor,checkedAt)=>({status:'ok',retention:'no-expiry',rows,nextCursor,checkedAt});
 merge(doc([a],cur(a),now-80000),false);merge(doc([b],null,now-80000),true);assert.equal(st.cursor,null);assert.equal(st.older,true);
 merge(doc([c],cur(c),now-10000),false);assert.equal(st.cursor,cur(c));assert.equal(st.older,false);
 merge(doc([d],cur(d),now-10000),true);assert.equal(st.cursor,cur(d));assert.equal(st.older,true);
 merge(doc([e,c],cur(c),now),false);assert.equal(st.cursor,cur(d));assert.equal(st.rows.size,5);
 merge(doc([a],cur(a),now-1000),false);assert.equal(st.cursor,cur(d));assert.equal(st.checkedAt,now);
}
console.log('disjoint head recovery, overlap and stale page preservation PASS');
