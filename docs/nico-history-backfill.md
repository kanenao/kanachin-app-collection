# ニコニコ生放送：過去ギフト・広告pt補完（試験）
参照: https://nicodb.net/ および https://nicodb.net/streamer/{userId} の配信履歴。
公式データを優先し、番組IDごと・指標ごとに公式保存値が存在しない場合のみ、利用許可を確認した外部履歴を使用する。公式の0は未取得ではない。終了から1時間未満の番組、将来終了日時、未知のID、所有者不一致、矛盾する同一バッチ内の番組は補完対象にしない。番組の同一ポイントを合算しない。外部履歴は別SQLiteに保存し、既存の公式保存値を変更しない。公式値が後日取得された場合には補完値ではなく公式値を用いる。
 
入力は許可された番組単位データを正規化したJSON（schema=1、source="nicodb.net"、rows配列）。各行は id（lv付き）、owner（user:数字）、name、startedAt、endedAt、observedAt（Unixミリ秒）、gift、advertising（非負整数またはnull）、source（対応する配信者履歴URL）。月間・年間の集計値を混ぜない。未取得はnullで、0と区別する。
 
管理者が利用条件を確認した後、自宅PCの RANKING_DATA_DIR を設定し、NICODB_IMPORT_AUTHORIZED=1 を明示して node tools/nico-history-backfill.cjs import FILE を実行する。node tools/nico-history-backfill.cjs report で公式保存分と補完分を別表示する統合ランキングJSONを生成する。公式DBは読み取り専用。保存開始日時の代わりに最古の既知観測/過去番組開始を含む範囲（since）を返すため、公開表示では集計対象開始の参考値とする。完全な過去全期間を保証しない。
 
公開API・自動収集・転載の可否は未確認。無断の全件巡回は実装しない。実データ投入・本番API/画面への接続は未実施。広告ptは現金収益に換算しない。ニコデブ補完値からギフト受領者・ギフト種類・速報を推測しない。

## 月間ランキングHTMLの照合
保存した月間ページは `python tools/nicodb_monthly.py FILE` で配信者ID・年月・ギフトpt・広告pt・配信回数を抽出できる。1ページ最大100件。行ID monthly-streaming-* は番組IDではない。出力は monthly-reference-only として隔離し、公式集計と直接加算しない。配信者別の番組履歴を確認する対象の選定に使う。複数ページの取得・自動巡回は未実装。提供された2026年12月のHTML（100行）で抽出確認済み。実データはリポジトリに保存しない。
