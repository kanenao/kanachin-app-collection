# 独自テレビチャンネル（v0.6.0試作）
新ランキングの「独自テレビ」リンクから /rankings/tv へ。ランキング本体のニコニコ・Kick集計は変更しない。
Workerの INDEPENDENT_TV_ENABLED=1、秘密値 INDEPENDENT_TV_TOKEN（32〜128文字の英数字・_・-）、任意の INDEPENDENT_TV_WATCH_URL（公開視聴用HTTPS URL）を設定した場合のみAPI有効。既存D1 KICK_GIFT_DBに独立テーブルを使用、既存テーブルは変更しない。既定無効。開発環境で確認後に有効化する。
OBS専用プラグイン側は放送状態を確認し、10〜15秒ごとに POST /api/independent-tv を HTTPS で送信する。Authorization: Bearer <秘密値>、Content-Type: application/json。秘密値はローカルのみ保管、ブラウザやGitHubに載せない。
例（時刻は実際のUnixミリ秒に差し替える）:
```json
{"schema":1,"observedAt":1800000000000,"live":true,"title":"LIVE配信ランキング速報","startedAt":1799999900000,"schedule":[{"title":"気象情報","from":1800000060000,"to":1800000120000}]}
```
停止時は live=false、startedAt=null、現在の番組名または「放送停止」を送る。45秒間更新されなければ未取得とし、LIVEを維持しない。番組表は最大48件、重複する時間帯は禁止。視聴リンクは管理者の設定値のみ。OBSの配信中状態は一般視聴者が視聴可能であることを保証しない。サイト内再生、実サムネイル、同接計測、動画リクエスト、AI速報のOBS連携、プラグイン側のHTTP送信実装・実機テストは次段階。試作は本番未公開。
