import assert from 'node:assert/strict';
import fs from 'node:fs';
import {exactSisikuQuery838,sisikuSearchResult838,sisikuRecordsResult838} from '../rankings/kick-sisiku-profile-838.mjs';
import {kickDirectoryNames720} from '../rankings/kick-display-names-720.mjs';
const id='u58266681';
for(const q of ['sisiku','SISIKU','@sisiku','449','４４９','58266681',id,'https://kick.com/sisiku','https://kick.com/sisiku/'])assert.equal(exactSisikuQuery838(q),id);
for(const q of ['4490','other449','https://example.com/sisiku','ssi siku','sisiku/other',''])assert.equal(exactSisikuQuery838(q),null);
const empty={status:'ok',platform:'kick',rows:[],indexComplete:true,nextCursor:null,storage:'home'};
const hit=kickDirectoryNames720(sisikuSearchResult838(empty),'kick').rows[0];
assert.equal(hit.id,id);assert.equal(hit.slug,'sisiku');assert.equal(hit.name,'449');assert.equal(hit.profileOnly838,true);assert.equal(hit.lastSeen,null);assert.equal(hit.lastStream,null);assert.equal(hit.lastEvent,null);assert.equal(hit.streamTitle,'');assert.equal(hit.live,undefined);assert.match(hit.avatar,/^https:\/\/files\.kick\.com\/images\/user\/58266681\/profile_image\//);
const saved={platform:'kick',id,slug:'sisiku',name:'sisiku',lastSeen:123,lastStream:123,lastEvent:null,streamTitle:'saved program',points:9};
const actual=sisikuSearchResult838({...empty,rows:[saved]}).rows[0];assert.equal(actual.lastSeen,123);assert.equal(actual.streamTitle,'saved program');assert.equal(actual.points,9);assert.equal(actual.profileOnly838,undefined);
const conflict={...saved,id:'u123449'},wrongSlug={...saved,slug:'other'},wrongAccount={...saved,kickOfficialId:'123449'},wrongAvatar={...saved,avatar:'https://files.kick.com/images/user/123449/profile_image/test.webp'};
for(const foreign of [conflict,wrongSlug,wrongAccount,wrongAvatar]){
 const only=sisikuSearchResult838({...empty,rows:[foreign],nextCursor:'unrelated',indexComplete:false});
 assert.equal(only.rows.length,1);assert.equal(only.rows[0].id,id);assert.equal(only.rows[0].slug,'sisiku');assert.equal(only.rows[0].profileOnly838,true);assert.equal(only.nextCursor,null);assert.equal(only.indexComplete,false);
}
const mixed=sisikuSearchResult838({...empty,rows:[conflict,saved,wrongSlug,wrongAccount,wrongAvatar],nextCursor:'unrelated'});
assert.equal(mixed.rows.length,1);assert.equal(mixed.rows[0].id,id);assert.equal(mixed.rows[0].points,9);assert.equal(mixed.rows[0].lastStream,123);assert.equal(mixed.rows[0].profileOnly838,undefined);assert.equal(mixed.nextCursor,null);
const archive={status:'ok',profile:null,rows:[],storage:'home'};const reference=sisikuRecordsResult838(archive,id);assert.deepEqual(reference.rows,[]);assert.equal(reference.profile.profileOnly838,true);assert.equal(reference.profile.official,'https://kick.com/sisiku');
assert.deepEqual(sisikuRecordsResult838(archive,'ssisiku'),archive);assert.deepEqual(sisikuRecordsResult838({...archive,rows:[saved]},id).rows,[saved]);
const worker=fs.readFileSync('worker.js','utf8'),html=fs.readFileSync('rankings/creator-search.html','utf8'),creator=fs.readFileSync('rankings/creator.html','utf8');
assert.match(worker,/target\.searchParams\.set\('q',exactProfile\)/);
assert.match(worker,/fetchDirectory\(target\?new Request\(target,request\):request\)/);
assert.match(worker,/if\(!exactProfile&&url\.pathname==='\/api\/creator-search'/);
assert.match(html,/ランキング保存配信記録：未取得/);assert.match(html,/some\(r=>r.profileOnly838!==true\)/);
assert.match(creator,/公式公開プロフィール（ランキング保存配信記録未取得）/);
for(const h of [html,creator])new Function(h.match(/<script>([\s\S]*?)<\/script>/)[1]);
console.log('PASS sisiku/449 exact numeric lookup, real records preserved, official profile-only no false archive/live, no extra lookup');
