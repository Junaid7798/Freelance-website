param([ValidateSet('build', 'start')][string]$TaskAction = 'start')
$ErrorActionPreference = 'Stop'
$env:NEXT_PUBLIC_SITE_URL = 'http://localhost:3100'
$env:FLOUGHT_DATA_DIR = Join-Path (Resolve-Path '.').Path '.data/visual-polish-verification'
$env:FLOUGHT_PERSISTENT_VOLUME = 'true'
$env:NEXT_PUBLIC_SUPABASE_URL = ''
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = ''
$env:SUPABASE_SECRET_KEY = ''
$env:FLOUGHT_ENABLE_PAID_PLANS = 'false'
$env:FLOUGHT_ENABLE_CHECKOUT = 'false'
if ($TaskAction -eq 'build') {
  & 'C:\Users\Junaid\.local\bin\rtk.exe' npm run build
} else {
  & 'C:\Users\Junaid\.local\bin\rtk.exe' npm run start -- --port 3100
}
exit $LASTEXITCODE
