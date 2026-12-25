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
  Write-Host "Downloading $relative"
  Invoke-WebRequest -Uri $parts[1] -OutFile $target
  if (-not (Test-Path $target) -or (Get-Item $target).Length -eq 0) { throw "Asset download failed: $relative" }
}
Write-Host "Quaternius CC0 assets ready in $destination"
