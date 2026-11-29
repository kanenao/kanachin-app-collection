# 自宅サーバーの負荷監視（v0.5.102候補）

ランキングサーバー自身の Node.js プロセスを監視します。Windows PC 全体の負荷ではありません。外部 API の追加呼び出しはありません。

起動時と60秒ごとに `data/ranking-runtime-v1.json` を上書きします。RANKING_DATA_DIR を設定している場合はそのディレクトリ内に保存されます。

## Windowsで確認する方法

サーバーを展開したフォルダーの PowerShell で以下を実行してください。

```powershell
$dir = if ($env:RANKING_DATA_DIR) { $env:RANKING_DATA_DIR } else { ".\data" }
$r = Get-Content (Join-Path $dir "ranking-runtime-v1.json") -Raw | ConvertFrom-Json
[pscustomobject]@{
  Version = $r.version
  CheckedAt = [DateTimeOffset]::FromUnixTimeMilliseconds($r.checkedAt).ToLocalTime()
  CPUPercentOneCore = $r.cpuPercentOneCore
  RSSMiB = [math]::Round($r.rssBytes / 1MB, 1)
  HeapUsedMiB = [math]::Round($r.heapUsedBytes / 1MB, 1)
  HeapTotalMiB = [math]::Round($r.heapTotalBytes / 1MB, 1)
  UptimeSeconds = $r.uptimeSeconds
}
```

- CPUは論理コア1個を100%とする測定値です。複数コアを使うと100%を超えることがあります。
- 起動直後はCPU使用率が未取得（null）です。最初の60秒間隔の測定後に値が入ります。
- RSSはプロセス全体の常駐メモリ、ヒープはJavaScriptの管理メモリです。
- 確認時刻が古い場合、現在稼働中とは判断しないでください。
- このファイルは一般公開・管理者APIへの送信を行いません。Windowsのファイルアクセス権は運用者が管理してください。
- 保存に失敗してもランキング収集を継続します。監視ログは最大10分に1回の警告に制限します。

現時点では開発候補です。安定版マニフェストは変更していません。公開後も実機でファイルの更新時刻と負荷を確認してください。
