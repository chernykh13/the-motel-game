$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$destination = Join-Path $root 'little-farm/assets'
New-Item -ItemType Directory -Force -Path $destination | Out-Null
$headers = @{
  'User-Agent' = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36'
  'Referer' = 'https://poly.pizza/'
}
$assets = @{
  'farmhouse.glb' = 'https://static.poly.pizza/507be572-66bd-419e-bf29-265cce2cf724.glb'
  'barn.glb' = 'https://static.poly.pizza/e0ecaf1c-bff4-4f30-9a53-0cf0c1c90deb.glb'
  'henhouse.glb' = 'https://static.poly.pizza/3f01eddc-5941-42f5-acb7-363f9db61fd8.glb'
  'fence.glb' = 'https://static.poly.pizza/e53463b2-c5e8-4734-bc36-9ea8581ab148.glb'
  'silo.glb' = 'https://static.poly.pizza/3944662c-ccdd-440d-94bf-a1e37624a536.glb'
  'windmill.glb' = 'https://static.poly.pizza/4807851f-46d4-4541-ae98-24ec0a525f0c.glb'
  'cow.glb' = 'https://static.poly.pizza/48c5f4af-07d6-4493-a261-0919967afe85.glb'
  'sheep.glb' = 'https://static.poly.pizza/a4bd2c4e-fe71-4dbd-9881-cf3ac8a00bbf.glb'
  'chicken.glb' = 'https://static.poly.pizza/9ba093a4-6525-4f3b-927d-98dca72e1e40.glb'
  'crops.glb' = 'https://static.poly.pizza/2df95a2a-38b4-40dd-ac8d-9b290b550c63.glb'
}
foreach ($asset in $assets.GetEnumerator()) {
  $target = Join-Path $destination $asset.Key
  Write-Host "Downloading $($asset.Key)"
  Invoke-WebRequest -Uri $asset.Value -Headers $headers -OutFile $target
  if (-not (Test-Path $target) -or (Get-Item $target).Length -eq 0) { throw "Asset download failed: $($asset.Key)" }
}
Write-Host "CC0 farm assets ready in $destination"
