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
// Reviewed Japanese descriptions keyed by immutable full commit IDs. Do not infer
// release status, expose internal branch names, or copy arbitrary English subjects.
const reviewedHistory934=Object.freeze({
 "130addcede1a5ea600846300471feb93c8b9c893": "Kickの視聴者推定に観測の進捗表示と照合済みコメント観測の補完を追加",
 "72e52d41f0ca1d21a2a5a502a9f0e4aa78ec8969": "許可されたHLS映像のH.264再生をChromeとChromiumの両方で検証",
 "c49f9d5f38b8736de24a98079a9cf950889e2482": "許可されたHLS用の静的ファイル検証・キャッシュ設定を改善",
 "a99652021f43e79b014e1de89136f7acbbe0e571": "許可されたニコ生映像URLの独自プレーヤーにHLS対応を追加",
 "3f5a1c3f5786118912cd82d526c60f13c091dbde": "許可済み映像の独自プレーヤーをニコ生選択画面に統合し、番組コメントと連携",
 "43b72af27f4d38e1aa8f15cd3e6b323cf5fd7b72": "ニコ生の視聴可否を自動確認し、許可された直接映像URL専用の独自プレーヤーを追加",
 "2b1ab91cfcd9fd2942920cb9a88bc153b39499a7": "自宅保存型の共有コメント（30分超再接続・通信量制御）と掲示板4カテゴリのWeb連携を追加",
 "fe9adbbbf1c82927dd23834225addad51b0174a4": "自宅ランキング復旧に伴い、トップ・ランキングの一時メンテナンス告知を非表示",
 "e3be6428bbce97acfa76126eb55886fd3baf629a": "自宅ランキングの安定版をv1.4.11へ切替（旧版配布ファイルを保持）",
 "3e31eb7262f88d9113d54da893f0a89cfdf92ad2": "KANACHINTVのKick公式LIVE一覧をページ分割取得に対応し、ランキング外も表示",
 "248d0dad07adbecca3a8f9d8193ec6a89e89884c": "自宅ランキングの保守予定をトップとランキングに表示",
 "62fbb938a20bd06be514cedba3abd0ec7d0f5fcd": "自宅版v1.4.11の検証済み配布ファイルを登録（安定版切替は別作業）",
 "6ee91db347c0764c32cd16530476a37d4396b49c": "KANACHINTVのニコ生LIVE取得に公式検索の予備経路を追加",
 "be233df6cfc53115e25a19a2228fb38f9d34b207": "公式ニサイチファミリア掲載12人に所属バッジを更新（配信履歴は保持）",
 "c86079a21fa0f39e39a4e8bc36deb9c53ad42cbf": "全対象Webページに共通著作権表記を追加し、重複表示を防止",
 "59122f296adb4060e61671541010988274c6cfed": "召喚獣ランキングに著作権表記を追加",
 "f024158181b2cb88cd95bdfd170852b0e755f726": "召喚獣ランキングの自動更新を改善",
 "1241377275a1be5d2e122a1e4b9e754a2c6b4c66": "召喚獣ランキングから配信者の公式プロフィールを開けるよう改善",
 "dc78eb007b1fde49983bb9698eb82d9b1aa0ae57": "自宅版v1.4.6へ召喚獣ランキングを反映",
 "136160014aff283e49ad8a638e1b2ecfcfd8d55f": "召喚獣の年間・月間ランキングと配信者プロフィールリンクを追加",
 "cc13798152b51be144c4abb86c1a8bbbeef9d8fc": "召喚獣の受取者・人気ランキングを横並びにし、表示負荷を軽減",
 "9046f163777026a231b62821cd0b5459cab678b0": "召喚獣の受取回数・累計pt・額面目安・人気順ランキングを追加",
 "4f0e89bd930700ada7da04f329e3afe28feb342c": "Cloudflare障害時に同じURLで自宅ランキングへ自動退避する機能を追加",
 "5914178eb0810472beead3654e11aed3d0f7bf55": "確認済みニコニコ召喚獣のギフト種類別・受取者ランキングを追加",
 "db6c88501e700ee8edecb784ecccf45ddee2b24a": "自宅版v1.4.5の新ランキングダッシュボードを正式配布",
 "a1df57de2456b7d08e7de70d5e1114f2b1916741": "自宅版v1.4.5の新ランキングダッシュボード配布候補を準備",
 "d239ef91df63b673e8d502f4b67cf2c4ac4e0b4e": "トップページに障害告知と直接の稼働状態表示を追加",
 "c83d6dae2525b33f9ef65bdf443934c3304faf8c": "ランキングに障害のお詫び・再発防止策を掲載",
 "422166e13889bcb33d18834adcbf843be0bf423d": "自宅版v1.4.4のPC用新ランキング連携候補を準備",
 "010385e0a55ee26e53637195e2529549c9de45b8": "Cloudflare無料枠対策として取得頻度を抑え、イベント終了後の告知を非表示",
 "f851d7cff140c7e0e8ea49dec1bb15ae75b7dc84": "ウォーキング地図のタイル障害対策と施設・進行表示を改善",
 "7f40666d33a60a87317298f4f429767d328b7eeb": "配信コメントのON/OFF表示と取得制限時の待機カウントを改善",
 "01b422663f486068ab062dd6822f7c9ae4c89329": "多窓のタップ操作・コンパクト速報表示を回帰検証",
 "bd1a457a6ac93249e08f7c3a9d4eb06a06e7e816": "多窓を映像中心にし、個別操作をタップ時だけ表示",
 "6a95f947a062034dd4f16eb7ea76384478fa728f": "ウォーキング多窓のコメント取得と表示を独立化"
});
// Limited public vocabulary for future English-only entries. This is only a topic
// hint, not a verified description; new release commits should add reviewed text.
function topicHint934(text){
 const topics=[[/summon|gift/i,'ギフト・召喚獣'],[/ranking|rankings/i,'ランキング'],[/\b(nico|niconico)\b/i,'ニコニコ'],[/\bkick\b/i,'Kick'],[/KANACHINTV|watch|player|live directory/i,'KANACHINTV'],[/board|forum/i,'掲示板'],[/comment|chat/i,'コメント'],[/maintenance|incident|outage/i,'保守・障害対応'],[/copyright/i,'著作権表示'],[/walking|map/i,'イベント・地図'],[/weather|earthquake/i,'天気・地震'],[/history|changelog/i,'更新履歴']];
 return topics.filter(([re])=>re.test(text)).map(([,label])=>label).slice(0,3).join('・');
}
function japaneseSubject415(subject,pr,sha){
 const text=String(subject).replace(/\s*\(#\d{1,8}\)$/,'').trim();
 if(sha&&Object.hasOwn(reviewedHistory934,sha))return reviewedHistory934[sha];
 // This reviewed PR's merge SHA is assigned after review; its exact GitHub merge
 // subject is stable. Keep the links as before (commit link for a merge commit).
 if(/^Merge pull request #934 from kanenao\/development-history-reviewed-details-20270103$/.test(text))return '開発更新履歴に直近31件の具体的な日本語説明を追加';
 if(pr&&subjects415[pr])return subjects415[pr];
 if(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(text))return text;
 const topic=topicHint934(text);
 return (topic?topic+'関連の変更：':'')+'日本語の個別説明は未収録（詳細は'+(pr?'PR':'コミット')+'を参照）';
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
  rows.push('<li data-development-sha="'+sha+'"><time datetime="'+escape(at)+'">'+formatDate(at)+'</time> <a href="'+href+'" target="_blank" rel="noopener noreferrer">'+label+'</a><span>'+escape(japaneseSubject415(subject,pr?.[1],sha))+'</span></li>');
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
