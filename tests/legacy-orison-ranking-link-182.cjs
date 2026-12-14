'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const b=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.182.json','utf8'));
assert.equal(b.version,'0.5.182');
for(const [k,v] of Object.entries(b.files)){assert.ok(Buffer.byteLength(v)<=512*1024,k);if(k.endsWith('.cjs'))new Function(v);}
const d=b.files['details.cjs'],i=d.indexOf('function gnOrisonLink182('),j=d.indexOf('function nicoExcluded181(',i);
assert.ok(i>=0&&j>i);
const link=new Function(d.slice(i,j)+';return gnOrisonLink182;')();
const key='202612-giftevent-orison8',official='https://koken.nicovideo.jp/campaign/event/'+key,dest='https://kanachin-app-collection.kanenao0224.workers.dev/api/ranking-page';
assert.equal(link({key}),dest);assert.equal(link({eventKey:key}),dest);assert.equal(link({url:official}),dest);
assert.equal(link({url:'https://blog.nicovideo.jp/niconews/14742'}),dest);
assert.equal(link({key:'202612-giftevent-neo-gateway'}),null);
assert.equal(link({url:'https://example.org/niconews/14742'}),null);
const row={key,url:official,points:10,rank:1};link(row);assert.equal(row.url,official);
assert.ok(d.includes('link.href=gnOrisonLink182(e)||'));
assert.ok(d.includes('a.href=gnOrisonLink182(r)||r.url'));
assert.ok(d.includes('公式イベントページ'));
assert.ok(d.includes('const href=gnOrisonLink182(e)'));
console.log('Orison link override preserves official source, identifiers and other events');
