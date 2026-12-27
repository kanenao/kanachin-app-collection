'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('rankings/v23.html','utf8'),start=html.indexOf('const teamSources285='),end=html.indexOf('function kickTeamId538',start),coreStart=html.indexOf('const teamLogos545='),coreEnd=html.indexOf('function cardKickTeams(',coreStart);
class Node{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.attributes={};}setAttribute(k,v){this.attributes[k]=v;}append(...items){for(const n of items){n.parent=this;this.children.push(n);}}replaceChildren(...items){this.children=[];this.append(...items);}get lastElementChild(){return this.children.at(-1);}replaceWith(n){const i=this.parent.children.indexOf(this);this.parent.children[i]=n;n.parent=this.parent;}}
const document={createElement:tag=>new Node(tag)};
const core=new Function('document',html.slice(start,end)+html.slice(coreStart,coreEnd)+'return {kickTeamIcon545,setTeamTagLabel545,teamSources285,teamLogos545}')(document);
for(const [kind,src] of Object.entries(core.teamSources285))for(const team of src.teams){const n=core.kickTeamIcon545(team);assert.equal(n.src,core.teamLogos545[kind]);let wrap=new Node('div');wrap.append(n);n.onerror();assert.equal(wrap.children[0].title,'チーム画像未確認');}
const b=new Node('button');core.setTeamTagLabel545(b,'キッカーズ','1軍 (1)');const img=b.children[0];core.setTeamTagLabel545(b,'キッカーズ','1軍 (2)');assert.equal(b.children[0],img);assert.equal(b.lastElementChild.textContent,'1軍 (2)');
const ref=core.kickTeamIcon545('無法地帯',true);assert.equal(ref.title,'チーム画像未確認');assert.equal(ref.src,undefined);
console.log('Kick team icon core uses local DOM only (no IIFE el), 9 team mappings, fallback and stable label PASS');
if(process.argv.includes('--model-only'))process.exit(0);
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({headless:true});try{await require('./kick-team-filter-407.cjs')(b);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
