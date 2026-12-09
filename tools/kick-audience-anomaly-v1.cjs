'use strict';
// Experimental deterministic multi-signal screening. Not trained ML; no network I/O, public verdicts, or rank adjustments.
// Input: one fresh observation/minute; measured unique chatters in a 10-minute window; confirmed raid coverage; reviewed baseline.
function analyzeAudience({samples=[],baseline=[],context='unknown',raidCoverage=false}={}){
 const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?(b[(b.length-1)>>1]+b[b.length>>1])/2:null};
 const count=x=>Number.isSafeInteger(x)&&x>=0;
 const valid=x=>x&&Number.isSafeInteger(x.t)&&x.t>=0&&count(x.viewers)&&x.fresh===true&&x.held!==true;
 const none=(reason,coverage=0)=>({status:'insufficient',score:null,reason,coverage,signals:[],officialVerdict:false,viewersUnchanged:true});
 if(!Array.isArray(samples)||!Array.isArray(baseline))return none('invalid-input');
 const all=samples.slice(-720).filter(valid).sort((a,b)=>a.t-b.t);
 if(all.length<45)return none('need-45-fresh-minutes');
 const end=all.at(-1).t,first=end-59*60000,rows=all.filter(x=>x.t>=first),bucket=new Map();
 for(const x of rows){const k=Math.floor(x.t/60000);if(bucket.has(k)&&bucket.get(k).viewers!==x.viewers)return none('conflicting-minute');bucket.set(k,x);}
 const p=[...bucket.values()],coverage=p.length/60;
 if(p.length<48||p.at(-1).t-p[0].t<54*60000||p.some((x,i)=>i&&x.t-p[i-1].t>180000))return none('missing-observations',coverage);
 if(!raidCoverage||p.some(x=>x.raid===true||!count(x.raidIn)||x.raidIn>0))return none('raid-context-unavailable-or-present',coverage);
 if(context!=='ordinary')return none('context-needs-review',coverage);
 if(p.some(x=>!count(x.active10m)||x.chatFresh!==true))return none('missing-chat-coverage',coverage);
 const v=p.map(x=>x.viewers),a=p.map(x=>x.active10m),mv=median(v),ma=median(a);
 if(mv<40)return none('small-audience',coverage);
 const history=baseline.filter(x=>x&&x.reviewedNormal===true&&x.context==='ordinary'&&x.raidFree===true&&count(x.viewers)&&x.viewers>=10&&count(x.active10m)&&x.active10m>=3).slice(-30);
 if(history.length<7)return none('need-seven-reviewed-baselines',coverage);
 const bv=median(history.map(x=>x.viewers)),br=median(history.map(x=>x.active10m/x.viewers)),ratio=ma/mv;
 const expected=br*Math.sqrt(Math.min(1,bv/mv));
 const gap=mv>=2.5*bv&&ratio<expected*.38&&mv-bv>=60;
 const last=v.slice(-30),center=median(last),mad=median(last.map(x=>Math.abs(x-center)));
 const plateau=last.length>=26&&center>=mv*.8&&mad<=Math.max(1,center*.012)&&Math.max(...last)-Math.min(...last)<=Math.max(4,center*.055);
 let pulse=false,glitch=false;
 for(let i=3;i<p.length-5;i++){const prior=median(v.slice(i-3,i)),jump=v[i]-prior;if(prior<10||jump<Math.max(70,prior*.7))continue;if(v.slice(i,i+5).some(n=>n<prior+jump*.7))continue;if(v.slice(i+5,i+20).some(n=>Math.abs(n-prior)<=Math.max(5,prior*.12)))pulse=true;}
 for(let i=2;i<p.length-2;i++){const pre=median(v.slice(i-2,i));if(pre>=40&&v[i]<pre*.5&&v.slice(i+1,i+4).some(n=>Math.abs(n-pre)<=pre*.12))glitch=true;}
 if(glitch)return none('transient-count-drop',coverage);
 const signals=[];if(gap)signals.push('historical-chat-audience-gap');if(plateau)signals.push('sustained-viewer-plateau');if(pulse)signals.push('sustained-rise-and-return');
 const review=gap&&(plateau||pulse);
 return {status:review?'review':'no-multi-signal-anomaly',score:review?(plateau&&pulse?8:6):0,coverage,signals,officialVerdict:false,viewersUnchanged:true,model:'audience-anomaly-v1-experimental'};
}
function tests(){
 const h=Array.from({length:8},()=>({viewers:100,active10m:20,reviewedNormal:true,context:'ordinary',raidFree:true}));
 const make=(f,g)=>Array.from({length:60},(_,i)=>({t:1800000000000+i*60000,viewers:f(i),active10m:g(i),fresh:true,chatFresh:true,raidIn:0}));
 const run=(samples,extra={})=>analyzeAudience({samples,baseline:h,context:'ordinary',raidCoverage:true,...extra});
 const suspect=make(i=>i<15?100+i:400+i%3,()=>12);
 return {
 normal:run(make(i=>100+i%17,()=>20)).status==='no-multi-signal-anomaly',
 suspicious:run(suspect).status==='review',
 lowChatAlone:run(make(i=>100+i%17,()=>1)).status!=='review',
 quiet:run(suspect,{context:'sleep'}).status==='insufficient',
 raid:run(suspect.map((x,i)=>i===20?{...x,raidIn:300}:x)).status==='insufficient',
 noRaidCoverage:run(suspect,{raidCoverage:false}).status==='insufficient',
 missing:run(suspect.filter((_,i)=>i%2===0)).status==='insufficient',
 held:run(suspect.map(x=>({...x,held:true}))).status==='insufficient',
 chatMissing:run(suspect.map(x=>({...x,chatFresh:false}))).status==='insufficient',
 noBaseline:run(suspect,{baseline:[]}).status==='insufficient',
 transient:run(suspect.map((x,i)=>i===35?{...x,viewers:20}:x)).reason==='transient-count-drop',
 collab:run(suspect,{context:'collab'}).status==='insufficient',
 organicGrowth:run(make(i=>100+i*6, i=>20+i)).status!=='review',
 noChange:run(suspect).viewersUnchanged===true&&run(suspect).officialVerdict===false,
 borderline:run(make(i=>i<15?100+i:400+i%3,()=>18)).status!=='review'
 };
}
module.exports={analyzeAudience};
if(require.main===module){const assert=require('node:assert/strict');for(const [k,v] of Object.entries(tests()))assert.equal(v,true,k);console.log('15 audience anomaly fixture checks passed');}
