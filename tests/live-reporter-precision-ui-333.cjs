const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const core=fs.readFileSync('rankings/v23.html','utf8').split('<script id="ranking-next-core">')[1].split('</script>')[0];
const render=vm.runInNewContext(core+';((d,f,t)=>{liveDesk=d;return liveReports(f,"nico",t);})',{URL,Date});
const now=Date.now(),start=now-3600000,id='lv123456',at=now-600000;
const frame={home:true,status:'ok',fetchedAt:new Date(now).toISOString(),entries:[{id,name:'精密テスト',title:'公開配信',startedAt:new Date(start).toISOString(),live:true,visitors:100}]};
const item={p:'nico',id,start,at,expires:at+1800000,model:'Whisper ＋ Ollama（自宅PC）',localPartial:true,precision:'local-v2',approved:true,approvedAt:at,mediaSource:'authorized-local-material-v1',rightsVerified:true,precisionSources:['video','audio'],frames:3,sampleMs:24000,coverage:['video','audio'],intervals:{video:{from:at-12000,to:at},audio:{from:at-12000,to:at}},headline:'まな板で野菜を小さく刻む',news:'画面上の作業と発話を照合。',paper:'短時間の観測結果です。'};
let rows=render({reports:[item]},frame,now);assert.equal(rows.length,1);assert.equal(rows[0].news.precise,true);assert.equal(rows[0].news.partial,true);assert.match(rows[0].news.newsReason,/観測後の配信内容は未確認/);assert.match(rows[0].news.newsReason,/コメント本文は未分析/);
assert.equal(render({reports:[{...item,precision:undefined}]},frame,now).length,0);
assert.equal(render({reports:[{...item,model:'unknown'}]},frame,now).length,0);
assert.equal(render({reports:[{...item,start:start+1}]},frame,now).length,0);
assert.equal(render({reports:[item]},{...frame,entries:[{...frame.entries[0],live:false}]},now).length,0);
assert.match(rows[0].news.body,/ランキング観測値.*取材サンプルとは別時点.*来場者累計 100人/);
assert.equal(render({reports:[{...item,headline:'映像｜おそらく犬が映っている'}]},frame,now).length,0);
assert.equal(render({reports:[{...item,headline:'映像｜おそらく犬が映っている',approved:true}]},frame,now).length,0);assert.equal(render({reports:[{...item,rightsVerified:false}]},frame,now).length,0);

assert.equal(render({reports:[item]},{...frame,fetchedAt:new Date(at+1800000).toISOString()},at+1800000).length,0);
const old={...item,at:now-60000,expires:now+240000,precision:undefined,intervals:{video:{from:now-72000,to:now-60000},audio:{from:now-72000,to:now-60000}}};
rows=render({reports:[old]},frame,now);assert.equal(rows.length,0);
console.log('Precision report same-session, bounded age, exact coverage and legacy compatibility PASS');
