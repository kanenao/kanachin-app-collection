# Cloudflare障害時：現URLを維持して自宅ランキングへ

- Cloudflare Workersの無料日次上限では通常Workerを経由するページ/APIが429/1027で停止する。公式資料: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ 。静的アセットの除外パターンはWorkerの実行を必要としないため、トップページ `/` と自宅退避用アセットを静的優先に変更。旧ページ終了のお知らせ、既存サイト更新番号、障害のお詫び、HOMEステータス等は既存ソースからビルド時に生成。管理・投稿・認証・データAPIは既存ルーティングのまま。
- 通常時は元のV23表示。トップまたはV23の既訪問ブラウザで標準Service Workerを登録し、対象の公開ランキング GETナビゲーションのみネットワーク優先で確認。429、5xx、接続不能で専用の小さい退避画面を返す（403保護やその他のページは変更しない）。通常ページの対象APIで利用制限/継続通信障害を検出した時は、自宅の両取得を確認後、同一URLで自宅ランキングを表示。Service Worker未起動なら同じURLの埋め込み表示。通常時は公開APIの応答をそのまま返し、データ・個人情報・通常ページはキャッシュしない。
- 退避中は独立した既存Tailscale公開URL `https://kane-nao.tail7d733c.ts.net/dashboard` を表示（ニコニコ/Kick/統合の路線は各ルート）。自宅が未取得/停止なら正常表示を偽装せず確認中と表示。通常復帰は5分以上の低頻度、連続2回成功、Retry-Afterを尊重。直接開くリンクと通常版を再確認するボタンも残す。追加課金、公開範囲、DNS/Tailscale、DB、安定版変更や自宅再起動は行わない。
- 限界：Cloudflare自体の全面ネットワーク/DNS障害で `workers.dev` が初めての端末に到達不能なら、同じURLから処理は開始できない。トップの静的資産が配信できる限り初回も対応。直接の未訪問ランキング深いURLはWorkerの停止中には制御できないため、トップまたは静的 `/server-status`・直接自宅URLを案内。完全な同一ドメインの冗長化には独立プロキシ/所有ドメインが必要（Tailscale Funnelの名前は `ts.net` のみ: https://tailscale.com/docs/features/tailscale-funnel ）。本番障害を意図的に発生させない。
