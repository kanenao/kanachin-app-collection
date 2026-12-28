// Only reviewed, explicitly authorized local analysis summaries enter the public store.
const exact=(x,keys)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const idOK=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/:p==='kick'&&/^[a-z0-9_-]{1,40}$/.test(id));
const deny=/[\x00-\x1f\x7f<>「」『』【】"'@#:/\\A-Za-z0-9]|氏名|本名|住所|電話|連絡先|個人情報|アカウント|ユーザー名|勤務先|病気|治療|診断|妊娠|死亡|自殺|犯罪|逮捕|容疑|被害|借金|口座|投資|性的|宗教|選挙|児童|未成年|パスワード|認証キー|暗証番号|さん|ちゃん|君|氏|様|配信者|視聴者|男性|女性|本人|家族|友人|同僚|子供|子ども|母親|父親|彼女|彼氏|してください|しろ|歌詞|おそらく|たぶん|かもしれ|と思われ|と推測|ように見え|可能性|何らか|何かを/;
const generic=/^(?:ゲーム画面|トーク画面|屋外の風景|演奏|料理|制作画面|資料|イベント会場|スポーツ|動物)(?:が|を)?(?:映る|映っている|見える|表示されている|している|を確認した)$/;
export function localClaim530(v){
 if(typeof v!=='string')return '';
 const s=v.normalize('NFKC').trim().replace(/。+$/,'');
 return s.length>=8&&s.length<=60&&!deny.test(s)&&!generic.test(s)&&(s.match(/[一-龯ァ-ン]/g)||[]).length>=3?s:'';
}
const labels={cheer:'応援',laugh:'笑い',question:'質問',surprise:'驚き',hello:'あいさつ',advice:'提案',congratulate:'お祝い',thanks:'感謝',agree:'共感'};
function summarizeComments530(c,d){
 if(!c)return null;
 if(!exact(c,['source','n','from','to','counts'])||c.source!=='authorized-local-comments-v1'||!int(c.n,8,100)||!int(c.from,Math.max(d.start,d.to-45000),d.to)||!int(c.to,c.from,d.to)||!exact(c.counts,Object.keys(labels)))return false;
 const list=Object.entries(c.counts);if(!list.length||list.some(([k,v])=>!int(v,0,c.n)))return false;
 const ranked=list.filter(([,v])=>v>=3).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3);if(!ranked.length)return null;
 return {source:c.source,n:c.n,from:c.from,to:c.to,counts:Object.fromEntries(ranked),description:'許可済みコメントの取得分 '+c.n+'件中、'+ranked.map(([k,n])=>labels[k]+'表現 '+n+'件').join('、')+'。複数分類あり。投稿者・本文は保存せず、全視聴者の反応や映像との同時性は未確認です。'};
}
// The admin approves summaries, never media. Recheck the copy in both Worker and home store.
function reviewedEdition600(d,claims,comments){
 const e=d.edition600,limits={headline:28,flash:45,paper:64,article:86};
 if(!exact(e,[...Object.keys(limits),'focus','reaction','checked'])||e.checked!==true||
    !['video','audio'].includes(e.focus)||!claims[e.focus]||d.analysis.frames!==4||
    !['video','video-audio'].includes(d.materialKind)||d.commentSummary&&(!comments||comments.from<d.from))return null;
 const claim=claims[e.focus],copy={};
 for(const [k,max] of Object.entries(limits)){
  if(typeof e[k]!=='string')return null;
  const s=e[k].normalize('NFKC').trim().replace(/。+$/,'');
  if(s.length<8||s.length>max||deny.test(s)||generic.test(s)||/コメント|反響|話題沸騰|大盛り上がり|[\u202a-\u202e\u2066-\u2069]/u.test(s)||(s.match(/[一-龯ァ-ン]/g)||[]).length<3)return null;
  let anchored=false;
  for(let i=1;i<claim.length;i++){
   const pair=claim.slice(i-1,i+1);
   if(/[一-龯ァ-ン]/.test(pair)&&s.includes(pair)){anchored=true;break;}
  }
  if(!anchored)return null;
  copy[k]=s;
 }
 if(new Set(Object.values(copy)).size!==4)return null;
 const k=e.reaction;
 if(k!=='none'&&(typeof k!=='string'||!comments||!Object.hasOwn(comments.counts,k)))return null;
 const reactionText=k==='none'?'':'同じ時間帯のコメント '+comments.n+'件中、'+labels[k]+'表現 '+comments.counts[k]+'件（重複除外・取得分のみ）';
 return {...copy,focus:e.focus,checked:true,reactionText};
}
export function makeAuthorizedReport530(d,now=Date.now()){
 if(!exact(d,['schema','kind','p','id','start','from','to','materialKind','claims','analysis','commentSummary','edition600'])||d.schema!==1||d.kind!=='authorized-local-530'||!idOK(d.p,d.id)||!int(d.start,1,now)||!int(d.from,d.start,now)||!int(d.to,d.from,now)||now-d.to>=1800000||!['video','audio','video-audio','still-image'].includes(d.materialKind))return null;
 const still=d.materialKind==='still-image',span=still?0:24000;
 if(d.to-d.from!==span||!exact(d.claims,['video','audio','image'])||!exact(d.analysis,['model','whisper','frames','audioSeconds','speechSegments','doubleChecked']))return null;
 const a=d.analysis,modelOK=typeof a.model==='string'&&/^[a-zA-Z0-9_.:-]{1,48}$/.test(a.model);
 if(!modelOK||a.doubleChecked!==true||!int(a.frames,0,4)||!int(a.audioSeconds,0,24)||!int(a.speechSegments,0,40)||!['local-faster-whisper','none'].includes(a.whisper))return null;
 const claims={};for(const [k,v] of Object.entries(d.claims)){const text=localClaim530(v);if(!text)return null;claims[k]=text;}
 if(!Object.keys(claims).length)return null;
 if(still){if(Object.keys(claims).length!==1||!claims.image||a.frames!==1||a.audioSeconds||a.speechSegments||a.whisper!=='none')return null;}
 else{
  if(claims.image||claims.video&&(!['video','video-audio'].includes(d.materialKind)||a.frames!==4)||claims.audio&&(!['audio','video-audio'].includes(d.materialKind)||a.audioSeconds<23||a.speechSegments<1||a.whisper!=='local-faster-whisper'))return null;
 }
 const comments=summarizeComments530(d.commentSummary,d);if(comments===false)return null;
 const edition=Object.hasOwn(d,'edition600')?reviewedEdition600(d,claims,comments):null;
 if(!edition&&Object.hasOwn(d,'edition600'))return null;
 const coverage=Object.keys(claims),intervals=Object.fromEntries(coverage.map(k=>[k,{from:d.from,to:d.to}]));
 if(comments){coverage.push('comments');intervals.comments={from:comments.from,to:comments.to};}
 const first=claims.image||claims.audio||claims.video,prefix=claims.image?'静止画｜':claims.audio?'発話｜':'映像｜';
 const lines=[claims.image?'静止画1枚の観測（ローカルAIの照合）：'+claims.image+'。':claims.video?'映像4コマの観測（ローカルAIの照合）：'+claims.video+'。':'映像の具体内容は未取得。',claims.audio?'発話内容（文字起こしの間接要約・根拠再照合）：'+claims.audio+'。':'音声の具体内容は未取得。',comments?.description||'コメント本文の表現分析は未取得。','管理者が利用・掲載の権限と原稿を確認したローカル素材のみ使用。'+(still?'静止画1枚から動作の時間的推移は判断できません。':'24秒の観測断片であり、番組全体・発言の現実の真偽は未確認です。')];
 return {p:d.p,id:d.id,start:d.start,at:d.to,expires:d.to+1800000,approved:true,approvedAt:now,rightsVerified:true,mediaSource:'authorized-local-material-v1',materialKind530:d.materialKind,precision:still?'local-still-v1':'local-v2',sampleMs:span,frames:a.frames,model:'Whisper ＋ Ollama（自宅PC）',precisionSources:Object.keys(claims),coverage,intervals,localPartial:coverage.length<3,commentWindow:comments?'adjacent':undefined,analysis530:{model:a.model,whisper:a.whisper,frames:a.frames,audioSeconds:a.audioSeconds,speechSegments:a.speechSegments,doubleChecked:true},...(edition?{edition600:edition}:{}),headline:edition?.headline||prefix+first,news:edition?edition.flash+'。':lines.join(''),paper:lines.join('\n')};
}
