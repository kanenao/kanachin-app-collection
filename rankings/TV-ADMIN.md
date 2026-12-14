# KANACHIN TV 管理者ページ（開発候補）

管理画面: /rankings/tv/admin （本番は未公開）。公開視聴画面: /rankings/tv。

## 初期設定
- WEB_TV_ADMIN_ENABLED=1
- WEB_TV_ADMIN_TOKEN: 32～128文字のランダムな英数字・_・- の秘密値。CloudflareのSecretとして登録し、GitやURLへ保存しない。
- KICK_GIFT_DB: 開発・プレビュー専用D1を使用する。本番DBへ未検証の変更を行わない。
- WEB_TV_METRICS_ENABLED=1: 匿名視聴画面の集計を有効化。
- 各チャンネルの既存有効化フラグ（WEB_TV_ENABLED、INDEPENDENT_TV_ENABLED、LIVE_CRUISE_ENABLED、WEB_TV_SHARED_CRUISE_ENABLED、WEB_TV_SHARED_FEATURE_ENABLED）は維持。管理画面のONは有効化済み機能の放送時間を制御し、秘密値・外部サービスの設定を変更しない。
- 人物特集は管理画面で名前のみ登録。YOUTUBE_DATA_API_KEYは初期設定時にSecretで登録する。手動承認済み固定編成 WEB_TV_SHARED_FEATURE_PLAN がある場合は従来どおり優先するため、名前からの自動編成を使う場合は固定編成を解除する。

## 操作
5チャンネルの毎日放送開始・終了時刻（JST）、有効/停止、情報放送の各番組時間（1～60分、合計120分以内）、動画特集の人物名・15～180分の切替間隔を編集する。開始＝終了は24時間。深夜をまたぐ時間帯も対応する。OBSは視聴ページの公開時間の制御のみで、OBSプロセスを遠隔操作しない。変更は次回API取得で反映される。既存の地震情報優先処理を維持。

## 指標
直近90秒に表示中のブラウザーから届いたheartbeatと、JST当日の匿名ブラウザー単位の訪問数を、チャンネルごと・情報放送の番組種別ごとに集計する。実動画再生・同時視聴人数・個人の実数ではない。ブラウザーの識別子はランダム値、DBには日別HMACのみを保存。IP・個人名・生の識別子は保存しない。未取得と0を混同しない。個別動画単位の視聴履歴、コメント・投票の総合統計、実再生視聴時間、OBS映像の実セッション統計の統合は未実装。

## 検証
tests/web-tv-admin.test.mjs を既存のWeb TV検証workflowに追加。実D1、ブラウザーのモード遷移、外部プレイヤー同期、OBS実機は別途検証が必要。v0.6.0の公開保留を維持。
