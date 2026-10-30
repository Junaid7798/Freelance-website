param([ValidateSet('build', 'start')][string]$TaskAction = 'start')
$ErrorActionPreference = 'Stop'
$env:NEXT_PUBLIC_SITE_URL = 'http://localhost:3100'
$env:FLOUGHT_DATA_BACKEND = 'sqlite'
$env:FLOUGHT_DATA_DIR = Join-Path (Resolve-Path '.').Path '.data/authentication-verification'
$env:FLOUGHT_PERSISTENT_VOLUME = 'true'
$env:NEXT_PUBLIC_SUPABASE_URL = ''
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = ''
$env:SUPABASE_SECRET_KEY = ''
$env:FLOUGHT_AUTH_SIGNUP_ENABLED = 'false'
$env:FLOUGHT_GOOGLE_AUTH_ENABLED = 'false'
$env:LIVE_CHECKOUT_ENABLED = 'false'
$env:DODO_CHECKOUT_ENABLED = 'false'
$env:FLOUGHT_PRO_READY = 'false'
$env:FLOUGHT_ANALYTICS_ENABLED = 'false'
if ($TaskAction -eq 'build') {
  & 'C:\Users\Junaid\.local\bin\rtk.exe' npm run build
} else {
  & 'C:\Users\Junaid\.local\bin\rtk.exe' npm run start -- --port 3100
}
exit $LASTEXITCODE
