# フォロワー履歴・AI分析の基盤（実験版）

既存の安定版、サムネイル修正 PR #172 / #173 と独立。公式APIまたは公式公開ページで確認した実数のみを入力する。現時点では取得アダプター・公開API・画面未接続。独立した永続保存モジュールを追加済み。

- プラットフォームと安定した配信者IDで分離。累計、24時間、7日、30日純増。基準観測値不足は null。減少も保持。
- 1時間間隔、32日保存、最大5000アカウント、800サンプル/人（暫定上限）。古い観測は stale としてランキング除外。実際の取得日時を保持。
- snapshot/restore は JSON 直列化可能。破損入力を拒否。永続保存モジュールを用意した。次段階で自宅サーバーの既存保存方式に接続する。
- 実際のフォロワー値を提供する公式データの確認、取得レート制御、安定ID対応、ランキングカード表示、UP/DOWN/KEEP、配信中増加は次段階。
- AI分析はフォロワー変動やコメント・配信タイトルを事実と推定に分ける。音声映像は許可と資源上限を確認後に別プロセスで検討。記事自動公開は未実装。

テスト: `node tests/follower-history.test.cjs`

## 永続保存・AI用観測値

`openFollowerArchive(file)` は単一書き込みプロセス用。同一ディレクトリの一時ファイルへ同期書き込み後に置換する。破損ファイルは上書きせず拒否する。128MiB上限（暫定）、書き込みエラー時は旧データと未保存状態を保持する。ディスクI/OはランキングHTTP処理とは分離する。複数プロセス同時書き込み、電源断に対する完全な耐久性は未対応。

`followerEvidence` は取得日時・出典・実数・期間増減をAIへ渡す構造化データ。古い観測や不足した基準値は null。AIによる原因推定・記事生成は未接続。

実ファイル検証: `node tests/follower-archive.test.cjs`

## 配信観測と注目度（実験版）

`liveEvidence(current,previous,now)` は正規化された同一配信の観測値から、1〜15分区間のコメント増加/分、Kick同時視聴者またはニコニコ来場者増加/分、定義が合うアクティブ人数を生成する。3分超の観測、累計リセット、別枠、欠損は未取得。配信タイトルは申告されたタイトルとしてのみ扱う。

`rankAttention` はサービス別、3件以上かつ全3指標が揃った配信だけを対象に相対順位を計算する。暫定重みはコメント40%、視聴指標35%、アクティブ25%。同点は同順位。比較対象数・指標別スコアを返す。これはルールベースであり生成AIではない。ギフト、広告、フォロワー、記事化、音声・映像分析、実API入力、画面反映は未統合。将来のAI要約で事実と推定を区別するための前処理として使う。

テスト: `node tests/live-evidence.test.cjs`

## AI新聞・配信者カード向け速報下書き（実験版）

`buildBulletinFeed([{current,previous,editorialAllowed}],{now,limit})` は観測値からサービス別の注目度、数値の根拠、取得時刻を持つ速報下書きJSONを生成する。掲載許可は信頼できる収集側で確認し、明示 true の対象だけを比較する。許可なし・撤回・古い観測は除外する。番組タイトルは参考情報としてのみ保持し、本文に配信内容を捏造しない。タイトルは未信頼文字列のため画面接続時は textContent 等で描画する。自動公開なし、全件レビュー必須。生成AIはまだ未接続。

実行例: `node ranking-research/preview-bulletins.cjs input.json`。入力は schema:1 と observations 配列を持つJSON。出力は標準出力、実際の現在時刻で古い観測を除外する。入力2MiB上限。実API・許可確認・公開画面は未接続。

テスト: `node tests/live-bulletins.test.cjs`

## 公開ランキングカード試験接続

rankings/index.html の既存 renderRanking に観測速報を追加。追加通信なし。ニコニコの日時付き推定アクティブ・ギフト・広告、Kickの完全取得かつ新鮮なチャット・10分アクティブのみ表示。未取得・期限切れ・部分取得を0と混同しない。AI未分析を明示。Cloudflare予備版の候補コードのみ、自宅サーバーバンドルとPR #172への統合は未実施。既存の数値を短くまとめる試験接続であり、AIによる実際の配信内容・新聞生成ではない。

テスト: `node tests/rank-observation-preview.test.cjs`

## フォロワー公開プロフィール取得アダプター（実験版）

Kickの公開channels API（https://docs.kick.com/apis/channels）にはフォロワー総数フィールドが見当たらないため、内部APIは採用しない。公式プロフィールの表示例（https://kick.com/seguidores/about）を参考に、完全な整数のみを受け付ける。19.3K等の略記は未取得。ニコニコの公開プロフィール表示形式は未実測。実際のHTMLからプロフィール領域を抽出する許可済みリーダー、Kickの公式ID照合は未接続。

`createProfileCollector` は注入されたリーダーと永続保存モジュールを接続する。単一同時処理、3秒以上の間隔、アカウント1時間間隔、401/403/429/503でサービス別15分休止、AbortSignal 10秒（リーダー側の対応が必要）。数値不一致、ID不一致、リダイレクト、略記、欠損は保存しない。1時間以内に5000件の収集を保証するものではない。自宅版・画面・自動実行はまだ未接続。

テスト: `node tests/follower-profile.test.cjs`

## フォロワーランキング試験画面

`node ranking-research/export-follower-board.cjs archive.json` で保存済み履歴からランキングJSONを標準出力に生成。UTF-8のJSONファイルとして保存し `ranking-research/follower-board.html` をブラウザで開いて選択する。累計・24時間・7日・30日をサービス別に切替。青／緑・白背景・上位3位を強調。実測値と取得時刻のみ表示し、古い観測値を含む期間は更新待ち。名前照合が未接続のためID表示。データ未取得時は空欄の理由を示す。公開API、ホームページ本体、自宅サーバー、実データ収集は未接続。手動プレビュー専用。

テスト: `node tests/follower-board.test.cjs`

## 自動更新・ローカルAPI試験運用

`node ranking-research/follower-preview-server.cjs archive.json 31995` で起動し http://127.0.0.1:31995/ を開く。保存済み履歴を60秒間隔で読み直し、`GET /api/follower-board` はキャッシュのみ返す。失敗・期限切れは503。手動ファイルを選ぶとそのページの自動取得を停止（再読込で復帰）。ローカル127.0.0.1限定、書き込み・公開・外部CORSなし。実際の収集プロセス、自宅版本体・Cloudflare公開ルートは未接続。大きな履歴の解析負荷は未計測。テスト: `node tests/follower-preview-server.test.cjs`。

## ローカル生成AI接続（レビュー専用）

`createLocalSummarizer({model})` は運用者が選択したローカルモデルを `http://127.0.0.1:11434/api/chat` の構造化出力で呼び出す。https://docs.ollama.com/api/chat と https://docs.ollama.com/capabilities/structured-outputs を参照。入力は掲載・文字起こし利用の両方が許可された同一配信の直近5分以内の区間。観測から3分超は拒否。日本語200字以内の要約・カテゴリ・根拠区間IDを検証してレビュー待ちを返す。根拠IDの存在確認は要約内容の真偽を保証しない。自動公開なし。単一同時実行、30秒休止、45秒タイムアウト、4096コンテキスト、1分keep_aliveは暫定値。ローカルOllamaのクラウド接続も運用者側で無効にし、ローカルにインストールしたモデルだけを使うこと。実機Ollama・Whisper・許可確認・カードへの反映は未接続。テスト: `node tests/local-ai-summary.test.cjs`。

## AI新聞の確認用一括生成

`node ranking-research/review-edition.cjs input.json model kick channelId` で、入力schema:1の observations と transcripts を利用し、選択した1配信のOllama要約と注目度速報を統合した下書きJSONを標準出力へ生成。ニコニコは platform=niconico。UTF-8で保存して `ranking-research/live-review-edition.html` で開く。青緑白背景、サービス別・話題検索、根拠区間IDと取得時刻。順位なしでも単独AI要約を確認可能。最新同一枠・同一観測時刻・両方の許可を要求し、古い結果と曖昧な照合を除外。元の文字起こしは出力に含めないが、AI要約自体は機微情報を含む可能性があるため非公開・管理者確認用のみ。ファイル入力は信頼された収集側が作る前提。実際の文字起こし取得、権利確認、実機Ollama、自動スケジュール、永続記事、公開API・本体への接続は未実装。テスト: `node tests/live-review-edition.test.cjs`。

## 音声ファイルからAI新聞を一括生成（ローカル試験）

`node ranking-research/review-audio.cjs input.json <Python実行ファイル絶対パス> <faster-whisperモデルの絶対パス> <Ollamaモデル名>`。input.jsonはschema:1、observations、selection（platform/channelId）、clip（platform/channelId/streamId/startedAt/observedAt/captureStart/captureEnd/transcriptAllowed/audioPath）を含む、信頼済み収集側の入力。許可と枠・時刻一致を音声読込前に確認。PCM16 mono 16kHz WAV、60秒以内、5MiB上限、CPU int8・2スレッド、ローカルモデル限定、75秒の子プロセスタイムアウト。faster-whisperの事前インストールと変換済みモデルが必要（https://github.com/SYSTRAN/faster-whisper）。文字起こし→Ollama→既存新聞確認画面用JSONを標準出力に生成。配信元からの録音・自動収集、実機モデル・速度の検証は未実施。入力時刻と音声の対応は信頼済み収集側が保証する。出力は非公開レビュー用。テスト: `node tests/audio-edition.test.cjs`。

## 複数配信のAI分析キュー

`createReviewQueue({transcribe,analyze})` に信頼済み最新スナップショット `{observations,clips}` を sync し、tick を呼ぶと1配信ずつ分析する。最大100対象、処理完了から30秒間隔、古い観測（3分超）を除外。許可撤回・枠変更・音声メタデータ変更時はキャッシュを削除し、処理中の結果も採用しない。同じ観測時刻の重複処理なし。snapshot は非公開レビュー用の集計と分析結果のみ返し、文字起こしや音声パスを出力しない。`live-review-monitor.html` でJSONを手動確認できる。実際のスケジューラ、入力供給、永続化、公開は未接続。対象上限・間隔は暫定値。テスト: `node tests/live-review-queue.test.cjs`。

## AI分析の独立常駐サービス（試験）

`node ranking-research/live-review-service.cjs input.json <Python絶対パス> <Whisperモデル絶対パス> <Ollamaモデル名> 31996` で localhost 127.0.0.1:31996 の確認画面を起動。信頼済み入力は schema:1、generatedAt（ミリ秒）、observations、clips。5秒間隔の読込と分析キュー実行、入力60秒超・欠落・破損時は結果非表示。実行中も入力を更新し、許可や音声の変更を検知した結果は破棄。HTTPは読み取り専用、外部公開なし。入力ファイルは収集側が安全に原子的置換し、音声利用許可と実測時刻を保証すること。実際の収集側・自宅PCの起動・モデル速度・本番公開・永続化は未接続。手動ファイル選択時は自動更新停止（再読込で復帰）。テスト: `node tests/live-review-service.test.cjs`。

## 自宅ランキングデータ接続アダプター

`createHomeBridge().build(snapshot, permissions, clips)` は既存 `/api/rankings` 形式のスナップショットからAIサービス向けの schema:1, generatedAt, observations, clips を生成する。ニコニコはユーザー放送ID・コメント/来場者の個別取得時刻、Kickは公式配信者ID・実配信ID・完全取得の短時間チャット件数を使用。短時間件数を累計にしない。古い/部分取得/ID欠損を除外。許可は外部の信頼済み管理データに明示された場合だけ。音声メタデータは枠・観測時刻が一致した場合のみ渡す。ニコニコのチャンネル放送は現段階で対象外。ネットワーク取得・入力ファイル書き込み・実機接続はまだ未実装。テスト: `node tests/home-ai-bridge.test.cjs`。

## 自宅APIからAI入力を定期生成

`node ranking-research/home-ai-bridge-runner.cjs <自宅APIのポート> policy.json ai-input.json` を起動すると、127.0.0.1の `/api/rankings` を取得し5秒休止間隔でAIサービス用JSONを生成する。policy.jsonは信頼済みローカル管理側のschema:1、generatedAt（60秒以内）、permissions、clips。失敗時は空の入力を書き出す。音声収集や利用許可の確認は別途必要。ai-input.jsonを前述のlive-review-service.cjsへ指定。出力先は公開フォルダ外・アクセス制限済みの専用ディレクトリとする。Windowsでの原子的置換、実際のAPIのフィールド・稼働・モデル性能はCIおよび実機検証が必要。5秒ポーリングでも60秒以上前の比較値を保持。テスト: `node tests/home-ai-bridge-runner.test.cjs`。

## 取得時刻の進行とAI処理の整合性

ランキングの取得時刻と文字起こしの観測時刻は別。最新の配信ID・開始時刻が同じで、音声観測時刻が最新のランキング時刻以下かつ3分以内なら、その音声を継続処理できる。音声用の観測にはランキング数値をコピーしない。要約は元の観測時刻を持ち、最新ランキングに付く場合も時刻は書き換えない。許可撤回・再許可、別枠、音声メタデータ変更、期限切れは処理中でも結果を破棄。最新同時刻の音声メタデータが複数ある場合は除外。新しい音声に切り替わる頻度は実機の処理速度に合わせる必要がある。

## 結合検証と許可期限

連携ランナーは管理ポリシー生成時刻+60秒を validUntil として出力し、AI管理サービスはその期限を超えた入力を再読込しても採用しない。連携ランナーが停止した際も許可期限を延長しない。`node tests/live-ai-integration.test.cjs` は実際のローカルHTTP、ファイルの原子的置換、入力監視、分析中のランキング更新、許可撤回をまとめて検証する（Whisper/Ollama自体はテスト用代替）。同一PRの専用CIは古い実行を取り消し、最新版を優先する。実機稼働は別途必要。
