import assert from 'node:assert/strict';
import fs from 'node:fs';
import editorialEnabledFixture803 from './editorial-enabled-fixture-803.cjs';
import {makeAuthorizedReport530} from '../rankings/authorized-local-material-530.mjs';
import {publicEvidence520} from '../rankings/editorial-evidence-520.mjs';
import {reportStore} from '../rankings/live-reporter.mjs';
const now=Date.now(),start=now-600000,from=now-25000,to=now-1000;
export const edition600={headline:'刻んだ野菜が並ぶまな板',flash:'まな板の上に細かく刻んだ野菜が並んだ',paper:'刻んだ野菜がまな板に並び、切る順番について説明があった',article:'まな板の上に刻んだ野菜が並んでいる。発話では野菜を切る順番を説明している',focus:'video',reaction:'cheer',checked:true};
export const draft={schema:1,kind:'authorized-local-530',p:'nico',id:'lv123456',start,from,to,materialKind:'video-audio',claims:{video:'まな板の上に刻んだ野菜が並ぶ',audio:'野菜を切る順番を説明している'},analysis:{model:'gemma3:4b',whisper:'local-faster-whisper',frames:4,audioSeconds:24,speechSegments:2,doubleChecked:true},commentSummary:{source:'authorized-local-comments-v1',n:10,from,to,counts:{cheer:5,question:3,thanks:1}},edition600};
const src=editorialEnabledFixture803(fs.readFileSync('rankings/v23.html','utf8')).split('<script id="ranking-next-core">')[1].split('</script>')[0],render=new Function(src+';return (reports,f,p,t)=>{liveDesk={reports};return journalismItems(null,f,p,t)};')();
for(const patch of [{checked:false},{focus:'image'},{reaction:'thanks'},{reaction:'toString'},{paper:edition600.article},{article:'電話で野菜の注文をする'},{flash:'資料の入手先を探している'},{headline:'まな板<野菜>が並ぶ台所'},{raw:'text'}])
 assert.equal(makeAuthorizedReport530({...draft,edition600:{...edition600,...patch}},now),null);
for(const patch of [{commentSummary:{...draft.commentSummary,from:from-1}},{commentSummary:null},{rawAudio:'x'},{analysis:{...draft.analysis,frames:3}},{claims:{audio:draft.claims.audio}}])
 assert.equal(makeAuthorizedReport530({...draft,...patch},now),null);
assert.ok(makeAuthorizedReport530({...draft,commentSummary:null,edition600:{...edition600,reaction:'none'}},now));
for(const [p,id] of [['nico','lv123456'],['kick','cook']]){
 const store=new Map();store.put=(k,v)=>store.set(k,structuredClone(v));
 const request={draft:{...draft,p,id},confirmed:true,rightsConfirmed:true};
 assert.equal((await reportStore(store,'authorized-local-import',{...request,confirmed:false},now)).error,'input');
 assert.equal((await reportStore(store,'authorized-local-import',request,now)).published,true);
 const rows=await reportStore(store,'read',{},now),r=rows[0];
 assert.ok(publicEvidence520(r,now));assert.match(r.edition600.reactionText,/応援表現 5件/);
 const entry={id,startedAt:start,name:'検証',title:'テスト',visitors:10,viewers:25};
 const f={status:'ok',home:true,fetchedAt:new Date(now).toISOString(),entries:[entry]};
 const shown=render(rows,f,p,now);
 for(const a of Object.values(shown))assert.equal(a.length,1);
 assert.equal(shown.news[0].body,edition600.flash+'。');
 assert.equal(shown.papers[0].body,edition600.paper+'。');
 assert.equal(shown.articles[0].edition600.article,edition600.article);
 assert.match(shown.articles[0].body,/応援表現 5件/);
 for(const row of [{...r,rightsVerified:false},{...r,approved:false},{...r,edition600:{...r.edition600,checked:false}}])
  assert.equal(render([row],f,p,now).articles.length,0);
 for(const patch of [{startedAt:start+1},{live:false},{held:true},...(p==='nico'?[{providerKind:'official'},{channelId:1}]:[])])
  assert.equal(render(rows,{...f,entries:[{...entry,...patch}]},p,now).articles.length,0);
 assert.equal(render(rows,{...f,fetchedAt:new Date(now+1800000).toISOString()},p,now+1800000).articles.length,0);
}
const bundle=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.246.json','utf8'));
const source=bundle.files['live-stats.cjs'],a=source.indexOf('const homeArchiveModules308=')+'const homeArchiveModules308='.length,b=source.indexOf(';\n',a);
const module600=JSON.parse(source.slice(a,b))['authorized-local-material-530.mjs'];
assert.equal(module600,fs.readFileSync('rankings/authorized-local-material-530.mjs','utf8').replaceAll('\r\n','\n').replaceAll('export function ','function ')+'\nObject.assign(module.exports,{localClaim530,makeAuthorizedReport530});');
console.log('Newsroom: separate editions, identity, editorial gates and home module parity PASS');
