# 公式イベント自動取得・試験運用

このディレクトリは開発候補。既存の自宅サーバーやCloudflareの公開ランキングへは未接続。

## Windows / Node.js 22

```powershell
node development/official-event-discovery.test.cjs
node development/official-event-rankings.test.cjs
node development/official-event-runner.cjs --once
```

提供済みHTMLとJSONを手元に保存している場合は、各テストにファイルパスを引数として渡せる。定期試験は `node development/official-event-runner.cjs`。終了は Ctrl+C。既定の保存先は development/data/official-events.json、環境変数 NICO_EVENT_STATE で変更できる。単一プロセスで運用すること。

- 公式一覧を5分間隔、開催中イベントを1件ずつ60秒以上の間隔で更新する（イベントごとの間隔は件数と通信時間に依存）。
- 1ページ24件、最大125ページ。件数の変化・ユーザー重複・不正応答は拒否し、前回成功データを残す。
- 401/403/429では15分休止。通信タイムアウト15秒、ページ間250ms。認証や公開制限を回避しない。
- 公式一覧のHTMLがJavaScript描画前で空の場合は取得エラーにする。実際の一覧APIはまだ未特定。
- 広告／ギフトは別々のイベントスコア。金銭収益や番組単位の広告・ギフト総数とはみなさない。
- 初回・15分超の比較はWAIT。終了や一覧から消えたイベントは新規取得対象外とし保存値を維持する。保存値は公式確定順位とは限らない。
- 出力を公開する前に既存サーバーのイベントカタログ・速報・キャッシュ・鮮度表示へ接続し、同じイベントを二重取得しないようにする。マニフェストは変更していない。

実API通信、Windows上の動作、既存サーバーへの接続は未検証。
