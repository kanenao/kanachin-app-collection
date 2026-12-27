// Official read-only NDGR state messages, no media playback, no viewer chat collection.
// Wire schema: n-air-app/nicolive-comment-protobuf (state=4, enquete=2, Choice.per_mille=3).
import {messageServer} from './report-comments.mjs';
import {FESTIVAL_WATCH416,FESTIVAL_END416} from './nico-festival-results-416.mjs';
export const SEED430=Date.parse('2026-12-27T12:33:59+09:00');
const ANCHOR430=Date.parse('2026-12-27T12:32:45.473+09:00'),D=16000;
const str=b=>b instanceof Uint8Array?new TextDecoder().decode(b):'',ms=(fields,b)=>{if(!(b instanceof Uint8Array))return NaN;const x=fields(b);return Number(x.get(1))*1000+Math.floor(Number(x.get(2)||0)/1e6);};
export function decodeFestivalPoll430(chunk,fields){
 try{if(!chunk.has(4)||!chunk.has(1))return null;const raw=fields(chunk.get(4)).get(2);if(!raw)return null;const choices=[],p=fields(raw,2,b=>{const c=fields(b);choices.push({name:str(c.get(1)).normalize('NFKC').trim(),perMille:c.has(3)?Number(c.get(3)):null});});const status=Number(p.get(3)||0);if(![1,2].includes(status)||choices.length!==2)return null;
 const question=str(p.get(1)).normalize('NFKC').trim(),m=/^(?:第\s*(\d{1,2})\s*回戦\s*[:：]?\s*)?どちらの歌唱が良かったですか[?？]?$/.exec(question);if(!m)return null;
 const red=choices.find(x=>/^紅組(?:\s*\((?:先攻|後攻)\))?$/.test(x.name)),white=choices.find(x=>/^白組(?:\s*\((?:先攻|後攻)\))?$/.test(x.name));if(!red||!white)return null;const at=ms(fields,fields(chunk.get(1)).get(2)),round=m[1]?Number(m[1]):null;if(!Number.isFinite(at)||round!==null&&(round<1||round>25))return null;
 if(status===1)return {kind:'open',at,round};
 if(!Number.isSafeInteger(red.perMille)||!Number.isSafeInteger(white.perMille)||red.perMille<0||white.perMille<0||red.perMille+white.perMille!==1000)return null;
 return {kind:'result',at,round,redPercent:red.perMille/10,whitePercent:white.perMille/10,winner:red.perMille===white.perMille?'draw':red.perMille>white.perMille?'red':'white'};
 }catch{return null;}
}
// Awards use the same official poll state but never advance the song-contest round counter.
const AWARD_START461=Date.parse('2026-12-27T15:30:00+09:00'),AWARD_END461=Date.parse('2026-12-27T16:31:00+09:00');
export function decodeAwardPoll461(chunk,fields){
 try{if(!chunk.has(4)||!chunk.has(1))return null;const raw=fields(chunk.get(4)).get(2);if(!raw)return null;const at=ms(fields,fields(chunk.get(1)).get(2));if(!Number.isFinite(at)||at<AWARD_START461||at>=AWARD_END461)return null;const options=[],p=fields(raw,2,b=>{const c=fields(b);options.push({name:str(c.get(1)).trim().slice(0,180),perMille:c.has(3)?Number(c.get(3)):null});});const status=Number(p.get(3)||0),question=str(p.get(1)).trim().slice(0,200),names=new Set(options.map(x=>x.name.normalize('NFKC')));
 if(![1,2].includes(status)||!question||options.length<2||options.length>12||names.size!==options.length||options.some(x=>!x.name||/[\x00-\x1f\x7f]/.test(x.name))||/どちらの歌唱が良かった/.test(question)||names.has('紅組')&&names.has('白組'))return null;
 const isPlanning=/優秀企画賞|最優秀企画|最も優れた企画|一番良かった企画|一番よかった企画|どの企画が|どの企画に/.test(question);
 if(status===1)return {kind:'award-open',at,question,isPlanning,choices:options.map(x=>({name:x.name}))};
 if(options.some(x=>!Number.isSafeInteger(x.perMille)||x.perMille<0||x.perMille>1000)||Math.abs(options.reduce((n,x)=>n+x.perMille,0)-1000)>options.length)return null;
 const max=Math.max(...options.map(x=>x.perMille)),top=options.filter(x=>x.perMille===max).map(x=>x.name);return {kind:'award-result',at,question,isPlanning,choices:options.map(x=>({name:x.name,percent:x.perMille/10})),top,source:FESTIVAL_WATCH416};
 }catch{return null;}
}
function mergeAwardPoll461(p,e){if(e.kind==='award-open'){if(e.at>(p.awardPolls||[]).at(-1)?.at||!(p.awardPolls||[]).length)if(e.at>=(p.awardPollOpen?.at||0))p.awardPollOpen=e;return;}if(e.kind!=='award-result')return;const rows=[...(p.awardPolls||[])];const k=q=>q.question+'|'+q.choices.map(x=>x.name+':'+x.percent).join('|');if(!rows.some(r=>k(r)===k(e)))rows.push(e);p.awardPolls=rows.sort((a,b)=>a.at-b.at).slice(-12);if(p.awardPollOpen?.at<=e.at)p.awardPollOpen=null;}
const points=r=>r<=15?1:r<25?2:6;
export function initialPoll430(){return {cursor:SEED430,lastRound:2,lastResultAt:ANCHOR430,open:null,blocked:false,rounds:[],awardPolls:[],awardPollOpen:null,pending:null,pendingHistory:[],lastAttempt:0,status:'waiting'};}
export function advanceFestivalPoll430(prior,segments,known,now){
 const p={...initialPoll430(),...prior,rounds:[...(prior?.rounds||[])],pendingHistory:[...(prior?.pendingHistory||[])],awardPolls:[...(prior?.awardPolls||[])]},seen=new Map(p.rounds.map(x=>[x.round,x]));let cursor=p.cursor;
 const staticRounds=(Array.isArray(known)?known:[]).filter(x=>Number.isInteger(x?.round));
 const knownRound=n=>staticRounds.find(x=>x.round===n);
 for(const seg of [...segments].sort((a,b)=>a.start-b.start)){if(!seg.complete||seg.end<=cursor||seg.start>cursor+1||seg.end>now)continue;
  for(const e of [...seg.events].sort((a,b)=>a.at-b.at)){if(e.at<=cursor||e.at>seg.end||e.at<seg.start)continue;if(e.kind==='award-open'||e.kind==='award-result'){mergeAwardPoll461(p,e);continue;}if(e.kind==='open'){p.open=e;continue;}if(e.kind!=='result'||e.at<=p.lastResultAt)continue;
   const exact=staticRounds.filter(r=>r.redPercent===e.redPercent&&r.whitePercent===e.whitePercent&&Math.abs(Date.parse(r.confirmedAt)-e.at)<=120000);
   if(exact.length===1){p.lastRound=exact[0].round;p.lastResultAt=e.at;p.blocked=false;p.pending=null;p.open=null;continue;}
   const explicit=e.round||p.open?.round||null,hasOpen=!!p.open&&p.open.at<e.at;
   const next=explicit||(!p.blocked&&hasOpen&&e.winner!=='draw'?p.lastRound+1:null);
   if(next&&next>=1&&next<=25&&e.winner!=='draw'&&!knownRound(next)&&!seen.has(next)){const row={round:next,winner:e.winner,points:points(next),redPercent:e.redPercent,whitePercent:e.whitePercent,sourceKind:'official-poll-state',source:FESTIVAL_WATCH416,confirmedAt:e.at};seen.set(next,row);p.lastRound=next;p.lastResultAt=e.at;p.pending=null;p.blocked=false;}
   else if(next&&knownRound(next)&&knownRound(next).winner===e.winner&&knownRound(next).redPercent===e.redPercent&&knownRound(next).whitePercent===e.whitePercent){p.lastRound=next;p.lastResultAt=e.at;p.pending=null;p.blocked=false;}
   else{p.pending={redPercent:e.redPercent,whitePercent:e.whitePercent,at:e.at,winner:e.winner};p.pendingHistory=[...new Map([...p.pendingHistory,p.pending].map(x=>[x.at,x])).values()].slice(-25);p.lastResultAt=e.at;p.blocked=true;}p.open=null;
  }cursor=Math.max(cursor,seg.end);
 }
 p.cursor=cursor;p.rounds=[...seen.values()].slice(0,25);p.lastAttempt=now;p.status=cursor>(prior?.cursor??SEED430)?'ok':'waiting';return p;
}
export async function readFestivalSegment430(io,seg,signal){let flushed=false,states=0,finished=false;const events=[];try{for await(const chunk of io.activityFrames(seg.url,signal)){if(chunk.has(4)){states++;const e=decodeFestivalPoll430(chunk,io.activityFields)||decodeAwardPoll461(chunk,io.activityFields);if(e)events.push(e);}if(chunk.has(5)&&Number(chunk.get(5))===0)flushed=true;}finished=true;}catch{}return {...seg,events,complete:flushed&&states>0&&finished};}
export function reanchorFestivalPoll435(prior,known,now){
 let p={...initialPoll430(),...prior};
 const anchor=(known||[]).filter(r=>r.sourceKind==='official-poll-state'&&r.round>p.lastRound&&Number.isFinite(Date.parse(r.confirmedAt))).sort((a,b)=>b.round-a.round)[0];
 if(anchor){const at=Date.parse(anchor.confirmedAt);
   // An old confirmation can update the score, but must not discard current coverage or later captured votes.
   const verifiedThrough=Date.parse(anchor.verifiedThrough),checkpoint=Number.isFinite(verifiedThrough)&&verifiedThrough>=at&&verifiedThrough-at<12*60000&&p.cursor>=verifiedThrough&&now-verifiedThrough<12*60000;
   const matching=p.pending?.at===at?p.pending:(p.rounds||[]).find(r=>r.confirmedAt===at&&r.redPercent===anchor.redPercent&&r.whitePercent===anchor.whitePercent);const matchedLive=p.lastResultAt===at&&matching?.redPercent===anchor.redPercent&&matching?.whitePercent===anchor.whitePercent&&p.cursor>=at&&now-p.cursor<120000&&(p.cursor-at<12*60000||checkpoint);
   if(matchedLive)p={...p,lastRound:anchor.round,blocked:false,pending:null,rounds:(p.rounds||[]).filter(row=>!(known||[]).some(r=>r.sourceKind==='official-poll-state'&&r.round!==row.round&&Date.parse(r.confirmedAt)===row.confirmedAt&&r.redPercent===row.redPercent&&r.whitePercent===row.whitePercent))};
   else if(now-at>12*60000&&p.cursor>at)p={...p,lastRound:anchor.round,lastResultAt:Math.max(p.lastResultAt,at),blocked:true};
   else p={...p,lastRound:anchor.round,lastResultAt:at,cursor:at,open:null,pending:null,blocked:false};
 }
 // A verified snapshot of the same completed round may resume an already-anchored
 // cursor that cannot cross an old segment boundary. Never discard a newer vote.
 const same=(known||[]).find(r=>r.round===p.lastRound&&r.sourceKind==='official-poll-state'&&Number.isFinite(Date.parse(r.verifiedThrough)));
 if(same){const at=Date.parse(same.confirmedAt),checkpoint=Date.parse(same.verifiedThrough),verified=Number.isFinite(at)&&checkpoint>=at&&checkpoint-at<12*60000&&checkpoint<=now&&now-checkpoint<12*60000;
 if(verified&&p.lastResultAt===at&&!p.pending&&!p.open&&(p.cursor<checkpoint||p.blocked))p={...p,cursor:checkpoint,blocked:false,open:null};}
 if(now-p.cursor>12*60000)p={...p,cursor:now-96000,blocked:true,open:null};
 return p;
}
export async function scanFestivalPoll430(io,prior,known,now=Date.now()){
 let p={...initialPoll430(),...prior};if(now>FESTIVAL_END416+60000)return p;
 p=reanchorFestivalPoll435(p,known,now);
 const target=Math.min(now-20000,p.cursor+96000);if(target<=p.cursor)return {...p,lastAttempt:now};
 const signal=AbortSignal.timeout(24000),detail=io.publicNicoDetail(await io.fetchBounded(FESTIVAL_WATCH416,{headers:{accept:'text/html'}},1600000),'lv351700250');if(!detail?.statisticsEndpoint)throw Error('public message session unavailable');
 const view=await messageServer(io,detail.statisticsEndpoint,signal),fields=io.activityFields,segments=new Map(),snapshots=new Map();
 const ats=[...new Set([p.cursor+16000,p.cursor+64000].filter(t=>t<=target+16000).concat(now-30000))];
 await Promise.allSettled(ats.map(async at=>{const u=new URL(view.href);u.searchParams.set('at',String(Math.floor(at/1000)));for await(const e of io.activityFrames(u,AbortSignal.any([signal,AbortSignal.timeout(4500)]))){if(e.has(2)){const back=fields(e.get(2)),snap=back.get(3),at=ms(fields,back.get(1));if(snap&&Number.isFinite(at)){const url=io.activityFeedUrl(str(fields(snap).get(1)));if(url)snapshots.set(at,url);}}for(const tag of [1,3])if(e.has(tag)){const seg=fields(e.get(tag)),url=io.activityFeedUrl(str(seg.get(3))),start=ms(fields,seg.get(1)),end=ms(fields,seg.get(2));if(url&&Number.isFinite(start)&&Number.isFinite(end)&&end>p.cursor&&(start<=target||start>=now-100000)&&end<=now-2000)segments.set(start,{url,start,end});}if(e.has(4))break;}}));
 const all=[...segments.values()].sort((a,b)=>a.start-b.start),head=all.filter(x=>x.start>=now-100000).slice(-3),candidates=[...new Map([...all.slice(0,5),...head].map(x=>[x.start,x])).values()],complete=[];
 for(let i=0;i<candidates.length&&!signal.aborted;i+=2){await Promise.allSettled(candidates.slice(i,i+2).map(async seg=>{complete.push(await readFestivalSegment430(io,seg,AbortSignal.any([signal,AbortSignal.timeout(6500)])));}));}
 const next=advanceFestivalPoll430(p,complete,known,now);const snapEvents=[];if(!signal.aborted){for(const [at,url] of [...snapshots.entries()].sort((a,b)=>b[0]-a[0]).slice(0,2)){try{for await(const c of io.activityFrames(url,AbortSignal.any([signal,AbortSignal.timeout(4000)]))){const e=decodeFestivalPoll430(c,fields)||decodeAwardPoll461(c,fields);if(e&&e.at<=at+1000){if(e.kind==='award-open'||e.kind==='award-result')mergeAwardPoll461(next,e);else if(e.kind==='result')snapEvents.push(e);}}}catch{}}}for(const seg of complete.filter(x=>x.complete))for(const e of seg.events||[])if(e.kind==='award-open'||e.kind==='award-result')mergeAwardPoll461(next,e);const unassigned=[...complete.filter(x=>x.complete&&x.end>next.cursor).flatMap(x=>x.events),...snapEvents].filter(e=>e.kind==='result'&&e.at>next.lastResultAt).sort((a,b)=>b.at-a.at)[0];if(unassigned){const row={redPercent:unassigned.redPercent,whitePercent:unassigned.whitePercent,at:unassigned.at,winner:unassigned.winner};next.pendingHistory=[...new Map([...(next.pendingHistory||[]),row].map(x=>[x.at,x])).values()].slice(-25);if(!next.pending||unassigned.at>next.pending.at)next.pending=row;}return next;
}

// Persisted directly from official NDGR state.Enquete result, complete segment at 15:51:46.205 JST.
export const OFFICIAL_AWARD_POLLS462=Object.freeze([{kind:'award-result',at:Date.parse('2026-12-27T15:51:46.205+09:00'),question:'ニコニコ生放送アワード2026「最優秀企画賞」は?',isPlanning:true,choices:[{"name":"アフランメイド2026","percent":12.1},{"name":"きりふぇす","percent":0.6},{"name":"ゲテモノ料理対決","percent":3},{"name":"ゲーム部主催 生主BBQ","percent":6.6},{"name":"紅白ピザ枠合戦","percent":3.2},{"name":"ニコ生無人島サバイバル生活","percent":14.6},{"name":"ニコニコドッジボール","percent":22.8},{"name":"偽歌枠2026夏","percent":2.4},{"name":"tako おまる まめ。のバンジーコラボ","percent":34.7}],top:["tako おまる まめ。のバンジーコラボ"],source:FESTIVAL_WATCH416}]);
export function officialAwardPollResults462(poll){const rows=new Map();for(const r of [...(Array.isArray(poll?.awardPolls)?poll.awardPolls:[]),...OFFICIAL_AWARD_POLLS462]){if(!r||typeof r.question!=='string'||!Array.isArray(r.choices))continue;const key=r.question.normalize('NFKC')+'|'+r.choices.map(x=>x.name.normalize('NFKC').trim()+':'+x.percent).join('|');rows.set(key,r);}return [...rows.values()].sort((a,b)=>a.at-b.at).slice(-12);}
