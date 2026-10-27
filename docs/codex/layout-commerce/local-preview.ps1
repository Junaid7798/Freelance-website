param([ValidateSet('build', 'start')][string]$TaskAction = 'start')

$ErrorActionPreference = 'Stop'
$taskRepo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
Set-Location -LiteralPath $taskRepo
$env:NEXT_PUBLIC_SITE_URL = 'http://localhost:3102'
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

if ($TaskAction -eq 'build') {
  & npm run build
} else {
  & npm run start -- --port 3102
}
exit $LASTEXITCODE
