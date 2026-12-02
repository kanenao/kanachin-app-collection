# 自宅サーバー監視と更新高速化（v0.5.139候補）

- ローカル監視: 自宅PCで http://127.0.0.1:3002/ を開く。10秒周期。CPU・メモリ・稼働時間・イベントループ遅延・ジョブ実行状態と次回予定を確認。ポート衝突時はランキング本体を継続。RANKING_MONITOR_PORTで変更可。Tailscale Funnelでポート3002を公開しないこと。
- 更新エンジンは通常の12ファイル配布対象外。現行は起動30秒後、その後15分。fast-update-setup.cjs をダウンロードし、サーバーを停止してから Node.js で実行する。

```cmd
node fast-update-setup.cjs --dry-run "C:\path\to\live-ranking-server-v0.4.7"
node fast-update-setup.cjs "C:\path\to\live-ranking-server-v0.4.7"
```

- 初回10秒、通常60秒。既存のSHA検証、テスト、起動確認、失敗時のロールバックと1時間の失敗版抑止は変更しない。起動は従来のstart.cmd。バックアップsupervisor.cjs.before-fast-updateから停止中に復元可能。GitHub CDNキャッシュ、ダウンロード、検証の時間は別途必要。
- 配信元APIの取得間隔は変更しない。負荷を実測してから個別に調整する。公開ランキングのhealth/APIには監視項目を追加しない。自宅PC実機未確認。
