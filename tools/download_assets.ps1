$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$destination = Join-Path $root 'little-farm/assets'
$manifest = Join-Path $PSScriptRoot 'cc0_assets.txt'
foreach ($line in Get-Content $manifest) {
  if ([string]::IsNullOrWhiteSpace($line)) { continue }
  $parts = $line.Split('|', 2)
  if ($parts.Length -ne 2) { throw "Invalid asset manifest line: $line" }
  $relative = $parts[0].Replace('/', [IO.Path]::DirectorySeparatorChar)
  $target = Join-Path $destination $relative
  $folder = Split-Path -Parent $target
  New-Item -ItemType Directory -Force -Path $folder | Out-Null
  if ((Test-Path $target) -and ((Get-Item $target).Length -gt 0)) {
    Write-Host "Using cached asset $relative"
    continue
  }
  Write-Host "Downloading $relative"
  $downloaded = $false
  for ($attempt = 1; $attempt -le 6; $attempt++) {
    try {
      Invoke-WebRequest -Uri $parts[1] -OutFile $target -TimeoutSec 60
      if ((Test-Path $target) -and (Get-Item $target).Length -gt 0) {
        $downloaded = $true
        break
      }
      throw "Downloaded asset is empty: $relative"
    } catch {
      if ($attempt -eq 6) { throw "Asset download failed after 6 attempts: $relative. $($_.Exception.Message)" }
      Write-Warning "Asset download attempt $attempt failed for $relative. Retrying shortly."
      Remove-Item $target -Force -ErrorAction SilentlyContinue
      Start-Sleep -Seconds ([Math]::Min(30, 3 * $attempt))
    }
  }
  if (-not $downloaded) { throw "Asset download failed: $relative" }
}
Write-Host "Quaternius CC0 assets ready in $destination"
