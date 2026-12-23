# 自宅保存容量の安全な圧縮

## 自動で行うこと
- WindowsのローカルNTFS固定ドライブだけを対象に、専用ギフトJSON保存ディレクトリを既定圧縮に設定します。ファイル形式、拡張子、パス、保存履歴の内容は変えません。
- 既存の日別JSONは、古くて更新が止まり、64KiB～16MiBかつサンプルで圧縮効果が見込める場合だけ、CPU・メモリ負荷の低いときに2分ごとに1ファイル（または1ディレクトリ）を上限に処理します。NTFS非対応、共有ロック、変更中、暗号化、再解析ポイント等はスキップします。
- ファイルを排他で開けるか確認し、圧縮前後のSHA-256と実割当バイト数を測ります。未確認・失敗は削減量に数えません。
- SQLiteのデータ形式は旧版と同じです。WALの残留サイズ目安を16MiBに設定します。SQLite自身の安全な通常チェックポイント/リセットに任せるため、更新中に削除や切り詰めは行いません。
- アクティブなSQLiteデータベース、WAL/SHM、動画・音声・画像、他のデータディレクトリに圧縮処理を実行しません。強制VACUUM、保存期限変更、古いデータの削除もありません。

## 管理・復元
Windows NTFS圧縮はファイルシステムの透過機能です。旧版も普通のJSONとして読み取れます。自動処理の停止は環境変数 `RANKING_ARCHIVE_COMPRESSION=0`（次回起動時から）。圧縮状態は保持され、停止するために展開する必要はありません。必要な場合のみ、サーバー停止中に対象アーカイブファイルの完全パスへ `compact /u "対象JSONファイル"` を実行するとNTFS圧縮を解除できます。ディレクトリへの `compact /u "対象アーカイブディレクトリ"` は新規ファイルの既定属性を戻します。ディスク全体や画像ディレクトリには実行しません。

SQLite本体へのNTFS圧縮はこの機能では行いません。実Windows環境でのSQLite WAL互換性を検証できるまでは、保存データの保護を優先します。大きいSQLiteを圧縮したい場合は、まずサーバーを停止・SQLiteを正常に閉じ、SQLiteのバックアップAPI等で整合性のあるバックアップを作成し、バックアップコピー上で圧縮と `PRAGMA quick_check` を確認してください。実稼働DB、残留WAL、SHMを直接圧縮・削除しないでください。

参考：[Microsoft compact](https://learn.microsoft.com/ja-jp/windows-server/administration/windows-commands/compact)、[SQLite journal_size_limit](https://www.sqlite.org/pragma.html#pragma_journal_size_limit)。
