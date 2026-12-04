'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const file of ['rankings/index.html','index.html']){
 const html=fs.readFileSync(file,'utf8'),src=html.slice(html.indexOf('function gnUpdateScroll185('),html.indexOf('\nfunction ',html.indexOf('function gnUpdateScroll185(')+1));
 let moved=0,removed=0;
 const make=(key,val)=>({dataset:{gnKey185:key,gnValue185:val},classList:{contains:()=>false},getBoundingClientRect(){const y=old.children.indexOf(this)*40-old.scrollTop;return {top:y,bottom:y+40};},remove(){old.children.splice(old.children.indexOf(this),1);removed++;}});
 const old={children:[],scrollTop:100,clientHeight:100,get scrollHeight(){return this.children.length*40},contains:()=>false,getBoundingClientRect:()=>({top:0}),moveBefore(n,at){this.children.splice(this.children.indexOf(n),1);this.children.splice(at?this.children.indexOf(at):this.children.length,0,n);moved++;},insertBefore(n,at){this.children.splice(at?this.children.indexOf(at):this.children.length,0,n);n.parentNode=this;}};
 old.children=['a','b','c','d','e','f','g','h'].map(k=>make(k,k));for(const n of old.children)n.parentNode=old;
 const kept=old.children[2];const next={children:['x','a','b','c','d','e','f','g','h'].map(k=>make(k,k))};
 const update=new Function('document','gnRaceCapture244','gnRacePlay244',src+';return gnUpdateScroll185;')({activeElement:null},()=>null,()=>{});
 assert.equal(update(old,next),true);assert.equal(old.scrollTop,140);assert.equal(old.children[3],kept);assert.equal(removed,0);
 assert.equal(update(old,{children:['x','a','b','d','e','f','g','h'].map(k=>make(k,k))}),true);assert.equal(old.scrollTop,140);
}
console.log('Scroll retains DOM nodes and visible row across insertion/removal');
