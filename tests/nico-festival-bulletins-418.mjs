import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseFestivalBulletins418,officialFestivalLines418,mergeFestivalBulletins418,FESTIVAL_NEWS418} from '../rankings/nico-festival-bulletins-418.mjs';
import {FESTIVAL_WATCH416,FESTIVAL_START416,festivalSetlist416} from '../rankings/nico-festival-results-416.mjs';
const source=FESTIVAL_WATCH416,setlist=fs.readFileSync('rankings/kouhaku-2026-setlist.html','utf8'),now=FESTIVAL_START416+60000;
const lines=['第1回戦 結果：紅組勝利（1pt）','第2回戦 白組が勝利した場合は…','第3回戦 結果：白組勝利','新人賞：受賞者：あかねこ。','急上昇賞：受賞者：不明の架空名','現在の歌唱者：急須'];
const d=parseFestivalBulletins418(lines,source,setlist,now);
assert.deepEqual(d.rounds.map(r=>[r.round,r.winner,r.points]),[[1,'red',1],[3,'white',undefined]]);assert.equal(d.awards.length,1);assert.equal(d.current.performer,'急須');assert.equal(d.current.song,undefined);assert.equal(d.current.round,2);
assert.equal(parseFestivalBulletins418(lines,'https://example.com/rumor',setlist,now).rounds.length,0);
assert.equal(parseFestivalBulletins418(lines,source,setlist,FESTIVAL_START416-1000).rounds.length,0);
assert.equal(parseFestivalBulletins418(['第1回戦 結果：紅組勝利','第1回戦 結果：白組勝利'],source,setlist,now).rounds.length,0);
const merged=mergeFestivalBulletins418(null,[d],now),later=mergeFestivalBulletins418(merged,[parseFestivalBulletins418(lines,source,setlist,now+600000)],now+600000);assert.equal(later.current.confirmedAt,now,'unchanged current text must not be marked freshly observed forever');assert.equal(later.rounds.length,2);assert.equal(later.awards.length,1);
const watch='<script id="embedded-data" data-props="'+JSON.stringify({program:{nicoliveProgramId:'lv351700250',description:'第1回戦 結果：紅組勝利<br>新人賞：受賞者：あかねこ。'}}).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')+'"></script>';assert.equal(officialFestivalLines418(watch,source).length,2);assert.equal(officialFestivalLines418(watch.replace('lv351700250','lv123456'),source),null);
const article='<article class="article article-wrap"><p>第3回戦 結果：白組勝利</p></article><aside>第4回戦 紅組勝利</aside>';assert.equal(officialFestivalLines418(article,FESTIVAL_NEWS418).length,1);
console.log('Festival public text exact result markers, no guesses or stale current, exact official source PASS');

// 12/27 official correction: preserve the full 25-round feed and corrected songs.
const corrected421=festivalSetlist416(setlist);assert.equal(corrected421.length,25);assert.equal(corrected421.find(x=>x.round===19).red.song,'黒毛和牛上塩タン焼680円');assert.equal(corrected421.find(x=>x.round===22).white.song,'ORION');assert.ok(setlist.includes('https://x.com/niconama_camp/status/2136839468070113678'));
