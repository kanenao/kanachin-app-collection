# 一度だけの保護移行 — 最終準備候補（まだ配布・適用禁止）

#708 は独立公開 async adapter と実 core/board/BAN 共同試験、#711 は保護 Windows ハンドル・手動停止・journal/rollback の fixture。ここはその後の実機向け準備を分離する。従来の fixture gate は一切外さない。#712 以降の管理掲示板パッケージは正規の exact 検証完了後に差し替える。

## 今できること
- `ReadOnly-Check.ps1`: 指定したローカル設置先そのものを開き、固定3ファイル・active.json を実行せずに読み取る。reparse、hardlink、型・サイズ、実ハンドル、祖先ACL/ownerを検証。レビュー資料も同様に保護する。Node実行ファイルとverify-readiness.cjsも外から事前承認されたSHAに一致した場合だけ起動し、stdinのRAMで別個のreview/bootstrap/core/boardの署名・独立fingerprint・対象root/owner/active/packageを検証。旧installed code、候補コード、feedは実行しない。ネット、書込み、プロセス停止、ACL変更、DBアクセスなし。成功表示は **READONLY_SCOPE_VERIFIED_NO_STOP_NO_INSTALL** のみ。不成功はサーバー稼働を継続。これは実運用前に使用可能な形の exact-input checker の候補であって、起動状態・自動起動・実writer休止を認定しない。
- `verify-feed-batch.cjs`: 既存固定feedの正規manifest/フロア/seen/役割別公開鍵、承認済みdigestで署名済みペアをRAM検証する。未公開の契約であり配信/秘密鍵操作なし。キーをテストで生成するのは隔離fixtureのみ。
- Windows hosted fixture は保護Program Filesの一時フォルダに作る（本物のサーバーで実行不可）。旧入力は inert テキスト、公開旧updaterは既知のアーカイブbytes、実機の私的bytesは一切patch/commit/ログに含めない。

## Windows verifier transport
- 初回 Windows CI `52715640322` はハンドル・独立pinを通過後、stdin JSON parse区分 `verifier-exit-19` で拒否。実入力bytes・鍵・digestをログに出していないので具体的な破損bytesは不明。Windows PowerShellのnative pipelineは使わず、固定pin照合済みNodeへのstdinを.NET BaseStreamで厳密UTF-8（BOMなし、1MiB上限）の単一JSONとして直接送る。ファイルを作らず、stderr/余分なstdoutを拒否。Node側もfatal UTF-8、BOM/NUL/破損/複数JSON/上限超過を拒否し、完全一致の固定成功markerだけ返す。既存の役割別署名、外部pin、ACL/handle、書込み・停止禁止の境界は変えない。Win/Linux実CLIの合成Unicode/不正transport負例を追加。

## 署名準備と配布（未承認、実行しない）
1. exact #708 + #711 + #712 を基礎に、最終 production loader/isolated trial/active selection/rollback のコードと実パッケージをレビューする。実行物のSHA、Node 24 runtime、保護PowerShell/JS checkerのdigestを別経路で確定。配布物と鍵を一緒に受け取っただけで信頼しない。
2. オフライン管理者機でreview・bootstrap鍵を相互独立保管、core・board鍵は別々。実秘密の生成・保存・送信はユーザーが用途/保管場所/アクセス権を別途承認後のみ。既存GitHub CLIの限定repo/environment認証が確認できた場合だけ、core/board秘密をstdinで保護環境secretに設定（画面/Chat/commit/CI artifact出力禁止）。認証やアクセス保護が不明なら停止。review/bootstrap秘密はオンラインCIに渡さない。
3. ローカル保護review folderに次の固定名で資料を置く。review.jsonには実機固定3ファイルのexact digest・実active・ABI・目標、bootstrap.jsonには独立review digestと実root identity/owner SID/active digest、外部から承認する各公開鍵pin、checker/runtime digest、package digest、release digest、手動停止の別承認が必要というscope。release.jsonはcore/board双方の独立署名で、それぞれのexact bytes、公開async adapterと旧公開updaterを束ねる。verify-readiness.cjsのcanonical()が唯一の形式。私的digest資料そのものはユーザーの保護PC外へ送らない。
4. 入力名: review.json, bootstrap.json, release.json, review-public.pem, bootstrap-public.pem, core-public.pem, board-public.pem, installer-package.bin, core-bundle.json, board-module.cjs, public-async-adapter.cjs, public-legacy.cjs。独立pinを固定した保護された実配布物が完成後に限り、管理者が一度 read-only checker を実行する。実パスと引数は承認資料から生成し、一クリック起動になるようにする。今のdraftをダウンロードして実行しない。
5. 固定feed発行は `publish-workflow.yml.disabled` の設計をレビューし、保護environment、限定ワークフロー、immutable commit/正規 Windows+Linux CI、別担当承認、ロール独立鍵とpublish権の分離を設定してから別PRで有効化。coreとboardの正規feed envelopeは既存canonical()形式のみ。実sequence/floor/seenを確認し、同sequence別digest、巻戻し、未知起点、redirectを拒否。パッケージを先に不変pathへ置いてからmanifestを同一レビュー済み原子的commitで切替える。main/stable既存manifestには触れない。公開feedに私的review/bootstrap資料を絶対含めない。今回実feedなし。

## 初回だけの移行承認（実機操作の前に、個別に承認）
- 実際の現行 launcher/子プロセスの PID・owner・親PID・正規exeと引数・start時刻、待受port、writer ownership、実task/service/startup状態を管理者のローカル手段で照合。ゼロ件検索だけで手動起動と断定しない。新しいpackage署名scopeに承認済みexact起動契約を結び付ける。
- 本当に手動CMDなら、確認済みのそのウィンドウだけ一度閉じる。他アカウントやタスク/サービスの停止・無関係なPID killは禁止。保護installerが元childのexit、port free、実SQLite writer drain/recovery、再起動owner不存在を証明しなければ操作しない。実機全般の設定・データ・鍵を変更しない。
- #708 adapter の独立公開コードのみを利用し、元 private updater/supervisorを実行することなく exact bytes/active/起動設定を保護journalに復元可能に保持。#711のsigned scope/一回承認/ロック/原子バックアップを実環境で同一 protected transaction に結び、既存ファイルを変更する直前までのowner/ACL/handle/identity再確認を実装してから-only。候補childは署名済みprotected packageだけを隔離起動し、実書込単一writer/実local healthおよび公開ranking/board/BANを確認。旧board DB・ランキング履歴を削除しない。
- trial不合格なら正確なtrial exit/単一writer解放後にjournalの固定ファイルだけを元bytesに戻し、既存起動方法で旧版1.4.2を復旧し外部healthも確認。不明/他writer/未知現在bytesなら安全停止、勝手に再実行しない。
- **現時点の残り**: 上記の actual production loader/installer write/rollback の完全な protected transaction と real process/autostart/writer・外部healthの実証、#712 exact package統合、実鍵と独立pin、正式feed署名発行とユーザー個別承認。fixture-only installer をコピーして gate を解除する作業はしない。読み取り合格だけで停止・実適用を許可しない。正式版・実機・data・main・stableは現段階で未変更。

