# Read-only diagnostic; run as the normal Windows user. No elevation or writes.
$ErrorActionPreference = 'Stop'
function Check($Name,[scriptblock]$Test) {
 try { if (& $Test) { Write-Host "$Name PASS" } else { Write-Host "$Name CHECK" } } catch { Write-Host "$Name UNVERIFIED" }
}
function FixedHash($Path,$Expected) {
 (Test-Path -LiteralPath $Path -PathType Leaf) -and ((Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() -eq $Expected)
}
Write-Host 'KANACHIN Ranking V23 - read-only readiness'
$collector = $null; $supervisor = $null; $root = $null
try {
 $listener = @(Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess -Unique)
 if ($listener.Count -eq 1) {
  $collector = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener[0])"
  if ($collector.Name -eq 'node.exe' -and $collector.CommandLine -match '(?i)(?:"([^"]+\\\.updates\\v1\.4\.2\\server\.cjs)"|([^\s"]+\\\.updates\\v1\.4\.2\\server\.cjs))\s*$') {
   $running = if ($Matches[1]) { $Matches[1] } else { $Matches[2] }
   $root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $running))
   $supervisor = Get-CimInstance Win32_Process -Filter "ProcessId=$($collector.ParentProcessId)"
  }
 }
} catch {}
Check 'Collector health v1.4.2' {
 $h = Invoke-RestMethod -Uri 'http://127.0.0.1:3001/health?summary=1' -TimeoutSec 5
 $h.server -eq 'LIVE Ranking Server' -and $h.mode -eq 'hybrid-v1.4.2'
}
Check 'V23 preview 3005' {
 $r = Invoke-WebRequest -UseBasicParsing -Method Head -Uri 'http://127.0.0.1:3005/dashboard' -TimeoutSec 5
 $r.StatusCode -eq 200 -and $r.Headers['x-home-frontend'] -eq 'v23-shared-readonly'
}
Check 'Collector process identity' {
 $root -and (FixedHash $running '1dbecfd1e073e43e4cd09f7ddb1ac57e565b83b8682462b2486ec2ae439befd9')
}
Check 'Supervisor parent identity' {
 $root -and $supervisor -and $supervisor.Name -eq 'node.exe' -and $supervisor.CommandLine -match '(?i)(?:^|[\\/\s"])supervisor\.cjs"?\s*$' -and (FixedHash (Join-Path $root 'supervisor.cjs') 'cb3d5710ebe0a52c977b236c3ce455c7e2057805fc17227c6fe990002db3b1eb') -and (FixedHash (Join-Path $root 'updater.cjs') 'a6f363e13f1e0c760b8efe3729158fa95c5ce593bde10ecdd92a4140e2b97290')
}
Check 'Same process owner' {
 if (!$collector -or !$supervisor) { return $false }
 $a = Invoke-CimMethod -InputObject $collector -MethodName GetOwnerSid
 $b = Invoke-CimMethod -InputObject $supervisor -MethodName GetOwnerSid
 $a.ReturnValue -eq 0 -and $b.ReturnValue -eq 0 -and $a.Sid -eq $b.Sid -and $a.Sid -eq [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
}
Check 'Existing rollback files' {
 if (!$root) { return $false }
 $active = Get-Content -LiteralPath (Join-Path $root '.updates\active.json') -Raw | ConvertFrom-Json
 $active.version -eq '1.4.2' -and (Test-Path -LiteralPath (Join-Path $root '.updates\v1.4.2\server.cjs') -PathType Leaf) -and (Test-Path -LiteralPath (Join-Path $root 'start-no-update.cmd') -PathType Leaf)
}
Check 'Update folder ACL readable' {
 if (!$root) { return $false }
 [bool](Get-Acl -LiteralPath (Join-Path $root '.updates'))
}
Write-Host 'No files or settings changed. CHECK/UNVERIFIED is not permission to update.'
