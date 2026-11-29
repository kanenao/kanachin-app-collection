'use strict';
const assert=require('node:assert/strict'),empty={teams:{}};

const {kickLiveDisplayName231:g}=require('./server.cjs');
assert.equal(g(null,'korekore_ch',empty,'korekore_ch'),'コレコレ');
assert.equal(g(null,'oechan',empty,'OECHAN'),'おおえのたかゆき');
assert.equal(g('99999999','jiro_2525',empty,'jiro_2525'),'ジロー');
assert.equal(g(null,'本人の日本語名',empty,'oechan'),'本人の日本語名');
assert.equal(g('58262995','pokekamen',empty,'unknown'),'ポケカメン');
assert.equal(g(null,'oechan2',empty,'oechan2'),'oechan2');
assert.equal(g(null,'unknown',empty,'constructor'),'unknown');
assert.equal(g('58262995','original',{teams:{a:{names:{58262995:'別名A'}},b:{names:{58262995:'別名B'}}}},'oechan'),'original');
console.log('Live channel alias fallback, exact match, original Japanese priority and conflicts passed');
