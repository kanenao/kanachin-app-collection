import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');const home=read('index.html'),trial=read('rankings/next-trial.html'),worker=read('worker.js');
assert.ok(home.includes('href="/rankings/next-trial">AIランキング試験版（最新版）'));assert.ok(home.includes('href="/api/ranking-page">LIVE配信ランキング'));
for(const id of ['kanachinTvCard','liveBulletins','officialBannerPanel','rows','independentTvLink'])assert.ok(trial.includes('id="'+id+'"'));
assert.ok(trial.includes('function openRankingTvPlayer'));assert.ok(trial.includes('href="/rankings/next">以前の試験版'));assert.ok(trial.includes('独自コメントは正式連携まで準備中'));assert.ok(!trial.includes('/api/independent-tv'));assert.ok(!trial.includes('href="/rankings/tv"'));
let n=0;for(const m of trial.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)){new vm.Script(m[1]);n++}assert.equal(n,2);
assert.ok(worker.includes('if(url.pathname==="/rankings/next-trial"||url.pathname==="/rankings/next-trial.html")'));assert.ok(worker.includes('if(url.pathname==="/rankings/next"||url.pathname==="/rankings/next.html")'));console.log('isolated latest ranking trial verified');
