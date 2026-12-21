'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ranking=fs.readFileSync('rankings/index.html','utf8'),home=fs.readFileSync('index.html','utf8');
for(const html of [home,ranking])for(const m of html.matchAll(/<script[^>]*>([^]*?)<\/script>/gi))new vm.Script(m[1]);
const source=ranking.slice(ranking.indexOf('async function checkEnhanced(){'),ranking.indexOf('document.addEventListener("visibilitychange",()=>{if(document.hidden)clearTimeout(enhancedTimer)'));
assert.ok(source.includes('enhancedChecked230=true'));
async function scenario(ok){
 const now=Date.now(),events=[],data={status:'ok',checkedAt:now,frames:{nico:{home:true,status:'ok',entries:[],fetchedAt:new Date(now).toISOString()},kick:{home:true,status:'ok',entries:[],fetchedAt:new Date(now).toISOString()}}};
 const ctx=vm.createContext({Date,AbortSignal,rankMobileLight318:()=>false,clearTimeout(){},setTimeout(fn,ms){events.push(['retry',ms]);},document:{hidden:false,getElementById(){return {textContent:''}}},homeConditional233:null,enhancedChecked230:false,enhancedMode:false,enhancedBusy:false,enhancedTimer:null,enhancedNextAt:0,autoNextAt:0,rankPanels:[],enhancedFrames:new Map(),fetch:async url=>{events.push(['fetch',url]);return {ok,json:async()=>data}},setEnhancedMode(on){ctx.enhancedMode=on;events.push(['mode',on]);},connectLive(){events.push(['backup']);},pollHomeGift120(){},showAutoCountdown(){}});
 await vm.runInContext(source+'\ncheckEnhanced()',ctx);
 assert.equal(ctx.enhancedChecked230,true);assert.equal(ctx.enhancedMode,ok);
 assert.deepEqual(events,ok?[['fetch','/api/home-ranking-data'],['mode',true],['retry',10000]]:[['fetch','/api/home-ranking-data'],['mode',false],['backup'],['retry',30000]]);
}
(async()=>{
 await scenario(true);await scenario(false);
 const now=Date.now(),tag='W/"'+'a'.repeat(64)+'"',events=[],data={status:'ok',checkedAt:now,frames:{nico:{home:true,status:'ok',entries:[],fetchedAt:new Date(now).toISOString()},kick:{home:true,status:'ok',entries:[],fetchedAt:new Date(now).toISOString()}}};
 let reply=new Response(null,{status:304,headers:{etag:tag,'x-ranking-checked-at':String(now)}});
 const ctx=vm.createContext({Date,AbortSignal,rankMobileLight318:()=>false,clearTimeout(){},setTimeout(){},document:{hidden:false,getElementById(){return {textContent:''}}},homeConditional233:{tag,data},enhancedChecked230:true,enhancedMode:true,enhancedBusy:false,enhancedTimer:null,enhancedNextAt:0,autoNextAt:0,rankPanels:[],enhancedFrames:new Map(),fetch:async(url,options)=>{events.push(options.headers['if-none-match']);return reply},setEnhancedMode(on){ctx.enhancedMode=on;},connectLive(){},pollHomeGift120(){},showAutoCountdown(){}});
 await vm.runInContext(source+'\ncheckEnhanced()',ctx);assert.equal(ctx.enhancedMode,true);assert.equal(events[0],tag);assert.equal(ctx.homeConditional233.tag,tag);
 reply=new Response(null,{status:304,headers:{etag:'bad','x-ranking-checked-at':String(now)}});
 await vm.runInContext('checkEnhanced()',ctx);assert.equal(ctx.enhancedMode,true,'retain last good ranking during brief failure');assert.equal(ctx.homeConditional233,null);vm.runInContext('checkEnhanced.lastGoodAt=Date.now()-31000',ctx);await vm.runInContext('checkEnhanced()',ctx);assert.equal(ctx.enhancedMode,false,'fallback after grace period');

 const paintSource=ranking.match(/function shouldPaintHome230\([^\n]+/)[0];
 const paint=vm.runInNewContext(paintSource+'\nshouldPaintHome230');
 const f={fetchedAt:'same',entries:[{id:'lv123',gift:5}]};
 assert.equal(paint(null,f,0,10000),true);
 assert.equal(paint(f,JSON.parse(JSON.stringify(f)),10000,20000),false);
 assert.equal(paint(f,{...f,entries:[{id:'lv123',gift:6}]},10000,20000),true);
 assert.equal(paint(f,{...f,stale:true},10000,20000),true);
 assert.equal(paint(f,f,10000,40000),true);
 assert.equal(paint(f,f,undefined,20000),true);
 assert.match(ranking,/function connectLive\(\)\{\s*if\(!enhancedChecked230\|\|enhancedMode/);
 assert.match(ranking,/async function loadRanking\(force=false,only=null\)\{\s*if\(!enhancedChecked230\|\|enhancedMode/);
 assert.match(ranking,/tickDurations\(\);if\(!enhancedChecked230\|\|enhancedMode\)/);
 assert.match(ranking,/catch\(e\)\{if\(!enhancedMode\)\{const previous=rankPrevious/);
 assert.match(ranking,/const data=await res.json\(\);if\(enhancedMode\)return;if\(previous/);
 assert.match(home,/giftNewsNext180=Date.now\(\)\+30000/);
 assert.match(home,/setInterval\(gnPoll180,30000\)/);
 assert.match(ranking,/setInterval\(gnPoll180,rankMobileLight318\(\)\?30000:10000\)/);
 for(const html of [home,ranking])assert.ok(!html.includes("giftNewsNext180=0;gnPoll180();"));
 console.log('Server-first online/offline scenarios, late fallback guards, ticker polling and inline JS syntax passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
