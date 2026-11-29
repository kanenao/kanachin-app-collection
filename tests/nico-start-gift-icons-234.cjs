'use strict';
const assert=require('node:assert/strict'),{nicoStartNews234:starts}=require('./server.cjs'),{giftIconRecover234:icons}=require('./live-stats.cjs');
const now=Date.parse('2026-11-30T01:00:00+09:00'),old={id:'lv123456',name:'既存配信',startedAt:new Date(now-3600000).toISOString()},fresh={id:'lv123457',name:'新規配信',title:'テスト',startedAt:new Date(now-10000).toISOString()};
let s=starts([old,fresh],now);assert.equal(s.events.length,1);assert.equal(s.events[0].id,fresh.id);s=starts([old,fresh],now+1000,s);assert.equal(s.events.length,1);s=starts([old,fresh,{...fresh,id:'lv123458',startedAt:now+1000}],now+2000,s);assert.equal(s.events.length,2);s=starts([old],now+601000,s);assert.equal(s.events.length,0);
const url='https://ir.cdn.nimg.jp/res/nage/thumbnail/test.png',other='https://ir.cdn.nimg.jp/res/nage/thumbnail/other.png',sold={items:[{itemId:'test',name:'花束',thumbnail:url}]},d={types:[{itemId:'test',name:'花束'}],recent:[{itemId:'official:abc',name:'花束'}]};
let out=icons(d,sold,null,null);assert.equal(out.types[0].thumbnail,url);assert.equal(out.recent[0].thumbnail,url);assert.equal(icons(d,{items:[...sold.items,{itemId:'other',name:'花束',thumbnail:other}]},null,null).recent[0].thumbnail,undefined);
assert.equal(icons(d,{items:[{itemId:'test',name:'花束',thumbnail:'https://example.com/nage/thumbnail/a.png'}]},null,null).types[0].thumbnail,undefined);
console.log('New live notices, duplicate suppression, expiry and official gift icon recovery passed');
