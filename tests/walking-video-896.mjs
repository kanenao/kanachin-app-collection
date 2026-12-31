import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
const raw=fs.readFileSync('rankings/kick-walking-2026.html','utf8');
for(const html of [raw,walkingTvHtml753(raw)]){
 for(const m of html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 assert.match(html,/body\[data-walk-video724=true\] #walkMultiGrid719>\.walk-multi-card719\[data-open719=true\]>\.walk-individual794\{display:none!important\}/);
 assert.match(html,/walk-multi-name719 \.walk-tile-avatar769\{width:20px;height:20px;flex:0 0 20px\}/);
 assert.match(html,/data-walk-reserve896=true\]\{grid-template-rows:repeat\(var\(--walkRows724,1\),minmax\(100px,1fr\)\) 30px\}/);
 const a=html.indexOf('function layoutVideo724('),b=html.indexOf('function tileAvatar769(',a);
 const css={},grid={style:{setProperty:(k,v)=>css[k]=v},dataset:{}},select={dataset:{signature:''}},count={};
 const context={$:id=>({'walkMultiGrid719':grid,'walkVideoAudio724':select,'walkVideoCount724':count}[id]),multiRoster719:[],multiOpen719:new Set(),multiAudio719:null,individualAudio794:new Map(),Math};
 vm.createContext(context);vm.runInContext(html.slice(a,b),context);
 for(const [opened,reserve,cols,rows,mobile] of [[18,1,6,3,9],[16,1,4,4,8],[4,1,2,2,2],[1,1,1,1,1],[18,0,6,3,9]]){
  context.layoutVideo724(opened,reserve);assert.equal(css['--walkCols724'],cols);assert.equal(css['--walkRows724'],rows);assert.equal(css['--walkMobileRows896'],mobile);assert.equal(grid.dataset.walkReserve896,String(!!reserve));assert.equal(count.textContent,opened+'画面'+(reserve?'＋ゴロリ待機1枠':''));
 }
 assert.ok(html.includes('startChatTimer895()'));
 const cb=html.indexOf('let videoControls896=null;'),ce=html.indexOf('function leaveVideo724',cb);
 const heading=()=>({setAttribute:(k,v)=>{}});
 const card=()=>({dataset:{open719:'true'},querySelector:heading,contains:()=>true});
 const c1=card(),c2=card(),events={};
 const ctl={videoOnly724:true,document:{addEventListener:(k,fn)=>events[k]=fn}};
 vm.createContext(ctl);vm.runInContext(html.slice(cb,ce),ctl);
 ctl.toggleVideoControls896(c1);assert.equal(c1.dataset.walkControls896,'true');
 ctl.toggleVideoControls896(c2);assert.equal(c1.dataset.walkControls896,undefined);assert.equal(c2.dataset.walkControls896,'true');
 ctl.toggleVideoControls896(c2);assert.equal(c2.dataset.walkControls896,undefined);
 ctl.videoOnly724=false;ctl.toggleVideoControls896(c1);assert.equal(c1.dataset.walkControls896,undefined);
 assert.match(html,/data-walk-controls896=true\]>.walk-individual794\{display:flex!important;position:absolute/);
 assert.ok(html.includes("tap896.className='walk-tap896'"));
}
console.log('PASS: both pages, compact controls, avatar, 18+1 uses three video rows plus 30px reserve, mobile rows, comments retained, JavaScript parses');
