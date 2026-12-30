// Candidate only: no public endpoint, cron or media access. This consumes the existing
// same-slot verified wire state, never source bodies or inaccessible recordings.
import {validateEditorialComment551} from './editorial-references-551.mjs';
const M=60000, n=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const labels={hello:'あいさつ',cheer:'応援',laugh:'笑い',question:'質問',thanks:'感謝'};
const scenes={map:'ゲーム内の地図',battle:'ゲームの対戦画面',score:'スコアボード',menu:'ゲームの選択画面',pan:'調理器具と食材',dish:'器に盛られた料理',drawing:'イラストの作業画面',craft:'手元と工作の道具',instrument:'楽器',stage:'ステージ',pet:'犬や猫',slide:'説明用スライド',code:'プログラムの編集画面',board:'盤面と駒',sports:'競技場やコート',chart:'グラフや表'};
const time=x=>new Date(x+9*3600000).toISOString().slice(11,16)+' JST';
export function commentSample804(rows,from,to){
 if(!Array.isArray(rows))return [];
 const exact=new Set(),duplicates=new Map();
 return rows.filter(r=>n(r?.at,from,to)&&typeof r.body==='string'&&r.body.length<=64)
  .map(r=>({at:r.at,body:r.body.normalize('NFKC').trim()})).filter(r=>{
   if(!r.body)return false;
   const k=r.at+'|'+r.body,c=duplicates.get(r.body)||0;
   if(exact.has(k)||c>=3)return false;
   exact.add(k);duplicates.set(r.body,c+1);return true;
  }).sort((a,b)=>a.at-b.at).slice(-30);
}
export function qualityPreview804(rows,now){
 const result={at:now,mode:'offline-quality-preview',coverage:{observed:0,excluded:0,awaitingEvidence:0,article:0,paper:0,breaking:0,numericOnly:0},articles:[],papers:[],breaking:[]};
 for(const r of rows){
  if(!n(r?.at,Math.max(r.start,now-7*M),now+5000))continue;
  result.coverage.observed++;
  if(!r.permitted||r.simple){result.coverage.excluded++;continue;}
  const start=Math.max(r.start,r.titleChangedAt||0);
  const seen=r.seen;
  const image=seen?.source==='still'&&seen.verified===true&&seen.frameKind==='official-live-thumbnail'&&n(seen.at,Math.max(start,now-6*M),now)&&Object.hasOwn(scenes,seen.scene)?seen:null;
  const comment=validateEditorialComment551(r.comment,now);
  const c=comment?.p===r.p&&comment.id===r.id&&comment.start===r.start&&comment.from>=start&&Object.keys(comment.counts).length?comment:null;
  const imageText=image?time(image.at)+'の公式保存静止画に'+scenes[image.scene]+'が表示されています。':'';
  const chatText=c?time(c.from)+'〜'+time(c.to)+'の匿名公開コメント取得分'+c.n+'件：'+Object.entries(c.counts).map(([k,v])=>labels[k]+' '+v+'件').join('、')+'。':'';
  const detail=r.detail||{};
  const numeric=detail.significant===true&&n(detail.from,Math.max(start,r.at-10*M),r.at-M)&&typeof detail.main==='string'&&/^(?:コメント|ギフト|ニコニ広告|来場者|同時視聴者|KICKs|ギフトサブスク)が[0-9,]+(?:件|pt|人|KICKs)(?:増加|減少)$/.test(detail.main)?time(detail.from)+'〜'+time(r.at)+'に'+detail.main+'しました。':'';
  const base={p:r.p,id:r.id,start:r.start,sig:r.sig,at:r.at,scope:'公開静止画・匿名コメント集計の範囲。映像・音声・因果関係は未確認。',evidence:{imageAt:image?.at||null,commentFrom:c?.from||null,commentTo:c?.to||null,commentCount:c?.n||0,commentSource:c?.source||null,imageSource:image?.frameKind||null,numericFrom:numeric?detail.from:null,numericTo:numeric?r.at:null}};
  if(image||c){
    result.articles.push({...base,heading:image?'公式静止画で確認：'+scenes[image.scene]:'公開コメントの反応を集計：'+Object.keys(c.counts).map(k=>labels[k]).join('・'),body:[imageText,chatText,numeric].filter(Boolean).join('\n')});
  }else result.coverage.awaitingEvidence++;
  // A newspaper edition requires two independently observed kinds of material.
  if((image&&c)||((image||c)&&numeric)){
   result.papers.push({...base,heading:'番組観測まとめ',body:['【取材資料】',imageText,chatText,'【公開数値の変化】',numeric||'比較可能な変化は未確認','【資料の範囲】',base.scope].filter(Boolean).join('\n')});
  }
  // A numeric-only change is explicitly a metric bulletin, not a content article.
  const freshComment=c&&r.commentNew&&now-c.at<3*M;
  if(numeric||freshComment||image&&now-image.at<3*M){
   const freshImage=image&&now-image.at<3*M;
   const only=!!numeric&&!freshImage&&!freshComment;
   result.breaking.push({...base,heading:only?'公開数値の変化速報':'新着の公開観測速報',body:[numeric,freshComment?chatText:'',freshImage?imageText:''].filter(Boolean).join('\n'),numericOnly:only});
   if(only)result.coverage.numericOnly++;
  }
 }
 for(const [k,v] of [['article','articles'],['paper','papers'],['breaking','breaking']])result.coverage[k]=result[v].length;
 return result;
}
