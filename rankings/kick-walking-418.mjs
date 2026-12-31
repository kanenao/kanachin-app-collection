// Organizer-announced progress of a public event. No route surveillance, location from images, or private data.
export const WALK_START418=Date.parse('2026-12-31T12:00:00+09:00');
export const WALK_END418=Date.parse('2027-01-02T00:00:00+09:00');
export const WALK_SOURCE418='https://x.com/kubotayokoyama/status/2133457929227653199';
export const WALK_CHANNEL418='https://kick.com/yokoyamamidori';
export const WALK_TEAM439='https://kickers.tokyo/news/122';
export const WALK_MAP439='https://www.google.com/maps/d/u/0/viewer?mid=1vevFvXzY5U4nRgMpe7zN_O9WgAtzjWU&ll=37.19729780652206%2C138.88204410000006&z=10';
export const WALK_ROUTE439=Object.freeze(['越後湯沢駅','六日町駅','小出駅','長岡駅']);
// Official organizer list: other participants are added only after an explicit public confirmation.
export const WALK_PARTICIPANTS439=Object.freeze([{name:'横山緑',slug:'yokoyamamidori',role:'主催',source:WALK_TEAM439}]);
// Physical event updates require an explicit public statement by the organizer or official team.
// A broadcast update records only verified public channel metadata, never physical progress.
// { stage: broadcast|started|walking|rest|arrived|finished|canceled|stopped, area: broad public municipality or null,
// summary: short verified event status, source: official post URL, reportedAt: ISO date,
// confirmedAt: timestamp of verification }. Never infer a precise live location or travel distance.
// The official public channel metadata confirmed this event-titled stream began at 11:46:20 JST.
// Confirmation is recorded to the minute (11:53); no physical departure or progress was confirmed.
export const WALK_UPDATES418=[{stage:'broadcast',area:null,summary:'横山緑の公式Kickチャンネルで企画名一致の配信開始を確認（11:46）。実際の出発時刻・進行状況は未確認。',source:WALK_CHANNEL418,reportedAt:'2026-12-31T11:46:20+09:00',confirmedAt:'2026-12-31T11:53:00+09:00'}];
const areas=new Set(['湯沢町','南魚沼市','魚沼市','小千谷市','長岡市','新潟県中越地域','新潟県内']);
const stages=new Set(['broadcast','started','walking','rest','arrived','finished','canceled','stopped']);
function validSource418(v){try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;if(['x.com','twitter.com'].includes(u.hostname)&&/^\/kubotayokoyama\/status\/\d+$/.test(u.pathname)||u.hostname==='kick.com'&&u.pathname==='/yokoyamamidori'||['kickers.tokyo','www.kickers.tokyo'].includes(u.hostname))return u.href;return null;}catch{return null;}}
function ts(v){return typeof v==='number'?v:Date.parse(v||'');}
const label={broadcast:'公式企画配信開始（出発・進行未確認）',started:'開始確認',walking:'移動中の公表',rest:'休憩の公表',arrived:'到着の公表',finished:'終了確認',canceled:'中止の公表',stopped:'中断の公表'};
// User-provided event-wide reference only: no precise place, arrival time or individual identity.
const WALK_REFERENCE_PROGRESS830=Object.freeze({kind:'checkpoint-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T13:46:00+09:00'),label:'塩沢方面の途中地点に到着'});
const WALK_REFERENCE_PASS839=Object.freeze({kind:'pass-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T14:30:00+09:00'),label:'南魚沼市方面で道の駅付近を通過'});
const WALK_REFERENCE_REST844=Object.freeze({kind:'rest-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T15:15:00+09:00'),label:'企画途中で休憩中'});
const WALK_REFERENCE_ROUTE_PASS848=Object.freeze({kind:"route-pass-reference",source:"user-provided-unverified",receivedAt:Date.parse("2026-12-31T15:39:00+09:00"),label:"南魚沼市方面の途中地点を通過"});
const WALK_REFERENCE_ROUTE_PASS852=Object.freeze({kind:'route-pass-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T15:58:00+09:00'),label:'南魚沼市方面の途中地点を通過'});
const WALK_REFERENCE_WIDE_REST856=Object.freeze({kind:'wide-rest-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T16:23:00+09:00'),label:'南魚沼市方面で企画休憩中'});
const WALK_REFERENCE_ROUTE_PASS866=Object.freeze({kind:'route-pass-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T17:37:00+09:00'),label:'南魚沼市方面の途中地点を通過'});
const WALK_REFERENCE_WIDE_REST868=Object.freeze({kind:'wide-rest-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T18:09:00+09:00'),label:'南魚沼市方面で企画休憩中'});
const WALK_REFERENCE_WIDE_REST870=Object.freeze({kind:'wide-rest-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T18:54:00+09:00'),label:'南魚沼市方面で企画休憩中'});
const WALK_REFERENCE_ROUTE_PASS876=Object.freeze({kind:'route-pass-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T19:36:00+09:00'),label:'南魚沼市方面の途中地点を通過'});
const WALK_REFERENCE_WIDE_REST879=Object.freeze({kind:'wide-rest-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T19:54:00+09:00'),label:'南魚沼市方面で企画休憩中'});
const WALK_REFERENCE_RESUME883=Object.freeze({kind:'resume-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T20:08:00+09:00'),label:'休憩終了・企画を再開'});
const WALK_REFERENCE_UPDATES839=Object.freeze([WALK_REFERENCE_RESUME883,WALK_REFERENCE_WIDE_REST879,WALK_REFERENCE_ROUTE_PASS876,WALK_REFERENCE_WIDE_REST870,WALK_REFERENCE_WIDE_REST868,WALK_REFERENCE_ROUTE_PASS866,WALK_REFERENCE_WIDE_REST856,WALK_REFERENCE_ROUTE_PASS852,WALK_REFERENCE_ROUTE_PASS848,WALK_REFERENCE_REST844,WALK_REFERENCE_PASS839,WALK_REFERENCE_PROGRESS830]);
// Aggregate distance displayed by the official public event page; not an inferred position.
const WALK_DISTANCE845=Object.freeze({kind:'official-event-distance-display',coveredTenths:113,totalTenths:759,plannedTenths:770,checkedAt:Date.parse('2026-12-31T15:23:00+09:00'),source:WALK_TEAM439});
// For explicitly provided event-wide cumulative distance only. Never infer it from a location.
const WALK_REFERENCE_DISTANCE854=Object.freeze({kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:138,totalTenths:770,plannedTenths:770,checkedAt:Date.parse('2026-12-31T16:12:00+09:00')});
const WALK_REFERENCE_DISTANCE856=Object.freeze({kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:157,totalTenths:770,plannedTenths:770,checkedAt:Date.parse('2026-12-31T16:23:00+09:00')});
const WALK_REFERENCE_DISTANCE860=Object.freeze({kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:159,totalTenths:770,plannedTenths:770,checkedAt:Date.parse('2026-12-31T16:37:00+09:00')});
const WALK_REFERENCE_DISTANCE866=Object.freeze({kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:190,totalTenths:770,plannedTenths:770,checkedAt:Date.parse('2026-12-31T17:37:00+09:00')});
const WALK_REFERENCE_DISTANCE868=Object.freeze({kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:213,totalTenths:770,plannedTenths:770,checkedAt:Date.parse('2026-12-31T18:09:00+09:00')});
const WALK_REFERENCE_DISTANCE870=Object.freeze({kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:233,totalTenths:770,plannedTenths:770,checkedAt:Date.parse('2026-12-31T18:54:00+09:00')});
const WALK_REFERENCE_DISTANCE876=Object.freeze({kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:260,totalTenths:770,plannedTenths:770,checkedAt:Date.parse('2026-12-31T19:36:00+09:00')});
const WALK_REFERENCE_DISTANCE879=Object.freeze({kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:283,totalTenths:770,plannedTenths:770,checkedAt:Date.parse('2026-12-31T19:54:00+09:00')});
const WALK_REFERENCE_DISTANCE_UPDATES856=Object.freeze([WALK_REFERENCE_DISTANCE879,WALK_REFERENCE_DISTANCE876,WALK_REFERENCE_DISTANCE870,WALK_REFERENCE_DISTANCE868,WALK_REFERENCE_DISTANCE866,WALK_REFERENCE_DISTANCE860,WALK_REFERENCE_DISTANCE856,WALK_REFERENCE_DISTANCE854]);
// Individual race-result report supplied by the site owner; not a confirmed official result or location.
const WALK_PARTICIPANT_REPORTS881=Object.freeze([Object.freeze({kind:'noda-retired-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T19:59:00+09:00'),label:'野田草履 リタイアとの情報（未確認）'})]);
// Owner supplied a screenshot of a third-party public post on 20:04; it reports a declaration, not an official result.
const NODA_REPORT_EVIDENCE882=Object.freeze({...WALK_PARTICIPANT_REPORTS881[0],kind:'noda-retired-post-reference',label:'野田草履 リタイア宣言（提供投稿）',evidenceKind:'provided-post-screenshot',evidenceAt:Date.parse('2026-12-31T20:04:00+09:00')});
// Only explicit organizer-published participant status/result records may be placed here.
const WALK_OFFICIAL_PARTICIPANT_RESULTS889=Object.freeze([]);
const WALK_PARTICIPANT_CORRECTIONS889=Object.freeze([]);
const DOJOU_REPORT887=Object.freeze({kind:'dojou-retired-reference',source:'user-provided-unverified',receivedAt:Date.parse('2026-12-31T20:48:00+09:00'),label:'ドジョウ リタイアとの情報（未確認）'});
export function walkingFeed418(now=Date.now(),updates=WALK_UPDATES418){
 const rows=[],seen=new Set();for(const r of Array.isArray(updates)?updates:[]){const source=validSource418(r?.source),reportedAt=ts(r?.reportedAt),confirmedAt=ts(r?.confirmedAt),stage=r?.stage,summary=typeof r?.summary==='string'?r.summary.trim():'';if(!source||!stages.has(stage)||stage==='broadcast'&&(source!==WALK_CHANNEL418||confirmedAt>now)||!Number.isFinite(reportedAt)||!Number.isFinite(confirmedAt)||reportedAt>now+30000||confirmedAt>now+30000||confirmedAt<reportedAt||reportedAt<Date.parse('2026-12-17T00:00:00+09:00')||!summary||summary.length>180||/[\x00-\x1f\x7f]/u.test(summary)||seen.has(source+'|'+reportedAt+'|'+stage))continue;seen.add(source+'|'+reportedAt+'|'+stage);rows.push({stage,label:label[stage],area:stage!=='broadcast'&&areas.has(r.area)?r.area:null,summary,source,reportedAt,confirmedAt});}
 rows.sort((a,b)=>b.reportedAt-a.reportedAt||b.confirmedAt-a.confirmedAt);const latest=rows[0]??null;let state=now<WALK_START418?'開催予定':now>=WALK_END418?'予定期間終了・公式結果未確認':'予定期間中・公式進行確認待ち';if(latest&&!(latest.stage==='broadcast'&&now>=WALK_END418))state=latest.label;
 const referenceUpdates=WALK_REFERENCE_UPDATES839.filter(r=>r.receivedAt<=now);
 return {status:'ok',title:'地獄の極寒ニートウォーキング',start:WALK_START418,end:WALK_END418,state,source:WALK_SOURCE418,channel:WALK_CHANNEL418,teamSource:WALK_TEAM439,map:null,route:WALK_ROUTE439,participants:WALK_PARTICIPANTS439,participantStatus:'その他の参加配信者は正式発表待ち',latest,updates:rows.slice(0,60),totalUpdates:rows.length,referenceProgress:referenceUpdates[0]??null,referenceUpdates,officialParticipantResults:WALK_OFFICIAL_PARTICIPANT_RESULTS889.filter(r=>r.confirmedAt<=now),participantCorrections:WALK_PARTICIPANT_CORRECTIONS889.filter(r=>r.receivedAt<=now),participantReports:[...(now>=DOJOU_REPORT887.receivedAt?[DOJOU_REPORT887]:[]),...(now>=NODA_REPORT_EVIDENCE882.evidenceAt?[NODA_REPORT_EVIDENCE882]:WALK_PARTICIPANT_REPORTS881.filter(r=>r.receivedAt<=now))],distanceUpdates:WALK_REFERENCE_DISTANCE_UPDATES856.filter(r=>r.checkedAt<=now),distanceProgress:WALK_REFERENCE_DISTANCE_UPDATES856.find(r=>r.checkedAt<=now)??(now>=WALK_DISTANCE845.checkedAt?WALK_DISTANCE845:null)};
}
