'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const old=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.143.json')),v=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.144-visible-candidate.json'));
assert.equal(v.version,'0.5.144');assert.equal(Object.keys(v.files).length,12);
for(const [k,s] of Object.entries(v.files)){assert.ok(Buffer.byteLength(s)<=524288,k);if(!['details.cjs','server.cjs','dashboard.html','image-relay.cjs'].includes(k))assert.equal(s,old.files[k]);if(k.endsWith('.cjs'))new Function('require','module','exports','__dirname','__filename',s);}
const html=fs.readFileSync('rankings/index.html','utf8'),worker=fs.readFileSync('worker.js','utf8'),d=v.files['details.cjs'];
const shell=JSON.parse(worker.match(/const sharedDashboardShell127=(.*?);\r?\n\/\/ Single source/s)[1]);
assert.match(shell,/if\(e.data.kickExtras!==true\)return;/);
assert.match(v.files['server.cjs'],/kickExtras:!!document.getElementById\('kick-extra172'\)/);
for(const source of [html,d])for(const id of ['kick-extra172','kick-events-placeholder172','kick-news-placeholder172','kick-rank-placeholder172'])assert.ok(source.includes(id),id);
for(const source of [html,shell])for(const m of source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi))new Function(m[1]);
const ids=new Map();
class Node{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.textContent='';}
 set id(v){this._id=v;ids.set(v,this);}get id(){return this._id;}
 append(...nodes){for(const n of nodes){this.children.push(n);n.parentElement=this;}}
 prepend(n){this.children.unshift(n);n.parentElement=this;}
 before(n){const p=this.parentElement;if(!p)throw Error('missing parent');p.children.splice(p.children.indexOf(this),0,n);n.parentElement=p;}
 replaceChildren(...n){this.children=[];this.append(...n);}
 querySelector(q){if(q.startsWith('#'))return this.children.find(n=>n.id===q.slice(1))||null;if(q.includes('kick-events143'))return this.children.find(n=>n.className==='kick-events143')||null;return null;}
 getClientRects(){return [1];}setAttribute(){}addEventListener(){}remove(){ids.delete(this.id);if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this);}
}
const host=new Node('section');host.id='kick-extra172';for(const id of ['kick-events-placeholder172','kick-news-placeholder172','kick-rank-placeholder172']){const n=new Node('div');n.id=id;host.append(n);}
const document={hidden:false,readyState:'complete',getElementById:id=>ids.get(id)||null,querySelector:()=>null,querySelectorAll:()=>[],createElement:t=>new Node(t),createDocumentFragment:()=>new Node('fragment'),addEventListener(){}};
const fakeFetch=async()=>{throw Error('offline');};
const rank=html.slice(html.indexOf('function kickGiftRankWidget143()'),html.indexOf('function kickGiftNewsWidget144()'));
const ns=html.indexOf('function kickGiftNewsWidget144()'),ne=html.indexOf('(function(){function init()',ns);
new Function('document','fetch','setInterval',rank+'\n'+html.slice(ns,ne)+'\nkickGiftRankWidget143();kickGiftNewsWidget144();')(document,fakeFetch,()=>{});
assert.ok(ids.has('kick-gift-rank143'));assert.ok(ids.has('kick-gift-news144'));assert.equal(ids.has('kick-rank-placeholder172'),false);assert.equal(ids.has('kick-news-placeholder172'),false);
const es=html.indexOf('(function kickEventWidget143(){'),ee=html.indexOf('})();</script>',es);
new Function('document','fetch','setInterval',html.slice(es,ee+5))(document,fakeFetch,()=>{});
assert.ok(host.querySelector('.kick-events143'));assert.equal(ids.has('kick-events-placeholder172'),false);
console.log('Kick static host, missing ranking panel, offline APIs and capability gate passed');

// Timeline parity: stale history is cleared and explicit selection is not changed by hover.
const timeline=source=>source.match(/function thumbTimeline175\(\)\{[\s\S]*?\n\}\)\(\);/)[0];
const timelineScript=timeline(html.replace(/\r\n/g,"\n"));
assert.ok(d.includes(JSON.stringify(timelineScript).slice(1,-1)),'home and public timeline implementations must agree');
assert.ok(timelineScript.includes("else if(selected){selected='';big.removeAttribute('src');label.textContent='';}"));
assert.ok(timelineScript.includes('if(pinned&&!lock)return;'));
assert.ok(timelineScript.includes('if(pinned||(e.pointerType'));

const design=html.replace(/\r\n/g,'\n').match(/<script id="rank-four-modes290">([\s\S]*?)<\/script>/)[0];
assert.ok(d.includes(JSON.stringify(design).slice(1,-1)),'four mode design parity');
for(const mode of ['横型・情報たっぷり','横型・コンパクト','縦型・情報たっぷり','縦型・コンパクト'])assert.ok(design.includes(mode));
