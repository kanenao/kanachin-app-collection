# 自宅版一括メンテナンス準備（STOP REVIEW／本番変更なし）

対象: #922 exact head a64baff8d0ec9318964ce67920c8895515f4b399 の隔離統合候補。CI 53248003419 全4件成功（Windows/Linux Node24/26.15、Ubuntu Chromium独立2台・3画面幅）。#917 Web、#918 掲示板/共有チャット、#919 supervisor、#920 backend、#921 frozen frontend の統合。今回の成果物は**手順と隔離テストのみ**であり、実機用インストーラでもリリース構成でもない。main、安定manifest、Web公開、実機のプロセス/フォルダー・DB・秘密値には触れていない。

## 現行確認の基準（以前の読み取り専用観測、現在の実機再確認は必須）
- 稼働 v1.4.6、安定 bundle SHA256 `e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06`。
- engine 1.1.0 supervisor SHA256 `132b1717144203d9aea8eaf26bfbe1aa4bb36244711c1828e9d1f26a999dafe0`、updater SHA256 `d83a4ac5a267258814cd6c2ad58174695a10672555b1821b57266845ae426393`。#919 exact builder の隔離候補 supervisor は `8f31879e3ffee75c9ba7d5b6ced7d8c684511147f9fd967080f599c70564fc5d`。エンジンのバージョン表記は 1.1.1-candidate、まだリリース名ではない。
- #922 CIで4ジョブ一致した 1.4.8 fixture bundle SHA256 `26fbe112fa206785f95ef3ef070a7a2adb8bfe9b09c84ebcd55fb6583efccbd2`、addon名 `home-v23-148-a74dd9a0c4c96c51.br`（1,001,023B）、bundle 1,825,306B。ローカル環境の圧縮差により別hashが出たものはリリース不可。厳密にCIと同一バイトの凍結・検証・配布経路の承認が別途必要。#922 は生成物を公開しない source-only fixture で、現時点では正式配布物なし。

## 1. 非破壊preflight（実機の管理者本人・通常の既存許可経路のみ）
次の表をすべて「確認済み」にできるまでは**停止**。アクセス拒否、異なる実行者、余分なプロセス、未知のフォルダー、権限不足、バックアップ不整合のいずれか1件でもあれば進めない。以前CIM/ACL/portの許可が不足していた点に代替スクリプト・権限回避は提供しない。既存のWindows管理画面で普通に見えている情報だけを確認できなければ、所有者と管理方法の確認を待つ。秘密値、環境変数全体、コマンドラインに含まれる可能性のある秘密、ログ原文、個人情報を共有しない。返答は結果の合否のみ。

| 確認 | 条件 |
|---|---|
| 起動経路と所有者 | 元々使用するアプリ/ショートカット/サービスの名称・所有者が一致。Windowsタスクマネージャーで把握できる範囲の親supervisor/子serverとその所有者。識別不能なら中止 |
| install root | 実際の起動ショートカットの作業フォルダーと既存インストールを照合。複数の旧版ディレクトリ、C/Dドライブの類似フォルダーを推測しない |
| sole writer | ランキングの書き込みプロセスが1組だけと確認。既存のサービス/予定タスク/自動起動等が別の複製を再起動しない。未知のPIDを終了しない |
| port | ポート番号は現行構成から確認（既定3001だがそのままと仮定しない）。Windows既存リソースモニター等で許可済み表示の待受PIDが当該子と一致。管理権限なし・不一致なら中止 |
| active pointer/UI | `.updates/active.json` が正規1.4.6のみ、同名version子とヘルス表示v1.4.6が一致。archive/board/public current dataの正常性を記録。新規候補側はまだ存在しない |
| コードとACL | 実機の supervisor/updater SHA256 が上記基準値と完全一致。普通に読めるファイルのハッシュのみ確認（Windows既存 `Get-FileHash -Algorithm SHA256`、権限拒否時は止める）。正規ユーザーのインストール/更新/データアクセス権、許可されたバックアップ先を通常のプロパティ画面で確認。ACLの修正・拡張は今回しない |
| バックアップ計画 | 既存正式な管理者バックアップ先・容量・復元試験済み手順・復帰責任者・保守時刻。board、chat（存在する場合）、ranking archive、履歴、SQLite WAL/SHMを含むDBセットを扱う。SQLite稼働中の単純コピーでは整合保証なし。書き手停止とポート解放後に整合済みバックアップを作成、復元試験は別の隔離ディレクトリのみ。既存設定/ACLのコピーは保護された保存先だけ、秘密は画面やチャットに出さない |
| ロールバック計画 | 旧supervisorと既存updater・1.4.6ディレクトリ・旧active pointerを保護、現在のWebフラグと旧機能の状態を保護。削除しない。旧起動手順と停止対象を確認、他のサービスは停止しない |

## 2. 保守ウィンドウでの標準手順（明示承認後のみ、現在は実行しない）
1. Webと自宅の現状が正常、データ/履歴の記録、既存掲示板の状態を確定。保守告知。更新の試行・正式release生成・Web/自宅の公開変更は別承認の範囲とする。
2. #919 builderは正規ハッシュに一致するコピーから**隔離フォルダー**に候補を生成し検証するだけ。実機supervisorへ直接出力しない。実機updaterは変更不要。#922と新候補の全テスト、同一凍結artifact、旧復帰試験を確認。現時点の生成物は未公開で、ここまでしか自動化していない。
3. 許可済みの既存管理手順でランキングサービスだけを停止。親/子停止、待受解放、DBに別writerなしを確認。想定外の停止や自動再起動を確認したら作業を中止。旧engine・active pointer・既存v1.4.6・整合DBバックアップを保存。安全なバックアップ方法が不明なら中止。
4. **engineのみ**を保存した候補と交換する段階を、旧pointer v1.4.6 のまま実行する（正式候補承認後の管理作業）。元のstart.cmd/既存起動管理、または元々の `start-no-update.cmd`（自動更新OFFで既存起動を呼ぶ）を既存オペレーターが使う。起動直後に旧版のhealth・ランキング・履歴の読み取り・唯一のwriterとportを検証。既存1.4.6には新しいleaseがなく、新機能を要求しない。ここで異常なら旧engineを復帰。
5. 正式1.4.8配布には fixed GitHub manifest + bundle のSHA検証を使う既存updater、照合済み addon の正規提供、#917 Webのソース公開承認が必要。既存updaterは12ファイルのbundleだけを展開するため addon は別の検証済み経路で固定hash配布が必要。配布物の不足、stable channelで未承認、既存更新設定不明なら中止。手書きactive pointerを作る、production DBを移す、監視を回避することはしない。
6. 正式リリース承認後も、新機能フラグはまだOFF（既存機能は必要な保守停止時のみ）。既存updaterの検証→3回連続healthy→active pointer原子的更新→現在の子にのみPID/version/token leaseを付与、trial失敗時は旧version復帰。署名で確認できない段階は投稿不可。旧版1.4.6と新engine導入の安全な復帰試験を完了しなければ、本番1.4.8に進まない。
7. 新版のランキング、履歴、既存掲示板、新機能の署名付きhealth、管理者画面を確認。新機能ONの順序は下記。テスト用投稿や仮データを本番へ入れず、管理者本人が承認した範囲だけ検証する。

## 3. 共有コメントと掲示板の設定順序（値は秘密、変更も承認後のみ）
既存の管理者認証と既存保管方法を用いる。環境変数直接出力、コマンドライン入力、ソース埋め込み、一時ログ、平文のチャットは使用しない。Cloudflareの秘密は値を読み出さず設定有無のみ確認。自宅は実際の既存安全な起動設定が確定するまで作業しない。

| 名前 | 設定場所・条件 |
|---|---|
| BOARD_HOME_LINK_SECRET | 自宅とCloudflare双方で同じ掲示板専用値・32〜256文字。既存適合鍵は維持し不用意にローテーションしない。TV/Kick/reporter/管理者キーと区別 |
| TV_CHAT_HOME_LINK_SECRET | 自宅とCloudflare双方で同じ専用値、64文字16進、独立 |
| TV_CHAT_SECRET | Cloudflareだけ、64文字16進、上記及び既存他用途と相互に別 |
| RANKING_BOARD_ENABLED / BOARD_ENABLED | 自宅 / Cloudflare、既存掲示板の運用を保護。新機能の準備中に勝手に無効化しない |
| RANKING_BOARD_ACTIVE_CATEGORIES_ENABLED | 自宅、新カテゴリ追加承認時のみ1 |
| RANKING_BOARD_AUTO_PUBLISH_NEW_THREADS | 自宅、新スレのみ自動公開の承認時1、返信承認は従来どおり |
| RANKING_TV_CHAT_ENABLED | 自宅、専用鍵・一意writer・committed leaseが確認後に1 |
| TV_SHARED_CHAT_ENABLED | Cloudflare、上記が成立してから1。既存管理者認証が必須 |

署名の確認順: 旧board/既存機能維持を確認→自宅新board capability (4カテゴリ、perThread1000、nextThreads、autoPublish) → Cloudflare同一正本への署名付きhealth → TV共有自宅endpointのcommit後 readiness → Cloudflare専用鍵/フラグと管理者認証 → 既存の管理者UIで保護された**明示的初期化** (action:init、確認値 TV_CHAT_HOME)。初期化は実DBの変更なので別途許可済み作業でのみ実施。未初期化/未commit/署名不正なら公開共有は停止したまま。秘密値をログにせず、ボードとTV鍵は別、ブラウザprivateは送信または移行されない。実アカウント照合や番組外部データは既存の公式検証のみ。

## 4. 異常時は旧engine復帰／明示的停止条件
Web共有開放前に不整合があれば開放しない。既存板とランキングを維持したまま承認済み復帰手順へ。Web側に実際に開放した機能があるなら当該新機能だけを無効化。旧板の公開状態は事前の状態へ戻す。正規ランキング親＋子を通常停止、port解放・sole writerを確認してから、旧バックアップ supervisor（厳密hash）と旧active pointerに復帰する。旧engine 1.1.0で新backendを起動してもcommitted writerが開かないが、旧版の機能を戻すため正規v1.4.6 pointerが必要。DBの新投稿・新観測を捨てる復元は自動化しない。障害時に現状スナップショットを保護し、互換確認／復元判断は管理者が行う。未知のプロセスを強制停止しない。ACL変更なし。旧健康状態、公表ページ、過去履歴を再確認後に保守解除する。

## 5. 検証と限界
`node test-engine-recovery-923.cjs <isolated-fixture-source-folder>` には以前の許可済み隔離コピーの exact supervisor-original.cjs / updater-original.cjs / build-supervisor-920.cjs / committed-gate-920.cjs が必要。実機ファイルを使わない、実在データを使わない、GitHubに元のprivate sourceを載せない。Linux Node24で exact old→candidate→old・1.4.6→1.4.8→1.4.6、候補engine＋旧coreは書込閉鎖、旧engine＋新coreはleaseなし閉鎖、停止/ポート解放後の交換、旧updater/旧pointer/仮データ保持を検証済み。新コードのチャット/board実HTTPは#922、実supervisor trial/健康失敗rollbackは#919で別途成功。ここはWindows実機・実サービスやDB復元・正式releaseパッケージを検証したわけではない。元private実機ソースをCIに載せないためこの追加fixtureはGitHub CIから実行できない。旧ソースの提供なしに別権限で取得しない。実機preflight、正式artifact保証・管理者承認、設定/秘密の安全な設定経路確認は未完了。
