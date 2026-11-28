const assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const start=w.indexOf('function officialEventUrl120'),end=w.indexOf('function freshGiftTime122',start);
const f=new Function('clean',w.slice(start,end)+';return {cfNicoEventRows121,cfCollectGiftEvents121};')((x,n)=>typeof x==='string'?x.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'');
const html='<table><tr><td>1位</td><td><a href="https://www.nicovideo.jp/user/123">A</a></td><td>12,345 pt</td></tr></table>';
assert.equal(f.cfNicoEventRows121(html)[0].points,12345);
assert.equal(f.cfNicoEventRows121('<li><a href="/user/123">A</a>1位 3pt 4pt</li>').length,0);
const now=Date.parse('2026-11-29T03:00:00+09:00'),campaign='https://koken.nicovideo.jp/campaign/event/202611-kohaku-aka',rank='https://audition.nicovideo.jp/embedded/ranking?key=gift-test&max_item_size=25&fixed_result=false';
(async()=>{const e=await f.cfCollectGiftEvents121(async u=>u===campaign?'<div data-url="'+encodeURIComponent('https://audition.nicovideo.jp/embedded/ranking?key=gift-test')+'"></div>':u===rank?html:'','',null,now);assert.equal(e.events.find(x=>x.status==='ok').rows[0].points,12345);assert.ok(h.includes('...(type==="nico"?["/api/live-thumbnail?service=nico&id="'));console.log('r133 encoded link and HTML rows, channel fallback checks passed');})().catch(e=>{console.error(e);process.exitCode=1;});

(async()=>{const article='https://blog.nicovideo.jp/niconews/15106',calls=[];const e=await f.cfCollectGiftEvents121(async u=>{calls.push(u);if(u==='https://blog.nicovideo.jp/niconews/')throw Error('HTTP 403');if(u===article)return '<iframe src="'+rank+'"></iframe>';if(u===rank)return html;return '';},'',null,now);assert.equal(e.events.find(x=>x.status==='ok').rows[0].points,12345);assert.ok(calls.includes(article));assert.ok(!calls.includes('https://blog.nicovideo.jp/niconews/'));console.log('r134 direct official article discovery passed');})().catch(e=>{console.error(e);process.exitCode=1;});
