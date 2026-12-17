# Builds dist\simple-summary-<version>.zip for the Chrome Web Store.
# Only the files the extension needs at runtime go in; manifest.json is at the zip's root.
#   powershell -ExecutionPolicy Bypass -File tools\package.ps1
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content -Raw -Encoding UTF8 (Join-Path $root "manifest.json") | ConvertFrom-Json
$version = $manifest.version

# The runtime files. Tests, docs, prototypes, preview.html and tools are not shipped.
$files = @(
  "manifest.json", "background.js", "gemini.js", "content.js", "card.css",
  "options.html", "options.js", "options.css",
  "icons/icon16.png", "icons/icon32.png", "icons/icon48.png", "icons/icon128.png"
)

# 1. Every file the manifest points at must be in the list (and on disk).
$referenced = @($manifest.background.service_worker, $manifest.options_page)
$referenced += $manifest.icons.PSObject.Properties.Value
$referenced += $manifest.action.default_icon.PSObject.Properties.Value
$referenced += $manifest.web_accessible_resources | ForEach-Object { $_.resources }
foreach ($ref in $referenced) {
  if ($files -notcontains $ref) { throw "manifest.json refers to '$ref', which is not in the package list." }
}
foreach ($f in $files) {
  if (-not (Test-Path (Join-Path $root $f))) { throw "Missing file: $f" }
}

# 2. Never ship something that looks like an API key.
foreach ($f in $files | Where-Object { $_ -notlike "*.png" }) {
  $text = Get-Content -Raw -Encoding UTF8 (Join-Path $root $f)
  if ($text -match "AIza[0-9A-Za-z_\-]{30,}") { throw "Possible API key found in $f. Remove it before packaging." }
}

# 3. Zip with forward-slash paths and manifest.json at the root.
$dist = Join-Path $root "dist"
New-Item -ItemType Directory -Force $dist | Out-Null
$zipPath = Join-Path $dist "simple-summary-$version.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($f in $files) {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $root $f), $f, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
} finally { $zip.Dispose() }

# 4. Report.
$check = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
try {
  "Contents of $(Split-Path -Leaf $zipPath):"
  foreach ($e in $check.Entries) { "  {0,-20} {1,8:N0} bytes" -f $e.FullName, $e.Length }
} finally { $check.Dispose() }
"Version $version, {0:N1} KB: $zipPath" -f ((Get-Item $zipPath).Length / 1KB)
