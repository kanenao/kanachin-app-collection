'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.argv[2]),u=require(root+'/updater.cjs'),raw=fs.readFileSync(process.argv[3]||'live-ranking-updates/v0.5.189.json'),dir=path.join(root,'.updates','test189');
fs.mkdirSync(dir,{recursive:true});
const files=u.unpack(raw,u.manifest({schema:1,channel:'stable',version:'0.5.189',bundle:'v0.5.189.json',sha256:u.sha(raw)}));
for(const [k,s] of Object.entries(files))fs.writeFileSync(path.join(dir,k),s);
u.testFiles(dir);
const d=require(dir+'/details.cjs'),relay=require(dir+'/image-relay.cjs');
const data={state:{userDetails:{userDetails:{type:'user',user:{id:42,isPremium:true}}}}};
const source='<div id="js-initial-userpage-data" data-initial-data=\''+JSON.stringify(data)+'\'></div><a class="UserDetailsRepresentedAchievement UserDetailsRepresentedAchievement_legend" href="/user/42/achievement"><div class="UserDetailsRepresentedAchievement-result">累計来場者数 20,000,000 達成</div></a>';
const p=d.nicoAchievementPage159(source,'42',Date.now());assert.equal(p.legend159,true);assert.equal(d.nicoAchievementPage159(source,'41',Date.now()),null);
class Node189{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.classList={remove(){}}}
 append(...items){this.children.push(...items)}
 prepend(item){this.children.unshift(item)}
 setAttribute(){}
 querySelector(){return null}
 after(item){this.result=item}
 remove(){this.removed=true}
}
const ui=new Function('document',relay.portrait189+';return nicoPortrait189')({createElement:t=>new Node189(t)});
for(const [profile,gold] of [[p,true],[undefined,false],[{...p,id:'43'},false],[{...p,achievementAt159:Date.now()-86400001},false]]){
 const a=new Node189('a');a.href='https://www.nicovideo.jp/user/42';ui(a,new Node189('div'),'42',profile);
 assert.equal(a.children[0].className.includes('gold189'),gold);assert.equal(a.result.textContent.includes('20,000,000'),gold);
 const img=a.children[0].children[1];assert.match(img.src,/\/42.jpg$/);img.onerror();assert.ok(img.removed);assert.equal(a.children[0].children[0].textContent,'no image');
}
console.log('profile identity, verified legend, stale expiry, absent result and image fallback passed');