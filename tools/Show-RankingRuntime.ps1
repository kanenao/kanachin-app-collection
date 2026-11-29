param(
    [string]$DataDir = $(if ($env:RANKING_DATA_DIR) { $env:RANKING_DATA_DIR } else { Join-Path (Get-Location) 'data' }),
    [switch]$Watch,
    [ValidateRange(5, 600)][int]$IntervalSeconds = 15,
    [ValidateRange(60, 3600)][int]$StaleSeconds = 150
)
$ErrorActionPreference = 'Stop'
function Get-RankingRuntime {
    param([string]$Path, [int]$MaxAge)
    try {
        $r = Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json
        if ($r.schema -ne 1 -or $r.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid monitor format' }
        foreach ($key in 'checkedAt','rssBytes','heapUsedBytes','heapTotalBytes','uptimeSeconds') {
            if ($null -eq $r.$key -or $r.$key -isnot [ValueType] -or [double]$r.$key -lt 0) { throw "Invalid field: $key" }
        }
        if ($null -ne $r.cpuPercentOneCore -and ($r.cpuPercentOneCore -isnot [ValueType] -or [double]$r.cpuPercentOneCore -lt 0)) { throw 'Invalid CPU value' }
        $time = [DateTimeOffset]::FromUnixTimeMilliseconds([long]$r.checkedAt)
        $age = ([DateTimeOffset]::UtcNow - $time).TotalSeconds
        $state = if ($age -lt -30) { 'CLOCK_MISMATCH' } elseif ($age -gt $MaxAge) { 'STALE' } else { 'FRESH' }
        [pscustomobject]@{
            Status = $state
            Version = $r.version
            CheckedAt = $time.ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss zzz')
            AgeSeconds = [math]::Round($age, 1)
            CPUPercentOneCore = $(if ($null -eq $r.cpuPercentOneCore) { 'PENDING' } else { $r.cpuPercentOneCore })
            RSSMiB = [math]::Round($r.rssBytes / 1MB, 1)
            HeapUsedMiB = [math]::Round($r.heapUsedBytes / 1MB, 1)
            HeapTotalMiB = [math]::Round($r.heapTotalBytes / 1MB, 1)
            UptimeSeconds = $r.uptimeSeconds
        }
    } catch {
        [pscustomobject]@{ Status = 'UNAVAILABLE'; Message = 'Monitor file missing, unreadable or invalid.' }
    }
}
$file = Join-Path $DataDir 'ranking-runtime-v1.json'
do {
    Get-RankingRuntime -Path $file -MaxAge $StaleSeconds
    if ($Watch) { Start-Sleep -Seconds $IntervalSeconds }
} while ($Watch)
