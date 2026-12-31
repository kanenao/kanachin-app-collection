import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
const raw=fs.readFileSync('rankings/kick-walking-2026.html','utf8');
for(const html of [raw,walkingTvHtml753(raw)]){
 for(const m of html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 const a=html.indexOf('function paintChatHealth898('),b=html.indexOf('function sampleFlow827(',a),buttons=[{dataset:{},setAttribute(){}},{dataset:{},setAttribute(){}}],live=new Map([['a',{}],['b',{}]]);let now=1000,enabled=new Set(['a','b']);
 const ctx={verifiedLive719:()=>live,multiOpen719:new Set(['a','b']),flowOn794:id=>enabled.has(id),Date:{now:()=>now},Math,chatPause726:0,$:id=>buttons[id==='walkFlowToggle726'?0:1]};
 vm.createContext(ctx);vm.runInContext(html.slice(a,b),ctx);
 ctx.paintChatHealth898();for(const btn of buttons){assert.equal(btn.dataset.chatHealth898,'on');assert.equal(btn.textContent,'全枠 流しコメント ON');}
 ctx.chatPause726=31000;ctx.paintChatHealth898();assert.equal(buttons[0].textContent,'コメント再取得 30秒待ち');assert.equal(buttons[0].dataset.chatHealth898,'paused');now=32000;ctx.paintChatHealth898();assert.equal(buttons[0].dataset.chatHealth898,'on');
 enabled.delete('b');ctx.paintChatHealth898();assert.equal(buttons[0].dataset.chatHealth898,'mixed');enabled.clear();ctx.paintChatHealth898();assert.equal(buttons[0].dataset.chatHealth898,'off');
 assert.ok(html.includes('now<chatPause726)return;'));assert.ok(html.includes('syncChats726();drainFlow823();paintChatHealth898();'));assert.ok(html.includes('.walk-tap896{opacity:0;background:none!important;box-shadow:none!important}'));
}
console.log('PASS: both entry points; ON/OFF/mixed, pause countdown and automatic state restoration, provider pause preserved, transparent tap surface');
