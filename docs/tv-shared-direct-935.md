# KANACHINTV 共有コメントの自宅直結（隔離候補）
目的：Cloudflare Free の共有コメント用ポーリングをなくし、閲覧ページは既存 URL のまま、自宅の単一承認済み writer へ接続する。別サービス・追加課金・D1追加・DB複製なし。現行の期限付き edge 公開は期限切れのまま、既存ランキング・掲示板・非公開独自コメント・ウォーキング終了ルーム・安定版manifestは変更しない。このPRはレビュー候補であり、本番有効化ではない。

## 実装済み
- ブラウザ：サーバー側から明示的に directHome935=true を渡す場合だけ、同じ共有コメント欄が正確な自宅 HTTPS URL に接続。CORS、credentials omit、redirect error。第三者 Cookie に依存しない署名チケット（メモリのみ）、公開投稿/通報の明示操作、非表示/閉じたとき停止、従来の再接続・429 backoff・30分更新・公開履歴24h保持を維持。自宅通信不能時 Cloudflare ポーリングへ自動で逆流しない。現在のページは opt-in 値を渡さない。
- Home API候補：日付期限の自動延長ではなく、独立した有効フラグ、commit writer、信頼できる公式ID/番組の現在状態、署名済みの同一ルーム/開始時刻/actor、正確なOrigin/Host、POST限定、CORSの明示許可を検証。一般ユーザーから初期化・管理・イベントルームへの到達不可。既存の dedicated SQLite store の health/read/post/report だけ。公開投稿の匿名ネットワークタグは実ソケット由来（転送ヘッダで偽装不可）。Reverse proxy によって全員が loopback になる場合は保守的に同一ネットワーク扱いし、既存20件/minの上限が働く。生IPは保存しない。Home側最大8並行、10秒ごと100リクエスト/15 session、本文2KiB、5秒受信期限、既存storeの追加制限維持。
- 公式proof候補：現行home ranking frameの公開スキーマ（ニコuser/channel、KickのviewerObservationVerified287・viewerBroadcasterId288・viewerObservedAt287）を確認し、正確なsource・時刻・配信開始・所有者から厳格に投影するアダプタを追加。取得範囲外・重複・古い情報・非LIVEは不明として拒否する。2分前などの粗い値を現在値へ更新しない。固定ページのoffline履歴は別の公式proofが必要。
- 実 stable v1.4.11 bundle SHA256固定の埋込みSQLiteモジュールを一時ディレクトリに抽出し、独立した2閲覧者、同室共有/異室拒否、番組終了/不一致/期限切れ、更新、通報、公開停止、偽造、サイズ、actual Node HTTP adapter と過負荷をテスト。本番投稿なし。
- 実クライアント24h仮想通信量テスト：無変化1,515件/閲覧者、毎回更新7,273件/閲覧者（従来同条件7,273 Worker requests）。direct のチャット用 Worker fetch は0、homeのみ。CORS preflightもhome。既存ランキングや番組取得のWorker利用は別であり、アカウント全体100,000件に関する保証ではない。自宅障害時最大4回で停止、Workerへのfallbackなし。

## 本番反映前の必須確認（未完了）
1. 実機v1.4.11の既存committed writerに新HTTPルートを限定統合。新しいSQLite writerを開かず、既存の署名付きloopback relayを用いる。新バージョンのsole-writer gate/バックアップ/rollback/実機setupは別承認。証明公開フラグがない限り503。
2. 自宅公式取得の独立したidentity/program proof callbackを接続。固定配信者は公式所有者確認、通常番組は各操作で既存30秒/90秒の鮮度・正確な開始時刻・LIVEを厳格に検証。クライアント由来IDやCloudflare経由の再ポーリングで代用しない。未取得は投稿不可。proof projectionのfixtureはPASS、実home frameのフィールドは確認済みだが、本番の既存writer接続・全配信者/オフライン履歴カバーは未検証。
3. 公開用HTTPアダプタのTailscale ingress実Host/TLS/Origin/実IP粒度・CORS/CSPを確認、既存coreと共存する負荷試験、ブラウザ実2context PC/スマホ、異常時ランキング独立動作・停止と復帰。専用鍵ドメイン分離、旧actorブロック継続性（別actor namespaceのため要検証）を確認。無条件常時公開しない。
4. 承認された実機とWebの段階的な切替のみ。旧edge経路を自動復活させない。旧期限や予算制約の解除・新しい有料サービス・公開設定・本番再起動・stable昇格は今回行わない。

## 追加：現実のv1.4.11ソース統合レビュー
隔離ビルドで安定版bundleをSHA固定し、既存の `activeGiftSource193` に唯一のルーティングanchorを追加。既存collectorの `publicRows` を直接（in-memory）参照し、ニコ生は各番組の `nicoObservedAt` を個別に検証する（古い持越行に最新フレームの時刻を付けない）。Kickは公式の元行 `kickBroadcasterId` と開始時刻。既存機能の表示用変換・外部補記事項は照合には使わない。Homeの実際のcommitted writerは `committedWriter921()`、新専用routeは既存loopback signed relayを呼ぶだけで、同じ専用SQLiteを利用。試験用ネットワーク遮断、旧バージョンへのpointer・承認前・revoke後503、実機相当子プロセス、本物の既存DB初期化・通報管理経路・HTTP health維持の隔離試験は合格済み。レビューbundleは安定版として配布しない。

Webは `TV_SHARED_CHAT_DIRECT_ENABLED=1` を明示設定した時だけ direct モード、既存 `TV_SHARED_CHAT_PAUSED=1` を尊重、CSPの通信先を自宅の正確なHTTPS originに限定する。自宅側は `RANKING_TV_CHAT_DIRECT_ENABLED=1` と既存共有有効フラグ、sole writer、専用鍵が必要。独立停止は `RANKING_TV_CHAT_DIRECT_PAUSED=1`。いずれも未設定のまま。既存試験の期限は触らない。Windows CRLFで既存166k HTML上限の回帰を確認、入力改行をLFへ正規化し、同じ共有ソースで両OSのバイト上限内（direct HTML 165789文字、gzip51421 bytes）。

Direct主体の署名済み匿名actor tokenをブラウザのファーストパーティ保存に24hの有効期限付きで留める。旧独自コメントは一切読み書きしない。新しいページ/ルームでも同一actorの管理停止を適用し、匿名名は部屋別。ユーザーが保存を消すと新規actorになるためソケット単位制限と全体制限も継続。旧edge actor namespaceと異なるため、旧試験の24h停止中のユーザーが移行で停止回避できないよう、旧試験終了から24hの満了（1/4 00:50 JST）を待つか、管理者権限で該当の未満了blockがないことを実際に確認するまで公開切換不可。既存履歴を削除しない。Tailscaleの実運用でHost/CORS/負荷を確認し、安定版の新バージョン候補・検証を改めて作成する必要あり。

### v1.4.12 review artifact (not published)
旧v1.4.11 bundleから明示的なバージョン文字列だけv1.4.12に更新した review 候補を生成。旧0.4.7 updater実物のmanifest検証・unpack・全offline testFiles成功、synthetic committed writer 1.4.12で旧pointer/commit/revoke・チャット／ランキングhealthの隔離実行に合格。元のv1.4.11安定manifest、旧データ、addonを変更しない。新しいWeb版・開発履歴の一括反映はさらに検証が必要で、stableへの昇格なし。

### 1/3 05:58 一括レビュー（履歴・自宅復旧間隔）
#934履歴修正をレビュー枝に同時取り込み、実home addonの既存静的履歴92件を保持したまま、20270103 05:44までに公開GitHub first-parentから確認した49件を追加。取得範囲のみ明記（残り未確認）。現在mainの4件も一次コミットの変更内容を確認して具体的な日本語を追加。Web側ビルダーは既存動作を利用。新しいreview addonは既存dashboard workerの静的履歴fragment/version/部分取得表示だけを差し替え、ソース・ハッシュ・2MiB制限を検証。レビューruntimeの実/dashboard上で現在のタイトル・旧履歴・v1.4.12表示を確認。現行addon・manifest・サーバーは未変更。

Kick公式APIの純粋なtimeoutのみ、未更新かつ従来300秒の待機が適用される時30/60/120/300秒に段階的復帰。既存15秒成功周期・HTTP401/403/429等・Retry-After・token/不明エラー・他サービスは不変。旧updaterの512KiBファイル上限によりserver.cjsへの直接追加を拒否し、余裕のある既存live-stats.cjsのcompiled-source hookへ同じ厳格patchを統合。実v1.4.12 review bundle旧updater全offline test、actual home sole writer/SQLite/rollback guard/dashboard/healthテスト合格。CIはPlaywrightが非対応だったubuntu-latest(26.04)から公式対応runner ubuntu-24.04へ固定し、Windows2025も独立実行。試験結果がそろうまで公開しない。
