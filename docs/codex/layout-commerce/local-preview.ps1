param([ValidateSet('build', 'start', 'dev')][string]$TaskAction = 'start', [switch]$EnableCommerce)

$ErrorActionPreference = 'Stop'
$taskRepo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
Set-Location -LiteralPath $taskRepo
$env:NEXT_PUBLIC_SITE_URL = if ($TaskAction -eq 'dev') { 'http://localhost:3103' } else { 'http://localhost:3102' }
$env:FLOUGHT_DATA_BACKEND = 'sqlite'
$env:FLOUGHT_PERSISTENT_VOLUME = 'true'
$env:FLOUGHT_DATA_DIR = Join-Path $taskRepo '.data\layout-commerce-verification'
$env:NEXT_PUBLIC_SUPABASE_URL = ''
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = ''
$env:SUPABASE_SECRET_KEY = ''
$env:DODO_CHECKOUT_ENABLED = 'false'
$env:FLOUGHT_PRO_READY = 'false'
$env:LIVE_CHECKOUT_ENABLED = 'false'
$env:MIN_WRITER_VERSION = '0'
$env:LAYOUT_COMMERCE_WRITES_ENABLED = 'false'
if ($EnableCommerce) {
  $env:MIN_WRITER_VERSION = '1'
  $env:LAYOUT_COMMERCE_WRITES_ENABLED = 'true'
}

if ($TaskAction -eq 'build') {
  & npm run build
} elseif ($TaskAction -eq 'dev') {
  & npm run dev -- --port 3103
} else {
  & npm run start -- --port 3102
}
exit $LASTEXITCODE
