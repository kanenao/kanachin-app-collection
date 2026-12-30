# 一度だけの署名準備：レビュー候補（本番未承認）

#716 と #721 の既存4役署名・保護移行・固定feed形式を変えない。#721 は fixture-only であり、実インストーラーにも本番用feedにもならない。この追加候補は鍵を作らず、既存GitHub認証と固定repo/environmentの **GETのみ** の準備診断と、合成鍵による公開計画のテストまで。main/stable、自宅PC、保存データ、実鍵・実secret・実feed無変更。実運用に使う前に正規配布物の独立hash確認が必要。

## 1. 利用者が一度だけ確認する範囲

今回の将来の準備承認は、`kanenao/kanachin-app-collection`（repo ID 1472851372）に限定して、以下の3環境と2 secret名を確認・必要なときだけ設定すること、独立署名鍵4組を準備すること、公開鍵とfingerprintだけを登録することまで。**サーバー停止、インストール、既存データ削除、stable変更、未レビュー候補の署名やfeed発行を含めない。** 署名feedの発行は実候補ハッシュ確定・独立承認後の別の保護操作。実機移行も別の承認範囲。

- `ranking-core-signing-v1` : `RANKING_CORE_SIGNING_ED25519_PKCS8` のみ
- `ranking-board-signing-v1` : `RANKING_BOARD_SIGNING_ED25519_PKCS8` のみ
- `ranking-feed-publish-v1` : 署名秘密鍵なし。publish権のみ、署名担当と分離。

一人の利用者が承認しても独立レビュー担当が未設定なら先へ進まない。GitHubプランや環境制約で設定不可なら鍵を作らない。認証済みだと仮定せず、利用者の既存GitHub CLI認証（本人の通常Windowsユーザー）で以下を一回確認。未認証なら新規loginを勝手に開始せず停止し、本人の公式GitHub CLI認証手順が必要。環境／secretを作らない。

## 2. 読取専用の一クリック診断

承認済み・独立hash照合済み配布コピーの `ReadOnly-GitHub-Check.cmd` をクリック（管理者としての起動不要）。このdraftを今ダウンロード実行する指示ではない。Node 24・既存 Program Files GitHub CLI を使う。PATHからの任意exe・ambient token/GH_CONFIG_DIR/NODE_OPTIONSを使わない。ghの未認証／未設置、アカウント不一致、固定repo numeric ID/owner/default branch/admin権限の不一致は停止。実行するのは固定APIへのGETのみ。auth login、auth token、secret値取得、設定変更、鍵生成、ファイル作成は一切ない。画面は固定ステータスコードだけで、GitHub応答、token、login、secret名/値、ローカルパスを出さない。ログファイルも作成しない。環境ごとの障害はまとめて表示するため、同じ確認の繰り返しを減らす。

確認項目：
- main保護・管理者にも適用・PRレビュー・新push別承認・必須status。
- 3環境は独立、独立reviewer（別のUser）、自己承認不可、管理者bypass禁止、main限定branch policy（tagなし）。RESTから管理者bypass項目が取得できない場合は **未確認として停止**、公式GitHub設定画面の「保護ルールを管理者がバイパスできない」設定を人間が確認し、次のレビュー資料にも含める。未知値をtrueに補完しない。
- repoレベルに4役のsecret名がない、3専用環境に既存secretがない。既存/中断設定を上書きしない。APIのページング/照会失敗/権限不足は停止。
- 成功コードも READONLY_PREREQUISITES_VERIFIED_WRITE_PERMISSION_UNPROVEN。GET成功から書込URLの権限は証明できない。gh CLI/Node本体の真正性とローカル専用保護ディレクトリのACL/owner/handleは別途#716/#721で照合する。read-only診断はその代替ではない。

## 3. 実鍵の保管（現段階では実行物なし）

- review と bootstrap は **別個の Ed25519** 鍵、別パスフレーズで暗号化 PKCS#8、別のオフライン保護保管先。例：専用暗号化オフラインボリュームそれぞれの固定root、管理者確認済みowner/ACL、継承された一般ユーザー書込権なし、reparse/hardlinkなし。Windows側は#711/#716の protected root/handle で検証。保存先はrepo、Downloads、ユーザーの共有/同期フォルダー、自宅serverの通常data/ログ領域にしない。復旧用の暗号化バックアップはユーザー管理。これらの2秘密鍵をGitHub、Chat、CI artifactに渡さない。
- core と board はそれぞれ独立生成し、上の専用環境の1 secretに限定。公開鍵/fingerprintを先に外部承認資料へ記録する。正規の承認済みセットアップ実行物だけがRAM上の秘密のbytesを固定repo・固定env・固定secret名の `gh secret set` 標準入力に渡す。argv、echo、ファイル、Git、ログ、チャット、CI出力に平文秘密を書かない。一時平文ファイルは作らない。生成したKeyObject/Bufferの寿命を短くし、Buffer消去を行うがOSメモリー消去を保証しない。生成前に保護条件・秘密競合を再検証。一方の設定結果が不明/失敗なら止め、成功側を上書き・再生成・自動消去しない。公開pinと役割別成功/未確認だけを保護journalに残し、次回は別の承認で整合/ローテーションする。
- 実際の環境secretは取得不能なので、各保護workflowが合意したランダムchallengeの正規署名を生成し、公開鍵/fingerprintに対して検証して初めて設定成功とする。秘密の内容は出さない。review/bootstrap はオフラインで各challenge署名を検証し、4公開鍵が別のpinであることを確認。独立pinは配布パッケージと同じ未信頼経路だけに依存しない。パスフレーズ、private PEM、実device hashをチャットに貼らない。
- この候補では実キーを生成するCLI・secret設定CLI・ACL変更スクリプトは意図的に未接続。実provisioningが承認されるまでは実行できない。合成テストだけで鍵を生成する。

## 4. 正式feed発行（未承認・inert plan）

#716の verify-feed-batch と signed-feeds の canonical形式をそのまま使用。`publication-plan.cjs` は合成fixtureに限って、4独立pin、審査済みexact commit、Win/Linux同一headの成功、state/floor/seen、元main/manifest/不変packageのdigest照合、署名・バージョン・ファイルサイズ・固定pathを検証し、公開可能なパスとdigestだけを返す。書込みネットワーク実装なし。初回のrelease.jsonは#716 core/boardの独立署名も別途揃える。fixtureの値やハッシュを本番用として流用しない。

固定配信: `https://raw.githubusercontent.com/kanenao/kanachin-app-collection/main/live-ranking-updates/signed-services-v1/`。
- 候補実行物と署名対象を独立レビュー、exact commitでWindows/Linux・実機適合性の承認。未知の版や同sequence差替え拒否。
- core/board 各保護環境の手動承認付き署名workflowは main の信頼済みworkflow、PR/fork secrets実行なし。署名担当は repo readのみ、公開・main書込権なし。外部入力の任意shell評価なし。秘密は署名プロセスだけに渡し、必要な公開署名manifestだけを出力。
- publisher環境は秘密鍵なし、独立承認・限定contents権限、署名された正規候補と確定pin/stateの再照合。既存不変packageは同SHAのみに限る。新packageとmanifestを同じexact commitで作り、保護mainを迂回せずレビュー付きPRで合流。main HEAD比較が変われば停止、再レビュー。固定feed配下以外は変更しない（旧安定manifestは変更しない）。publish後公開rawと署名を再確認。review/bootstrapの私的実機digestや承認資料は絶対に公開しない。
- 本番のfeed/workflowはまだ存在しない。ここでは設定や公開を行わない。

## 5. 実機へ進める条件

#721の合成実core・board/BAN・保護rollback proofが成功しても、実機のtrust/自動起動/保護root/単一writer、完全なproduction installer、正式鍵・署名・feed、公開healthが別確認で必要。承認がない、認証不明、保護条件未確認、書込権不明なら現行1.4.2をそのまま継続。ユーザーの次の操作は、レビュー済み配布物が揃った後に「読取専用確認」を一回だけ。その結果に応じて必要な保護設定だけをまとめて提示し、承認済み実準備と一度の別保守承認へ。まだ実機停止や配布を依頼しない。

公式仕様: https://docs.github.com/en/rest/deployments/environments ; https://docs.github.com/en/rest/deployments/branch-policies ; https://docs.github.com/en/rest/actions/secrets ; https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
