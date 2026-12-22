// Run once per distinct title/session, sharing results across the whole website.
// Persist topic codes only. AI never provides display text or destination URLs.
const anchors=[
 '雑談と日常のトーク、近況や悩み相談、質問に答える配信',
 'ゲーム実況、ゲームプレイ、対戦、大会、攻略やガチャ配信',
 '歌枠、歌ってみた、ライブ演奏、カラオケや音楽配信',
 '外配信、散歩、旅行、観光、ドライブや街歩きの中継',
 '食事、グルメ、料理を作って食べる、飲み会や晩酌',
 'お絵描き、イラスト、マンガ、手芸や創作の作業配信',
 'スポーツ観戦、野球、サッカー、試合中継や応援',
 'ニュース、政治、時事問題、社会情勢の解説や討論',
 '猫、犬、動物、ペットや水族館の定点観察',
 'アニメ、映画、動画の同時視聴や上映会',
 '勉強、講義、語学の学習、プログラミングや技術解説',
 '生放送、配信中、テスト、タイトルなし、未定、その他'
];
export function publicTitle(title){
 return typeof title==='string'?title.normalize('NFKC')
  .replace(/https?:\/\/\S+|\S+@\S+|@[\w.-]+|\d[0-9 -]{6,}\d/gi,' ')
  .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,72):'';
}
// Non-security change detector shared with the client. Session checks are separate.
export function titleStamp(title){
 let sig=0;
 for(const ch of title||'')sig=(Math.imul(sig,31)+ch.codePointAt(0))>>>0;
 return sig;
}
function unit(a){
 if(!a?.length||a.length>4096)return null;
 let ss=0;
 for(const v of a){if(!Number.isFinite(v))return null;ss+=v*v;}
 if(!(ss>0))return null;
 const size=Math.sqrt(ss);
 return Float32Array.from(a,v=>v/size);
}
function classify(v,centers){
 const scores=centers.map((c,i)=>{
  let n=0;for(let j=0;j<c.length;j++)n+=v[j]*c[j];
  return {i,n};
 }).sort((a,b)=>b.n-a.n);
 const top=scores[0];
 return top.i===anchors.length-1||top.n<0.47||top.n-scores[1].n<0.026?null:top.i;
}
export async function topicBatch(ai,items){
 const input=new Map();
 for(const row of items){
  const title=publicTitle(row.title);
  if(!title)continue;
  if(!input.has(title))input.set(title,[]);
  input.get(title).push(row);
 }
 if(!input.size)return [];
 const encode=async text=>{
  const result=await ai.run('@cf/baai/bge-m3',{text});
  if(!Array.isArray(result?.data)||result.data.length!==text.length)throw Error('embedding count');
  return result.data.map(unit);
 };
 const titles=[...input.keys()],out=[];
 const centers=await encode(anchors);
 if(centers.some(c=>!c||c.length!==centers[0]?.length))return [];
 let index=0;
 async function work(){
  while(index<titles.length){
   const names=titles.slice(index,index+16);index+=16;
   let vecs;try{vecs=await encode(names);}catch{continue;}
   for(const [i,v] of vecs.entries()){
    if(!v||v.length!==centers[0].length)continue;
    const genre=classify(v,centers);
    for(const {id,start,p,sig} of input.get(names[i]))out.push({id,start,p,sig,genre});
   }
  }
 }
 await Promise.all([work(),work()]);
 return out;
}
