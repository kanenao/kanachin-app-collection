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
MediaMTX v1.22.1向けの独立設定例は `tools/independent-tv/mediamtx.yml`。公式配布のWindows版を別フォルダーに展開し、設定例をコピーして `mediamtx.exe mediamtx.yml` で起動する。OBSはサービス「カスタム」、サーバー `rtmp://127.0.0.1:1935/tv`、ストリームキー空欄。映像H.264、音声AAC、720p/30fps、映像2000kbps、キーフレーム2秒を試験推奨。既存OBSの配信先を意図せず変更しないよう専用プロファイルを作る。ローカル再生は http://127.0.0.1:8888/tv/ 。設定はループバック限定、RTMPはローカル公開者のみ、他の入出力プロトコル無効。管理APIは無効。
公開試験時は映像専用のHTTPSホストからHLSポート8888だけに接続するリバースプロキシを別途設定（1935番・管理APIは公開禁止）。Cloudflare Workerの `INDEPENDENT_TV_MEDIA_ORIGIN` にそのHTTPSオリジンのみを指定し、既存の認証付き状態APIを有効化する。ランキングとは別オリジンを使用。新規接続はユーザー操作時のみ、MediaMTXの内蔵HLS iframe、初期ミュート、全画面許可、放送停止・状態期限切れでiframe削除。10秒の情報更新で再生を再初期化しない。プレイヤーCSPは指定ホストのみ。別配信サイトへのリンクはUIに表示しない。配信元HLS URLそのものへの直アクセスを防ぐDRMや認証は未実装。視聴者への映像到達と同時視聴者数は別途確認が必要。Funnelなどの帯域や利用条件を確認して少人数から試験すること。実機導入・公開・OBSの状態送信はまだ行っていない。
参照: https://mediamtx.org/docs/read/web-browsers 、https://mediamtx.org/docs/publish/obs-studio 、https://mediamtx.org/docs/references/configuration-file
