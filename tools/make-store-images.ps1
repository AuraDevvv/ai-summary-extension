# Makes the Chrome Web Store images in store\:
#   screenshot-1.png … screenshot-5.png (1280x800), promo-small.png (440x280), promo-marquee.png (1400x560)
# Step 1 captures real UI screenshots into store\raw\ (the card from preview.html in Chrome,
# the Settings page from the real extension loaded in Microsoft Edge, because Chrome no
# longer allows --load-extension). Step 2 renders store\shots.html at each exact size.
#   powershell -ExecutionPolicy Bypass -File tools\make-store-images.ps1
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root  = Split-Path -Parent $PSScriptRoot
$store = Join-Path $root "store"
$raw   = Join-Path $store "raw"
New-Item -ItemType Directory -Force $raw | Out-Null
$tmp   = Join-Path $env:TEMP "simple-summary-store-images"
New-Item -ItemType Directory -Force $tmp | Out-Null

$chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$edge   = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { throw "Google Chrome not found." }
if (-not $edge) { throw "Microsoft Edge not found (needed for the Settings screenshot)." }

function Get-Url([string]$path) { "file:///" + ($path -replace "\\", "/") }
function Invoke-Shot([string]$browser, [string]$url, [int]$w, [int]$h, [string]$out, [string[]]$extra = @()) {
  if (Test-Path $out) { Remove-Item $out -Force }
  $argv = @("--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--allow-file-access-from-files",
            "--force-prefers-reduced-motion", "--user-data-dir=$tmp\profile-$(Split-Path -Leaf $browser)",
            "--window-size=$w,$h", "--virtual-time-budget=6000", "--screenshot=$out") + $extra + @($url)
  Start-Process -FilePath $browser -ArgumentList $argv -Wait -WindowStyle Hidden
  if (-not (Test-Path $out)) { throw "No screenshot made: $out" }
}

# 1a. Card states from preview.html (the real content.js + card.css with sample data)
$preview = Get-Url (Join-Path $root "preview.html")
foreach ($state in "result", "detailed", "loading", "empty") {
  Invoke-Shot $chrome "$preview`?state=$state&bare" 1280 800 (Join-Path $raw "$state.png")
  "raw: $state"
}

# 1b. Settings page inside the real extension (Edge)
$edgeProfile = Join-Path $tmp "edge-ext-profile"
if (Test-Path $edgeProfile) { Remove-Item -Recurse -Force $edgeProfile }
Start-Process -FilePath $edge -Wait -WindowStyle Hidden -ArgumentList @("--headless=new", "--disable-gpu", "--no-first-run",
  "--user-data-dir=$edgeProfile", "--load-extension=$root", "--virtual-time-budget=3000", "--dump-dom", "about:blank")
$prefs = Get-Content -Raw (Join-Path $edgeProfile "Default\Secure Preferences") | ConvertFrom-Json
$id = ($prefs.extensions.settings.PSObject.Properties | Where-Object { $_.Value.path -eq $root }).Name
if (-not $id) { throw "Edge did not load the extension." }
$argv = @("--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--force-prefers-reduced-motion",
          "--user-data-dir=$edgeProfile", "--load-extension=$root", "--window-size=1280,800", "--virtual-time-budget=6000",
          "--screenshot=$(Join-Path $raw 'settings.png')", "chrome-extension://$id/options.html")
Start-Process -FilePath $edge -ArgumentList $argv -Wait -WindowStyle Hidden
"raw: settings"

# 2. Final images at their exact sizes
$shots = Get-Url (Join-Path $store "shots.html")
$targets = @(
  @("shot1", 1280, 800, "screenshot-1.png"), @("shot2", 1280, 800, "screenshot-2.png"), @("shot3", 1280, 800, "screenshot-3.png"),
  @("shot4", 1280, 800, "screenshot-4.png"), @("shot5", 1280, 800, "screenshot-5.png"),
  @("tile", 440, 280, "promo-small.png"), @("marquee", 1400, 560, "promo-marquee.png")
)
foreach ($t in $targets) {
  $out = Join-Path $store $t[3]
  Invoke-Shot $chrome "$shots`?scene=$($t[0])" $t[1] $t[2] $out
  $img = [System.Drawing.Image]::FromStream((New-Object System.IO.MemoryStream (,[System.IO.File]::ReadAllBytes($out))))
  $ok = ($img.Width -eq $t[1]) -and ($img.Height -eq $t[2])
  "{0,-18} {1}x{2} {3}" -f $t[3], $img.Width, $img.Height, $(if ($ok) { "OK" } else { "WRONG SIZE" })
  $img.Dispose()
  if (-not $ok) { throw "$($t[3]) is not $($t[1])x$($t[2])." }
}
