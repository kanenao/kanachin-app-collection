import assert from 'node:assert/strict';
import fs from 'node:fs';
const html=fs.readFileSync('rankings/v23.html','utf8'),source=html.split('<script id="ranking-seasonal-theme">')[1].split('</script>')[0];
let now=Date.parse('2026-12-31T14:59:59.999Z'),callback,delay,events={},windowEvents={};
function node(){return {hidden:true,textContent:'',children:[],style:{setProperty(){}},addEventListener(){},hasAttribute(){return false}}}
const nodes={},document={body:{dataset:{}},hidden:false,getElementById(id){return nodes[id]??=node()},addEventListener(t,f){events[t]=f}},window={matchMedia:()=>({matches:true,addEventListener(){}}),addEventListener(t,f){windowEvents[t]=f}};
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
new Function('Date','document','window','setInterval','setTimeout','clearTimeout',source)(Clock,document,window,()=>{},(f,d)=>{callback=f;delay=d},()=>{});
function check(iso,season,special,title,trigger=callback){now=Date.parse(iso);trigger();assert.equal(document.body.dataset.season292,season);assert.equal(document.body.dataset.newyear558,special?'true':undefined);assert.equal(nodes.season292Title.textContent,title);assert.equal(nodes.season292Banner.hidden,!season);assert.equal(nodes.christmasMusic331.hidden,true);assert.equal(nodes.christmasSnow309.hidden,true);assert.ok(delay>0&&delay<=86400050)}
check('2026-12-31T14:59:59.999Z','year-end',false,'大晦日仕様');assert.equal(delay,51);
check('2026-12-31T15:00:00Z','new-year',true,'謹賀新年 2027');
check('2027-01-01T15:00:00Z','new-year',true,'謹賀新年 2027',windowEvents.pageshow);
check('2027-01-03T14:59:59.999Z','new-year',true,'謹賀新年 2027',events.visibilitychange);assert.equal(delay,51);
check('2027-01-03T15:00:00Z',undefined,false,'');
check('2027-12-31T15:00:00Z','new-year',false,'お正月仕様');
assert.ok(html.includes('body[data-newyear558=true]'));console.log('Exact seasonal script: JST midnight, open tab timer/pageshow/visibility recovery, three days only, no new audio, normal future theme PASS');
for(const [_,script] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Function(script);
