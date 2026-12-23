import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync('rankings/v23.html','utf8'),start=html.indexOf('function kickLinePoints296('),end=html.indexOf('const kickViewerHistory=',start),{candles,line,segments}=vm.runInNewContext(html.slice(start,end)+';({candles:kickCandles291,line:kickLinePoints296,segments:kickLineSegments296})');
const t=Date.UTC(2026,11,22,17,30),now=t+300000;
const p=[{at:t+9000,value:12},{at:t+48000,value:10},{at:t+15000,value:17},{at:t+18000,value:0},{at:t+240000,value:20},{at:t+9000,value:12},{at:t+3000,value:100},{at:t+3000,value:101},{at:t+301000,value:999},{at:t-1800001,value:555},{at:t+60000,value:-1}];
const c=candles(p,1,now);assert.equal(c.length,2);
assert.deepEqual(JSON.parse(JSON.stringify(c[0])),{at:t,open:12,high:17,low:0,close:10,firstAt:t+9000,lastAt:t+48000,count:4});
assert.equal(c[1].at,t+240000);assert.equal(c[1].open,20);assert.equal(c[1].high,20);assert.equal(c[1].low,20);assert.equal(c[1].close,20);assert.equal(c[1].count,1);
assert.equal(candles(p,5,now).length,1);assert.equal(candles(p,5,now)[0].count,5);assert.equal(candles(p,5,now)[0].close,20);
assert.equal(candles([],1,now).length,0);assert.equal(candles([{at:now-1800001,value:100}],1,now).length,0);
console.log('Kick candles: actual OHLC, zero, missing intervals, dedup/conflicts, chronological sorting, 5-minute aggregation and expiry passed');

const q=line(p,now);assert.deepEqual(JSON.parse(JSON.stringify(q.map(v=>v.value))),[12,17,0,10,20]);assert.deepEqual(JSON.parse(JSON.stringify(segments(q).map(x=>x.length))),[4,1]);assert.equal(line([],now).length,0);console.log('Kick line: real points, conflicts, zero, no fabricated gap and ordering passed');
