# 現行 1.4.6 向け掲示板・共有チャット隔離候補（本番利用不可）

現在の stable v1.4.6 bundle SHA256 e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06 の実際の埋め込み board module と #772 の不変 chat module から決定的に生成。新カテゴリは新規スレのみに印を付け、旧カテゴリ保存スレは閲覧専用。既存 pending/投稿、可逆非公開、管理者ID、通報、次スレ、レス承認は保持。新規スレ＋No.1の公開状態は同一トランザクション。既存DBの追加カラムは default 0、旧モジュールで再度開ける。個別フラグのほか独立した committedWriter callback が厳密 true の場合のみ capability を返す。署名済み新DB初期化・読取・投稿・通報・期限処理は committedWriter true の時のみ、drain/停止/false 時は閉鎖。Cloudflare側に記録しない。

#783 は 1.4.3 fixture 用であり、そのまま現在のPCに適用しない。この候補は現行版に合わせてデータ互換を検証した**ソースだけ**。生成するのは隔離モジュールで、配布版やstable manifestは作らない。本番の supervisor 1.1.0 が確実な sole writer / committed pointer から callback を提供できるか未確認。False/unavailable で閉じる。実機の署名・専用鍵/ACL・既存保存・ポート・起動/停止範囲・ロールバック確認、明示の保守承認を得るまではインストールしない。既存キー流用・実投稿・DB初期化をしない。

テスト環境：Node24、独立temp SQLite、実HTTP localhost。旧保存スレ読み取り、既存 pending、カテゴリ別自動公開、返信承認、フラグ失効・旧版再オープン、committed前の初期化拒否・ファイル未作成、署名確認・drain後拒否 PASS。正規 Windows/Linux CI で再確認する。
