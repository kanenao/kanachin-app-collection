# Read-only migration preflight. No changes, no service/task stops, no secret output.
param([string]$Root = $PSScriptRoot)
$ErrorActionPreference = 'Stop'
function Read-Sha256([string]$FilePath) {
 $stream=[IO.File]::Open($FilePath,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::ReadWrite)
 $sha=[Security.Cryptography.SHA256]::Create()
 try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant() }
 finally { $sha.Dispose();$stream.Dispose() }
}

function Out-State([string]$Name,[object]$Value) { Write-Output ($Name + '=' + [string]$Value) }
function Hash-State([string]$Name,[string]$Expected) {
    try {
        $f = Join-Path $Root $Name
        if (-not (Test-Path -LiteralPath $f -PathType Leaf)) { Out-State ($Name + '_match') 'MISSING'; return }
        $actual = (Read-Sha256 $f)
        Out-State ($Name + '_match') $(if ($actual -eq $Expected) {'YES'} else {'NO'})
    } catch { Out-State ($Name + '_match') 'UNKNOWN' }
}
try { $Root = (Resolve-Path -LiteralPath $Root).Path.TrimEnd('\') } catch { Out-State 'root' 'UNKNOWN'; exit 2 }
try {
    $current = [Security.Principal.WindowsIdentity]::GetCurrent()
    $admin = [Security.Principal.WindowsPrincipal]::new($current)
    Out-State 'admin_context' ($admin.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))
} catch { Out-State 'admin_context' 'UNKNOWN' }
try {
    $reparse = $false
    $p = Get-Item -LiteralPath $Root -Force
    while ($null -ne $p) { if (($p.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { $reparse = $true }; $p = $p.Parent }
    Out-State 'path_ancestors_reparse' $reparse
} catch { Out-State 'path_ancestors_reparse' 'UNKNOWN' }
Hash-State 'supervisor.cjs' 'cb3d5710ebe0a52c977b236c3ce455c7e2057805fc17227c6fe990002db3b1eb'
Hash-State 'updater.cjs' 'a6f363e13f1e0c760b8efe3729158fa95c5ce593bde10ecdd92a4140e2b97290'
Hash-State 'start.cmd' 'd5126f9571da3049de599df91e06003f86bd79eef28d1ae534b043bc6f0da14e'
Out-State 'start_board_present' (Test-Path -LiteralPath (Join-Path $Root 'start-board.cmd') -PathType Leaf)
try {
    $flag = [Environment]::GetEnvironmentVariable('RANKING_BOARD_ENABLED','User')
    $secret = [Environment]::GetEnvironmentVariable('BOARD_HOME_LINK_SECRET','User')
    Out-State 'board_user_flag' ($flag -eq '1')
    Out-State 'board_user_secret_configured' ([bool]($secret -and $secret.Length -ge 32))
    Remove-Variable secret -ErrorAction SilentlyContinue
} catch { Out-State 'board_user_configuration' 'UNKNOWN' }
function Matches-Root([string]$s) { return [bool]($s -and $s.IndexOf($Root,[StringComparison]::OrdinalIgnoreCase) -ge 0) }
try {
    $nodes = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'")
    $matched = @($nodes | Where-Object { Matches-Root ([string]$_.CommandLine) })
    Out-State 'node_processes_total' $nodes.Count
    Out-State 'node_processes_root_path_match' $matched.Count
    Out-State 'node_processes_unresolved' ($nodes.Count - $matched.Count)
} catch { Out-State 'node_process_check' 'UNKNOWN' }
try {
    $listeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object LocalPort -eq 3001)
    Out-State 'port_3001_listener_count' $listeners.Count
} catch { Out-State 'port_3001_listener_count' 'UNKNOWN' }
try {
    $tasks = @(Get-ScheduledTask | Where-Object {
        @($_.Actions | Where-Object { Matches-Root (([string]$_.Execute) + ' ' + ([string]$_.Arguments) + ' ' + ([string]$_.WorkingDirectory)) }).Count -gt 0
    })
    Out-State 'scheduled_tasks_root_path_match' $tasks.Count
    Out-State 'scheduled_tasks_running' (@($tasks | Where-Object State -eq 'Running').Count)
} catch { Out-State 'scheduled_task_check' 'UNKNOWN' }
try {
    $services = @(Get-CimInstance Win32_Service | Where-Object { Matches-Root ([string]$_.PathName) })
    Out-State 'services_root_path_match' $services.Count
    Out-State 'services_running' (@($services | Where-Object State -eq 'Running').Count)
} catch { Out-State 'service_check' 'UNKNOWN' }
try {
    $w = New-Object -ComObject WScript.Shell
    $links = 0
    foreach ($folder in @([Environment]::GetFolderPath('Startup'),[Environment]::GetFolderPath('CommonStartup'))) {
        if ($folder -and (Test-Path -LiteralPath $folder)) {
            foreach ($f in Get-ChildItem -LiteralPath $folder -Filter '*.lnk' -File) {
                $lnk = $w.CreateShortcut($f.FullName)
                if (Matches-Root (([string]$lnk.TargetPath) + ' ' + ([string]$lnk.Arguments) + ' ' + ([string]$lnk.WorkingDirectory))) { $links++ }
            }
        }
    }
    Out-State 'startup_links_root_path_match' $links
} catch { Out-State 'startup_link_check' 'UNKNOWN' }
Out-State 'scope' 'READ_ONLY; path matches are incomplete, zero is not proof stopped; no install authorized'
