'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {render,japaneseSubject415}=require('../tools/build-development-history.cjs');
const html=fs.readFileSync('rankings/v23.html','utf8');
const manifest=JSON.parse(fs.readFileSync('live-ranking-updates/manifest.json','utf8'));
assert.match(html,/id="developmentHistory397"/);
assert.match(html,/PR #396<\/a><span>つりっくま12\/25/);
assert.match(html,/PR #395<\/a><span>公式イベント・累計支援ランキング/);
for(let version=194;version<=220;version++)assert.ok(html.includes('自宅版 v0.5.'+version+'</b>'),'missing release '+version);
const sha='a'.repeat(40),old='28cd5baa0bff8981d677adb2f83f3029fa953fb8';
const log=sha+'\t2026-12-26T09:30:00Z\t改善 <script> (#397)\n'+old+'\t2026-12-26T08:46:46Z\tDuplicate\n'+sha+'\t2026-12-26T09:30:00Z\tDuplicate';
assert.equal(japaneseSubject415('Accelerate listener gift ranking and retain verified gift authors (#414)','414'),'リスナーギフトランキングの更新短縮・公式確認済み制作者名を追加');
assert.match(japaneseSubject415('Future unknown fix (#999)','999'),/詳細はPRを参照/);
assert.equal(japaneseSubject415('Merge pull request #934 from kanenao/development-history-reviewed-details-20270103',null,'d'.repeat(40)),'開発更新履歴に直近31件の具体的な日本語説明を追加');
const reviewedRows=[
 {
  "sha": "3f5a1c3f5786118912cd82d526c60f13c091dbde",
  "subject": "KANACHINTV: integrate authorized Nico native player with selected-program comments",
  "summary": "許可済み映像の独自プレーヤーをニコ生選択画面に統合し、番組コメントと連携"
 },
 {
  "sha": "43b72af27f4d38e1aa8f15cd3e6b323cf5fd7b72",
  "subject": "KANACHINTV: auto-check Nico viewing and add authorized native media player",
  "summary": "ニコ生の視聴可否を自動確認し、許可された直接映像URL専用の独自プレーヤーを追加"
 },
 {
  "sha": "2b1ab91cfcd9fd2942920cb9a88bc153b39499a7",
  "subject": "Merge pull request #933 from kanenao/web-shared-chat-board-main-review-20270102",
  "summary": "自宅保存型の共有コメント（30分超再接続・通信量制御）と掲示板4カテゴリのWeb連携を追加"
 },
 {
  "sha": "fe9adbbbf1c82927dd23834225addad51b0174a4",
  "subject": "Merge pull request #932 from kanenao/maintenance-notice-close-20270102",
  "summary": "自宅ランキング復旧に伴い、トップ・ランキングの一時メンテナンス告知を非表示"
 },
 {
  "sha": "e3be6428bbce97acfa76126eb55886fd3baf629a",
  "subject": "Merge pull request #931 from kanenao/home-stable-1411-promotion-review-20270102",
  "summary": "自宅ランキングの安定版をv1.4.11へ切替（旧版配布ファイルを保持）"
 },
 {
  "sha": "3e31eb7262f88d9113d54da893f0a89cfdf92ad2",
  "subject": "Add paginated official Kick live directory to KANACHINTV",
  "summary": "KANACHINTVのKick公式LIVE一覧をページ分割取得に対応し、ランキング外も表示"
 },
 {
  "sha": "248d0dad07adbecca3a8f9d8193ec6a89e89884c",
  "subject": "Merge pull request #930 from kanenao/home-maintenance-notice-20270102",
  "summary": "自宅ランキングの保守予定をトップとランキングに表示"
 },
 {
  "sha": "62fbb938a20bd06be514cedba3abd0ec7d0f5fcd",
  "subject": "Merge pull request #929 from kanenao/home-release-material-1411-review-20270102",
  "summary": "自宅版v1.4.11の検証済み配布ファイルを登録（安定版切替は別作業）"
 },
 {
  "sha": "6ee91db347c0764c32cd16530476a37d4396b49c",
  "subject": "Fix KANACHINTV public Nico live discovery with official search fallback",
  "summary": "KANACHINTVのニコ生LIVE取得に公式検索の予備経路を追加"
 },
 {
  "sha": "be233df6cfc53115e25a19a2228fb38f9d34b207",
  "subject": "Merge pull request #926 from kanenao/familia-official-roster-20270102",
  "summary": "公式ニサイチファミリア掲載12人に所属バッジを更新（配信履歴は保持）"
 },
 {
  "sha": "c86079a21fa0f39e39a4e8bc36deb9c53ad42cbf",
  "subject": "Merge pull request #916 from kanenao/site-copyright-20270102",
  "summary": "全対象Webページに共通著作権表記を追加し、重複表示を防止"
 },
 {
  "sha": "59122f296adb4060e61671541010988274c6cfed",
  "subject": "Merge pull request #915 from kanenao/summon-copyright-915",
  "summary": "召喚獣ランキングに著作権表記を追加"
 },
 {
  "sha": "f024158181b2cb88cd95bdfd170852b0e755f726",
  "subject": "Merge pull request #914 from kanenao/summon-live-refresh-914",
  "summary": "召喚獣ランキングの自動更新を改善"
 },
 {
  "sha": "1241377275a1be5d2e122a1e4b9e754a2c6b4c66",
  "subject": "Merge pull request #913 from kanenao/summon-official-profile-913",
  "summary": "召喚獣ランキングから配信者の公式プロフィールを開けるよう改善"
 },
 {
  "sha": "dc78eb007b1fde49983bb9698eb82d9b1aa0ae57",
  "subject": "Merge pull request #912 from kanenao/activate-home-v146-summon-912",
  "summary": "自宅版v1.4.6へ召喚獣ランキングを反映"
 },
 {
  "sha": "136160014aff283e49ad8a638e1b2ecfcfd8d55f",
  "subject": "Merge pull request #911 from kanenao/summon-period-single-scan-911",
  "summary": "召喚獣の年間・月間ランキングと配信者プロフィールリンクを追加"
 },
 {
  "sha": "cc13798152b51be144c4abb86c1a8bbbeef9d8fc",
  "subject": "Merge pull request #910 from kanenao/summon-side-by-side-910",
  "summary": "召喚獣の受取者・人気ランキングを横並びにし、表示負荷を軽減"
 },
 {
  "sha": "9046f163777026a231b62821cd0b5459cab678b0",
  "subject": "Improve summon ranking with recipient totals and gift popularity (#909)",
  "summary": "召喚獣の受取回数・累計pt・額面目安・人気順ランキングを追加"
 },
 {
  "sha": "4f0e89bd930700ada7da04f329e3afe28feb342c",
  "subject": "Enable same-URL home ranking fallback from quota-safe static portal (#908)",
  "summary": "Cloudflare障害時に同じURLで自宅ランキングへ自動退避する機能を追加"
 },
 {
  "sha": "5914178eb0810472beead3654e11aed3d0f7bf55",
  "subject": "Add verified Nico summon gift ranking and recipient totals (#907)",
  "summary": "確認済みニコニコ召喚獣のギフト種類別・受取者ランキングを追加"
 },
 {
  "sha": "db6c88501e700ee8edecb784ecccf45ddee2b24a",
  "subject": "Release home v1.4.5 managed V23 dashboard (#906)",
  "summary": "自宅版v1.4.5の新ランキングダッシュボードを正式配布"
 },
 {
  "sha": "a1df57de2456b7d08e7de70d5e1114f2b1916741",
  "subject": "Prepare managed home V23 frontend v1.4.5 candidate (#905)",
  "summary": "自宅版v1.4.5の新ランキングダッシュボード配布候補を準備"
 },
 {
  "sha": "d239ef91df63b673e8d502f4b67cf2c4ac4e0b4e",
  "subject": "Show incident notice and reliable direct health on top portal (#904)",
  "summary": "トップページに障害告知と直接の稼働状態表示を追加"
 },
 {
  "sha": "c83d6dae2525b33f9ef65bdf443934c3304faf8c",
  "subject": "Publish incident apology and prevention measures on ranking (#903)",
  "summary": "ランキングに障害のお詫び・再発防止策を掲載"
 },
 {
  "sha": "422166e13889bcb33d18834adcbf843be0bf423d",
  "subject": "PC V23 home frontend and verified v1.4.4 bridge candidate (#902)",
  "summary": "自宅版v1.4.4のPC用新ランキング連携候補を準備"
 },
 {
  "sha": "010385e0a55ee26e53637195e2529549c9de45b8",
  "subject": "Merge pull request #901 from kanenao/cloudflare-free-budget-20270101",
  "summary": "Cloudflare無料枠対策として取得頻度を抑え、イベント終了後の告知を非表示"
 },
 {
  "sha": "f851d7cff140c7e0e8ea49dec1bb15ae75b7dc84",
  "subject": "Walking 2026: resilient Leaflet map, facilities and event progress (#900)",
  "summary": "ウォーキング地図のタイル障害対策と施設・進行表示を改善"
 },
 {
  "sha": "7f40666d33a60a87317298f4f429767d328b7eeb",
  "subject": "Clarify live chat ON/OFF, countdown during provider throttling (#898)",
  "summary": "配信コメントのON/OFF表示と取得制限時の待機カウントを改善"
 },
 {
  "sha": "01b422663f486068ab062dd6822f7c9ae4c89329",
  "subject": "Test tap-to-show controls and compact news without altering map checks (#897)",
  "summary": "多窓のタップ操作・コンパクト速報表示を回帰検証"
 },
 {
  "sha": "bd1a457a6ac93249e08f7c3a9d4eb06a06e7e816",
  "subject": "Make multi-view video-first and reveal individual controls on tap (#896)",
  "summary": "多窓を映像中心にし、個別操作をタップ時だけ表示"
 },
 {
  "sha": "6a95f947a062034dd4f16eb7ea76384478fa728f",
  "subject": "Keep walking multi-player comments running independently (#895)",
  "summary": "ウォーキング多窓のコメント取得と表示を独立化"
 }
];
const reviewedLog=reviewedRows.map(r=>r.sha+'\t2027-01-02T20:00:00Z\t'+r.subject).join('\n');
const reviewed=render(html,reviewedLog,manifest.version);
for(const r of reviewedRows){
 const row=reviewed.match(new RegExp('<li data-development-sha="'+r.sha+'">[\\s\\S]*?<\\/li>'))?.[0];
 assert.ok(row,r.sha);assert.ok(row.includes(r.summary),r.sha);
 const pr=/\(#(\d+)\)$/.exec(r.subject);
 assert.ok(row.includes(pr?'/pull/'+pr[1]:'/commit/'+r.sha),r.sha);
 assert.doesNotMatch(row,/日本語の個別説明は未収録|開発の修正・更新/);
}
assert.match(reviewed,/2027\/01\/03 05:00/);
assert.equal(render(reviewed,reviewedLog,manifest.version),reviewed);
assert.match(japaneseSubject415('Fix shared chat retry guard',null,'c'.repeat(40)),/コメント関連の変更：日本語の個別説明は未収録/);
assert.doesNotMatch(japaneseSubject415('Fix secret example-value in ranking',null,'c'.repeat(40)),/example-value|secret/);
const built=render(html,log+'\n'+'b'.repeat(40)+'\t2026-12-26T09:30:00Z\tAccelerate listener gift ranking and retain verified gift authors (#414)','0.5.221');
assert.match(built,/2026\/12\/26 18:30/);
assert.match(built,/改善 &lt;script&gt;/);
assert.match(built,/id="developmentStable397">v0\.5\.221/);
assert.equal(built.split('data-development-sha="'+sha+'"').length,2);
assert.equal(built.split('data-development-sha="'+old+'"').length,2);
assert.match(built,/リスナーギフトランキングの更新短縮/);assert.doesNotMatch(built,/Accelerate listener gift ranking/);assert.equal(render(built,log+'\n'+'b'.repeat(40)+'\t2026-12-26T09:30:00Z\tAccelerate listener gift ranking and retain verified gift authors (#414)','0.5.221'),built);
assert.match(render(html,'',manifest.version),/PR #396/);
assert.match(fs.readFileSync('wrangler.jsonc','utf8'),/node tools\/build-development-history.cjs/);
console.log('Development history: 27 stable versions, static archive, current manifest, JST, recent commits, deduplication, and escaping OK');

// A real depth-one checkout (as used by production) has to reach the archived
// commit. Verify more than 100 revisions, including the >128 deepening fallback.
const {collectHistory401}=require('../tools/build-development-history.cjs');
const os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'development-history-401-'));
const source=path.join(dir,'source'),shallow=path.join(dir,'shallow');
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
try{
 fs.mkdirSync(source);git(source,'init','--quiet');git(source,'config','user.email','test@example.invalid');git(source,'config','user.name','History fixture');git(source,'config','commit.gpgsign','false');
 fs.mkdirSync(path.join(source,'rankings'));const record=path.join(source,'rankings','fixture.txt');
 const commit=i=>{fs.writeFileSync(record,String(i));git(source,'add','rankings/fixture.txt');git(source,'commit','-qm','履歴 '+i);return git(source,'rev-parse','HEAD');};
 const boundary=commit(0),oldest=commit(1);let latest;
 for(let i=2;i<=135;i++)latest=commit(i);
 git(dir,'clone','--quiet','--depth=1',pathToFileURL(source).href,shallow);
 assert.equal(git(shallow,'rev-parse','--is-shallow-repository'),'true');
 const history=collectHistory401(shallow,boundary,pathToFileURL(source).href);
 assert.equal(history.complete,true,'shallow deployment must recover the exact archive boundary');
 const records=history.log.trim().split('\n');
 assert.equal(records.length,135,'no latest-100 truncation');
 assert.ok(records[0].startsWith(latest+'\t'));
 assert.ok(records.at(-1).startsWith(oldest+'\t'));
 assert.equal(git(shallow,'rev-parse','HEAD'),latest,'must not change deployed revision');
 const all=render(html,history.log,manifest.version,history.complete);
 assert.ok(all.includes('data-development-sha="'+oldest+'"'));
 assert.ok(all.includes('data-development-sha="'+latest+'"'));
 assert.match(all,/id="developmentCoverage401" class="muted" hidden/);
 assert.match(render(html,'',manifest.version,false),/id="developmentCoverage401" class="muted">一部のGit履歴を取得できませんでした/);
 for(const pr of [398,399,400])assert.ok(all.includes('/pull/'+pr+'"'),'missing archived live update '+pr);
 console.log('Depth-one checkout: exact boundary, 135 generated commits, oldest/latest retained, partial fallback notice and prior PRs PASS');
}finally{fs.rmSync(dir,{recursive:true,force:true});}

// Optional real browser: the same collapsible ranking history the user opens.
if(process.env.RUN_BROWSER==='1') (async()=>{
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true});
 try{for(const width of [1480,390]){const context=await browser.newContext({viewport:{width,height:900},javaScriptEnabled:false});
 await context.route('**/*',r=>r.abort());const page=await context.newPage();await page.setContent(reviewed,{waitUntil:'domcontentloaded'});
 const history=page.locator('#developmentHistory397');await history.locator('summary').click();
 for(const r of reviewedRows.slice(0,6)){const row=history.locator('li[data-development-sha="'+r.sha+'"]');assert.equal(await row.count(),1);assert.equal(await row.locator('span').innerText(),r.summary);assert.equal(await row.locator('span').isVisible(),true);}
 assert.equal(await history.locator('#developmentStable397').innerText(),'v'+manifest.version);await context.close();console.log('Actual ranking development history details PASS',width);}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
