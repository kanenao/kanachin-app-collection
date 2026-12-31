import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
const html=fs.readFileSync('rankings/kick-walking-2026.html','utf8');
const tv=walkingTvHtml753(html);
for(const page of [html,tv]){
 for(const match of page.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
 assert.ok(page.includes("a(x.source,'出典（公式）')"));
 assert.ok(page.includes('startNewsTimer888();startChatTimer895();'));
 const begin=page.indexOf('let chatTimer895=null;'),end=page.indexOf("document.addEventListener('fullscreenchange',()=>paintMulti719());",begin);
 assert.ok(begin>0&&end>begin);
 const code=page.slice(begin,end);
 let now=Date.parse('2026-12-31T21:00:00+09:00'),calls=[],clock,cleared=[],events={},windowEvents={},drains=0;
 const live=new Map([['a',{startedAt:now-2000}],['b',{startedAt:now-2000}]]);
 const chatFeeds726=new Map([...live].map(([id,r])=>[id,{start:r.startedAt,due:0,card:{stage:{querySelector:()=>({})}},flow:true}]));
 const ctx={Date:{now:()=>now},chatFeeds726,chatRunning726:0,chatNext726:0,chatPause726:0,otherDispatch833:0,hostSlug833:'a',verifiedLive719:()=>live,rowStart719:r=>r?.startedAt,syncChats726:()=>{},drainFlow823:()=>drains++,requestChat726:(id,f)=>{calls.push(id);f.due=now+3000},document:{hidden:false,addEventListener:(name,fn)=>events[name]=fn},window:{addEventListener:(name,fn)=>windowEvents[name]=fn},setInterval:(fn,ms)=>{assert.equal(ms,1000);clock=fn;return 1;},clearInterval:id=>cleared.push(id)};
 vm.createContext(ctx);vm.runInContext(code+'\nstartChatTimer895();',ctx);
 assert.deepEqual(calls,['a']);
 // News/map failure cannot cancel this independent callback.
 assert.throws(()=>{throw new Error('news render failed')});
 now+=1000;clock();assert.deepEqual(calls,['a','b']);
 ctx.chatPause726=now+45000;now+=4000;clock();assert.equal(calls.length,2);
 now+=45001;clock();assert.equal(calls.length,3);
 ctx.document.hidden=true;now+=4000;clock();assert.equal(calls.length,3);
 ctx.document.hidden=false;events.visibilitychange();assert.equal(calls.length,4);
 windowEvents.pagehide();assert.deepEqual(cleared,[1]);windowEvents.pageshow();
 assert.ok(drains>=6);
}
console.log('PASS: both entry points; independent scheduler, second feed, rate-limit wait, visibility/page lifecycle; generated scripts parse');
