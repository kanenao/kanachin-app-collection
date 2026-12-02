'use strict';
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict');
const src=fs.readFileSync('worker.js','utf8');
const start=src.indexOf('function safeGiftNews180('),end=src.indexOf('async function cfGiftNews180(',start);
a.ok(start>=0&&end>start);
const safe=vm.runInNewContext(src.slice(start,end)+'\nsafeGiftNews180',{validGiftImage184:()=>null});
const now=Date.parse('2026-12-02T12:00:00+09:00'),line=(key,metric,extra={})=>({id:key,key,metric,title:key,period:'active',userId:'123',name:'fixture',rank:2,points:300,at:now,previousRank:3,priorRank:3,priorPoints:200,priorAt:now-1000,deltaPoints:100,...extra});
const ad=line('202611-nicoadevent-osechi','advertising'),banner=line('202611-nicoadevent-christmasbanner','advertising'),gift=line('202611-giftevent-demae31','gift');
const rows=[ad,banner,gift,line(ad.key,'gift'),line(banner.key,'advertising',{period:'ended'}),line('202611-nicoadevent-unknown','advertising'),line(ad.key,'advertising',{at:now-600001}),line('202611-kohaku-aka','gift')];
const out=safe({status:'ok',checkedAt:now,events:[],rows:[],eventNews:{standings:rows,changes:rows}},now);
for(const k of ['standings','changes']){a.equal(out.eventNews[k].length,3);a.equal(out.eventNews[k].filter(x=>x.metric==='advertising').length,2);a.equal(out.eventNews[k][0].priorRank,3);a.equal(out.eventNews[k][0].priorPoints,200);}
for(const file of ['index.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([^]*?)<\/script>/gi)].map(m=>m[1]);
 const script=scripts.find(s=>s.includes('function gnEventNews188(root,d)'));
 a.ok(script,file);new vm.Script(script,{filename:file});a.ok(html.includes('gn-event-ad299'),file);a.ok(script.includes('gn-ad-current299'),file);
 const p=script.indexOf('function gnEventNews188(root,d)'),q=script.indexOf('function gnEventNewsBase299(root,d)',p);a.ok(q>p);
 const calls=[],root={children:[],append(...x){this.children.push(...x);}};
 const makeNode=()=>({classList:{add(){},remove(){}},setAttribute(){},querySelector(){return null;}});
 const fake=()=>{const head=makeNode(),list=makeNode();return {children:[head,list],querySelector(s){return s.includes('heading')?head:list;}};};
 const render=(r,d)=>calls.push(d.eventNews.standings.map(e=>e.metric).join(','));
 const context={document:{createElement:fake},gnEventNewsBase299:render,gnEventNewsLegacy274:render};
 vm.runInNewContext(script.slice(p,q)+'\ngnEventNews188',context)(root,{eventNews:{standings:[ad,banner,gift]}});
 a.equal(calls.join('|'),'gift|advertising,advertising');a.equal(root.children.length,4);
}
console.log('Nico ad relay allowlist, metric isolation, ended/stale rejection and web board routing passed');
