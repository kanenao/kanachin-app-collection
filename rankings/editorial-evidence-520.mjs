// Public article eligibility: fail closed unless a separately provided, approved local-material
// workflow has documented the scope and the specific observation. Legacy stored articles stay intact.
export function publicEvidence520(r,now=Date.now()){
 if(r?.approved!==true||r?.mediaSource!=='authorized-local-material-v1'||r?.rightsVerified!==true||!['local-v2','local-still-v1'].includes(r?.precision)||!Number.isSafeInteger(r?.approvedAt)||!Number.isSafeInteger(r?.at)||r.approvedAt<r.at||r.approvedAt>now+5000||!Number.isSafeInteger(r.start)||r.start>r.at||!Number.isSafeInteger(r.expires)||r.expires<=now)return false;
 const texts=[r.headline,r.news,r.paper];
 if(texts.some((s,i)=>typeof s!=='string'||!s.trim()||s.length>(i===0?80:1000)||/[\x00-\x08\x0b-\x1f\x7f<>]|https?:\/\/|\S+@\S+|\d[0-9 -]{7,}\d/i.test(s)))return false;
 const headline=r.headline.normalize('NFKC').replace(/^(?:映像|発話|音声|静止画)\s*[|｜:]\s*/,'').trim();
 if(headline.length<8||/おそらく|たぶん|かもしれ|と思われ|と推測|ように見え|可能性|不明な何か|何らか|何かを|(?:ゲーム画面|トーク画面|演奏・歌唱の場面|屋外の風景|制作画面)(?:が|を)?(?:映る|映っている|見える|表示されている|確認した)[。！!]?$/u.test(headline))return false;
 const coverage=Array.isArray(r.coverage)?[...new Set(r.coverage)]:[],still=r.precision==='local-still-v1',allowed=still?['image','comments']:['video','audio','comments'];
 if(!coverage.length||coverage.some(k=>!allowed.includes(k))||!Array.isArray(r.precisionSources)||!r.precisionSources.some(k=>(still?['image']:['video','audio']).includes(k)&&coverage.includes(k)))return false;
 if(still&&(r.materialKind530!=='still-image'||r.sampleMs!==0||r.frames!==1||r.intervals?.image?.from!==r.at||r.intervals?.image?.to!==r.at))return false;
 return coverage.every(k=>{const t=r.intervals?.[k];return Number.isSafeInteger(t?.from)&&Number.isSafeInteger(t?.to)&&t.from>=r.start&&t.from<=t.to&&t.to<=r.at&&t.from>=r.at-(k==='comments'?45000:24000);});
}
