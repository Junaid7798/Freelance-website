$ErrorActionPreference = 'Stop'
$taskWorkspace = (Resolve-Path '.').Path
$taskQaPath = Join-Path $taskWorkspace 'src/app/studio/visual-system-check'
$taskArchivePath = Join-Path $taskWorkspace 'docs/visual-polish-2026-10-26/qa-source'
$taskResolvedQa = (Resolve-Path -LiteralPath $taskQaPath).Path
if ($taskResolvedQa -ne $taskQaPath) { throw 'Unexpected QA source path.' }
New-Item -ItemType Directory -Force -Path $taskArchivePath | Out-Null
foreach ($taskFile in @('page.tsx', 'fixtures.ts')) {
  $taskSource = Join-Path $taskResolvedQa $taskFile
  Copy-Item -LiteralPath $taskSource -Destination (Join-Path $taskArchivePath "$taskFile.txt")
  Remove-Item -LiteralPath $taskSource
}
Remove-Item -LiteralPath $taskResolvedQa
$taskTypesPath = Join-Path $taskWorkspace '.next/dev/types'
if (Test-Path -LiteralPath $taskTypesPath) {
  $taskResolvedTypes = (Resolve-Path -LiteralPath $taskTypesPath).Path
  if ($taskResolvedTypes -ne $taskTypesPath) { throw 'Unexpected generated types path.' }
  Write-Output "Clearing only generated types: $taskResolvedTypes"
  Remove-Item -LiteralPath $taskResolvedTypes -Recurse -Force
}
$taskStaleReport = Join-Path $taskWorkspace 'docs/visual-polish-2026-10-26/captures/results-signal-v1.json'
if (Test-Path -LiteralPath $taskStaleReport) { Remove-Item -LiteralPath $taskStaleReport }
Write-Output 'QA sources archived; persistent data preserved.'
