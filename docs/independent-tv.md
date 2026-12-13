# 独自テレビチャンネル（v0.6.0試作）
新ランキングの「独自テレビ」リンクから /rankings/tv へ。ランキング本体のニコニコ・Kick集計は変更しない。
Workerの INDEPENDENT_TV_ENABLED=1、秘密値 INDEPENDENT_TV_TOKEN（32〜128文字の英数字・_・-）、任意の INDEPENDENT_TV_WATCH_URL（公開視聴用HTTPS URL）を設定した場合のみAPI有効。既存D1 KICK_GIFT_DBに独立テーブルを使用、既存テーブルは変更しない。既定無効。開発環境で確認後に有効化する。
OBS専用プラグイン側は放送状態を確認し、10〜15秒ごとに POST /api/independent-tv を HTTPS で送信する。Authorization: Bearer <秘密値>、Content-Type: application/json。秘密値はローカルのみ保管、ブラウザやGitHubに載せない。
例（時刻は実際のUnixミリ秒に差し替える）:
```json
{"schema":1,"observedAt":1800000000000,"live":true,"title":"LIVE配信ランキング速報","startedAt":1799999900000,"schedule":[{"title":"気象情報","from":1800000060000,"to":1800000120000}]}
```
停止時は live=false、startedAt=null、現在の番組名または「放送停止」を送る。45秒間更新されなければ未取得とし、LIVEを維持しない。番組表は最大48件、重複する時間帯は禁止。視聴リンクは管理者の設定値のみ。OBSの配信中状態は一般視聴者が視聴可能であることを保証しない。実サムネイル、同接計測、動画リクエスト、AI速報のOBS連携、プラグイン側のHTTP送信実装・実機テストは次段階。試作は本番未公開。

## サイト内HLS再生（試験版）
MediaMTX v1.22.1向けの独立設定例は `tools/independent-tv/mediamtx.yml`。公式配布のWindows版を別フォルダーに展開し、設定例をコピーして `mediamtx.exe mediamtx.yml` で起動する。OBSはサービス「カスタム」、サーバー `rtmp://127.0.0.1:1935/tv`、ストリームキー空欄。映像H.264、音声AAC、720p/30fps、映像2000kbps、キーフレーム2秒を試験推奨。既存OBSの配信先を意図せず変更しないよう専用プロファイルを作る。ローカル再生は http://127.0.0.1:8888/tv/ 。設定はループバック限定、RTMPはローカル公開者のみ、他の入出力プロトコル無効。管理APIは127.0.0.1:9997のみに限定。外部公開禁止。
公開試験時は映像専用のHTTPSホストからHLSポート8888だけに接続するリバースプロキシを別途設定（1935番・管理APIは公開禁止）。Cloudflare Workerの `INDEPENDENT_TV_MEDIA_ORIGIN` にそのHTTPSオリジンのみを指定し、既存の認証付き状態APIを有効化する。ランキングとは別オリジンを使用。新規接続はユーザー操作時のみ、MediaMTXの内蔵HLS iframe、初期ミュート、全画面許可、放送停止・状態期限切れでiframe削除。10秒の情報更新で再生を再初期化しない。プレイヤーCSPは指定ホストのみ。別配信サイトへのリンクはUIに表示しない。配信元HLS URLそのものへの直アクセスを防ぐDRMや認証は未実装。視聴者への映像到達と同時視聴者数は別途確認が必要。Funnelなどの帯域や利用条件を確認して少人数から試験すること。実機導入・公開・OBSの状態送信はまだ行っていない。
参照: https://mediamtx.org/docs/read/web-browsers 、https://mediamtx.org/docs/publish/obs-studio 、https://mediamtx.org/docs/references/configuration-file

## 自宅配信の自動状態連携
`node tools/independent-tv/status-bridge.mjs --once` でローカルMediaMTXの実際のRTMP受信状態を確認する（送信なし）。通常は10秒間隔、--publishを明示した場合のみ `INDEPENDENT_TV_STATUS_ENDPOINT` のHTTPS `/api/independent-tv` に送信。`INDEPENDENT_TV_TOKEN` はローカル環境変数で設定し、ログやリポジトリに書かない。`INDEPENDENT_TV_METADATA_FILE` は任意のUTF-8 JSON（例: `{"title":"KANACHIN TV","schedule":[]}`、各番組のfrom/toはUnixミリ秒）。放送中の番組表があればそのタイトルを優先。実際のRTMP接続・利用可能状態・開始時刻をMediaMTXのControl APIで確認し、停止は停止として送信、API障害や不明な応答では送信せず45秒でサイトのLIVE表示を期限切れにする。OBSプラグイン本体の変更ではなく独立したローカルブリッジ。配信元映像を再生できることまでは保証しない。自宅PCへの導入と公開経路の実機確認は未実施。参照 https://mediamtx.org/docs/features/control-api

## 同時視聴者（推定）
MediaMTX v1.22.1 のPrometheusメトリクス `hls_sessions{path="tv"}` をループバック9998番から取得する。HLS接続セッション数であり、実人数・再生成功・ユニークユーザー数を保証しない。明示された0だけを0とし、メトリクス欠落・重複・不正値は未取得。取得前後のRTMP配信開始時刻が一致する場合だけ送信し、45秒で期限切れ。収集対象は集計値のみ、視聴者IP・識別子は送信しない。9998番は公開しない。実機でメトリクス形式と視聴接続数の対応を確認してから公開する。参照 https://mediamtx.org/docs/features/metrics

## v22視聴専用レイアウト
独自テレビは `/rankings/tv` の単独ページで表示。ニコニコ・Kickのランキングメニュー、速報、AI報道、共通ヘッダーは読み込まない。最大1280pxの16:9視聴枠、放送情報・推定HLS接続数・実取得時刻からの経過時間・電子番組表を配置。ランキングから遷移した場合は履歴で戻り、直接アクセス時は新ランキングへのリンクを使用。ページ離脱・45秒期限切れでプレイヤーを破棄する。未取得数値は未取得表示。コメント機能・実機再生・本番公開は未完了。

## KANACHIN TV 表示名・右上カード
新ランキングのニコニコ・Kick共通の右側先頭に小型カードを追加。公式イベント画像と各速報は維持。タブ表示名・視聴ページ名は KANACHIN TV に統一。カードは10秒ごとの状態情報取得だけで映像を読み込まない。実際のLIVE・番組名・HLS接続数を表示し、45秒期限切れや取得不能では未取得に戻す。視聴はクリックで専用ページへ。通常ランキングの順位には混ぜない。

## 放送状態の再確認と時刻保護
視聴者数メトリクスの成功・失敗を問わず、LIVE観測後は必ずMediaMTX Control APIを再確認する。再確認が停止なら停止を送信し、API異常や不明な応答なら旧LIVEを再送しない。メタデータは状態取得より先に読み、最終状態取得の実時刻をobservedAtとする。取得時刻の逆行・15秒以上の処理遅延を拒否。視聴者数は同一配信開始時刻・取得順序が確認できた場合のみ付与する。模擬回帰テストを追加。実機検証は未実施。

## LIVEクルーズ（KANACHIN TV内の番組）
独立したランキングタブは追加せず、同一の視聴プレイヤーの下、電子番組表の上に巡回情報欄を追加。登録番組表の各行に任意の `kind: "live-cruise"` を付ける。OBS側の番組制御からローカルメタデータファイルに `cruise: {"platform":"nico","id":"lv123456","name":"配信者名","title":"番組名","position":1,"total":10,"observedAt":1800000000000}` を書く（時刻は実際のUnixミリ秒に置換）。Kickはplatformをkick、idをチャンネルslugにする。観測時刻が放送開始後で送信時点15秒以内、公開表示45秒未満の情報のみ採用。予定表の時間帯だけでは巡回開始を断定しない。メタデータは放送運用側の申告であり映像確認・再配信許可を保証しない。巡回エンジン、OBSプラグイン側の出力、コメント・アンケートは未実装。映像は許可を得たものを共通HLSで放送する方式。\n