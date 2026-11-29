'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=(home,standby)=>{
 for(const html of [home,standby]){
  const script=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(x=>x[1]).find(x=>x.includes('function gnPlaceUnderScore182'));
  assert.ok(script,'layout script missing');
  new vm.Script(script);
  assert.ok(html.includes('.gn-event-rank182{font-size:19px'));
  assert.ok(html.includes('.gn-event-points182{font-size:16px'));
  assert.ok(html.includes('.gn-event-meta182{font-size:11px'));
  assert.ok(html.includes('grid-column:2/-1;grid-row:2'));
  assert.ok(html.includes('grid-column:1/-1;grid-row:auto'));
  const a=script.indexOf('function gnEventCard182'),z=script.indexOf('function gnDedup182',a);
  assert.ok(a>=0&&z>a);
  class Node {
   constructor(cls='',tag='div',value=''){this.cls=cls;this.tag=tag;this.textContent=value;this.children=[];this.parentElement=null;this.hidden=false;this.isConnected=true;this.style={removeProperty(){}};}
   setAttribute(){}
   append(...nodes){for(const n of nodes){if(n.parentElement){n.parentElement.children.splice(n.parentElement.children.indexOf(n),1);}n.parentElement=this;this.children.push(n);}}
   matches(sel){return sel.split(',').some(s=>{const m=/^(?:([a-z]+))?\.([a-z0-9-]+)$/.exec(s);return m&&(!m[1]||m[1]===this.tag)&&this.cls.split(' ').includes(m[2]);});}
   closest(sel){let n=this;while(n){if(n.matches(sel))return n;n=n.parentElement;}return null;}
   querySelectorAll(sel){const direct=sel.startsWith(':scope > ');sel=sel.replace(':scope > ','');const nodes=direct?this.children:this.children.flatMap(n=>[n,...n.querySelectorAll('*')]);if(sel==='*')return nodes;if(sel.includes(' ')){const [p,c]=sel.split(' ');return nodes.filter(n=>n.matches(c)&&n.parentElement?.closest(p));}return nodes.filter(n=>n.matches(sel));}
   querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
   insertAdjacentElement(where,node){assert.equal(where,'afterend');const parent=this.parentElement;node.parentElement=parent;parent.children.splice(parent.children.indexOf(this)+1,0,node);}
   get previousElementSibling(){return this.parentElement?.children[this.parentElement.children.indexOf(this)-1]||null;}
  }
  const ctx=vm.createContext({gn180:(tag,cls,value)=>new Node(cls,tag,value),gnNum180:n=>n.toLocaleString('ja-JP'),gnTime180:()=> '11:33:30',giftNewsState180:{status:'ok'}});
  vm.runInContext(script.slice(a,z)+'\nfunction gnDedup182(){}',ctx);
  const content=new Node('rank-content'),left=new Node('rank-program-info'),metrics=new Node('rank-metrics','dl'),score=new Node('rank-overall'),detail=new Node('gn-detail180','details'),panel=new Node('gn-row180'),category=new Node('event-category-156','span','ユーザー生 4位'),giftCategory=new Node('event-category-156','span','ギフトイベント参加番組 2位'),event=new Node('event-stat-151'),badge=new Node('event-badge-144','button','白組 8位');
  content.append(left,metrics);metrics.append(score);left.append(category,detail,panel,giftCategory,event,badge);
  ctx.gnPlaceUnderScore182(panel);
  const section=content.children[2];assert.equal(section.cls,'gn-under-score182');assert.deepEqual(section.children,[detail,panel,giftCategory,event,badge]);assert.deepEqual(left.children,[category]);assert.equal(metrics.children[0],score);
  ctx.gnPlaceUnderScore182(panel);assert.equal(content.children.length,3);assert.equal(section.children.length,5);
  const card=ctx.gnEventCard182({team:'白組',rank:8,points:4242599,scope:'audition-total',checkedAt:'2026-11-29T02:33:30Z'});
  assert.ok(card.cls.includes('gn-white181'));assert.equal(card.children[0].children[1].textContent,'8位');assert.equal(card.children[0].children[2].textContent,'4,242,599 pt');assert.match(card.children[1].textContent,/公式累計.*11:33:30確認/);
 }
 console.log('Gift layout: desktop/mobile rules, relocation, idempotence and large official rank rendering passed');
};