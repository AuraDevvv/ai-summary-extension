# Runs tests/unit-tests.html in headless Chrome and prints the results.
#   powershell -ExecutionPolicy Bypass -File tools\run-tests.ps1
# Exit code 0 = all tests passed.
$root = Split-Path -Parent $PSScriptRoot
$chrome = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { Write-Error "Google Chrome not found"; exit 2 }

$page = "file:///" + ((Join-Path $root "tests\unit-tests.html") -replace '\\', '/')
$profileDir = Join-Path $env:TEMP "ai-summary-test-profile"

$dom = & $chrome --headless=new --disable-gpu --no-first-run --allow-file-access-from-files `
  "--user-data-dir=$profileDir" --virtual-time-budget=15000 --dump-dom $page 2>$null | Out-String

$summary = [regex]::Match($dom, '<p id="summary"[^>]*>(.*?)</p>').Groups[1].Value
$items = [regex]::Matches($dom, '<li class="(pass|fail)">(.*?)</li>', 'Singleline')
foreach ($m in $items) {
  $text = [System.Net.WebUtility]::HtmlDecode(($m.Groups[2].Value -replace '<[^>]+>', "`n")).Trim()
  Write-Output $text
}
Write-Output ""
Write-Output ("Result: " + $(if ($summary) { $summary } else { "no result (page did not finish)" }))
if ($summary -like "PASS*") { exit 0 } else { exit 1 }
