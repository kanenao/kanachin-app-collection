'use strict';
// Runs only in the deployment checkout. No ranking-server queries or runtime calls.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const marker=/<!-- DEVELOPMENT_AUTO_START -->[\s\S]*?<!-- DEVELOPMENT_AUTO_END -->/;
const base='https://github.com/kanenao/kanachin-app-collection/';
const boundary401='28cd5baa0bff8981d677adb2f83f3029fa953fb8';
const paths401=['rankings','worker.js','live-ranking-updates/manifest.json','tools','tests','docs','wrangler.jsonc','.github/workflows'];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function formatDate(value){
 const date=new Date(value);
 if(!Number.isFinite(date.getTime())) return '';
 const jst=new Date(date.getTime()+9*3600000).toISOString().slice(0,16).replace('T',' ');
 return jst.replaceAll('-','/');
}
// Public history is written in Japanese. Keep exact PR/commit links and timestamps;
// unfamiliar English-only subjects are explicitly referred to their original record.
const subjects415=Object.freeze({
 404:'アワードの公式視聴リンクと紅白歌枠合戦2026セットリストを公開',
 405:'ニコニコ配信カードに紅白歌枠合戦の出演組・対戦番号を表示',
 406:'ニサイチファミリアの確認済みチーム・役割を配信カードに表示',
 407:'Kickのチーム別ランキング切替タグを追加',
 408:'ニコニコ電子番組表・比較用サムネイル・順位変動・左メニューを改善',
 409:'一覧比較の縦横4表示形式と左右独立スクロールを改善',
 410:'取得不可・真っ暗な配信サムネイルを公式画像で復旧',
 411:'紅白出演者の公式ユーザーリンクとリスナーランキング取得遅延を修正',
 412:'アワード特設・紅白出演者アイコン・ニコニコギフト図鑑を公開',
 413:'アワード・紅白合同特設とギフト図鑑の制作者名・50音順を追加',
 414:'リスナーギフトランキングの更新短縮・公式確認済み制作者名を追加'
});
function japaneseSubject415(subject,pr){
 const text=String(subject).replace(/\s*\(#\d{1,8}\)$/,'').trim();
 if(pr&&subjects415[pr])return subjects415[pr];
 if(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(text))return text;
 return '開発の修正・更新（詳細は'+(pr?'PR':'コミット')+'を参照）';
}
function render(html,log,version,complete=true){
 if(!marker.test(html)) throw new Error('development history marker missing');
 // Ignore previously generated markup so rebuilding is idempotent.
 const saved=html.replace(marker,'');
 const archived=new Set([...saved.matchAll(/data-development-sha="([a-f0-9]{40})"/g)].map(m=>m[1]));
 const rows=[];
 for(const line of String(log).split(/\r?\n/)){
  const [sha,at,...parts]=line.split('\t');
  if(!/^[a-f0-9]{40}$/.test(sha)||archived.has(sha)||!formatDate(at))continue;
  const subject=parts.join(' ').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,300);
  if(!subject)continue;
  archived.add(sha);
  const pr=/\(#(\d{1,8})\)$/.exec(subject);
  const label=pr?'PR #'+pr[1]:sha.slice(0,7);
  const href=base+(pr?'pull/'+pr[1]:'commit/'+sha);
  rows.push('<li data-development-sha="'+sha+'"><time datetime="'+escape(at)+'">'+formatDate(at)+'</time> <a href="'+href+'" target="_blank" rel="noopener noreferrer">'+label+'</a><span>'+escape(japaneseSubject415(subject,pr?.[1]))+'</span></li>');
 }
 let rendered=html.replace(marker,'<!-- DEVELOPMENT_AUTO_START -->'+rows.join('\n')+'<!-- DEVELOPMENT_AUTO_END -->');
 if(/^\d+\.\d+\.\d+$/.test(version))rendered=rendered.replace(/(<b id="developmentStable397">)v\d+\.\d+\.\d+(<\/b>)/,'$1v'+version+'$2');
 const notice=complete?'':'一部のGit履歴を取得できませんでした。保存済みの履歴を表示しています。全開発履歴リンクから確認できます。';
 rendered=rendered.replace(/(<p id="developmentCoverage401"[^>]*?)\s*hidden(?=>)/,'$1').replace(/<p id="developmentCoverage401"[^>]*>[\s\S]*?<\/p>/,'<p id="developmentCoverage401" class="muted"'+(complete?' hidden':'')+'>'+notice+'</p>');
 return rendered;
}
function collectHistory401(directory=root,boundary=boundary401,fetchUrl=base.slice(0,-1)+'.git'){
 const git=(args,timeout=12000)=>execFileSync('git',args,{cwd:directory,encoding:'utf8',timeout,maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
 const reached=()=>{try{git(['merge-base','--is-ancestor',boundary,'HEAD']);return true;}catch{return false;}};
 const shallow=()=>{try{return git(['rev-parse','--is-shallow-repository']).trim()==='true';}catch{return false;}};
 let complete=reached();
 if(!complete&&shallow()){
  try{
   // Cloudflare's build checkout can be depth=1. Fetch only the deployed commit's ancestors
   // from the public repository; do not update the checked-out revision or fetch blob contents.
   const head=git(['rev-parse','HEAD']).trim();if(!/^[a-f0-9]{40}$/.test(head))throw Error('invalid build revision');
   git(['fetch','--deepen=128','--no-tags','--filter=blob:none',fetchUrl,head],45000);
   complete=reached();
   if(!complete&&shallow()){
    git(['fetch','--unshallow','--no-tags','--filter=blob:none',fetchUrl,head],90000);
    complete=reached();
   }
  }catch{console.warn('Gitの完全な履歴を取得できないため、取得可能な履歴を使用します。');}
 }
 const args=['log','--first-parent','--format=%H%x09%cI%x09%s'];
 // Exact commit boundary, not clock-based truncation. Include every matching revision.
 if(complete)args.push(boundary+'..HEAD');else args.push('--since=2026-12-26T08:46:46Z','HEAD');
 try{return {log:git([...args,'--',...paths401],30000),complete};}
 catch{return {log:'',complete:false};}
}
if(require.main===module){
 const file=path.join(root,'rankings/v23.html'),original=fs.readFileSync(file,'utf8');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'live-ranking-updates/manifest.json'),'utf8'));
 const {log,complete}=collectHistory401();
 if(!complete)console.warn('Development history is partial; static archive retained.');
 const updated=render(original,log,manifest.channel==='stable'?manifest.version:'',complete);
 if(updated!==original)fs.writeFileSync(file,updated);
 console.log('Development history prepared from checkout; stable '+manifest.version);
}
module.exports={render,collectHistory401,japaneseSubject415};
