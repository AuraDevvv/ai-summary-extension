# Builds icons/icon16.png, icon32.png, icon48.png and icon128.png:
# an indigo gradient circle (#1E0F6B -> #2A17B5) with the white four-point
# spark used in the card header. Re-run any time:
#   powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
Add-Type -AssemblyName System.Drawing

$outDir = Join-Path (Split-Path -Parent $PSScriptRoot) "icons"
New-Item -ItemType Directory -Force $outDir | Out-Null

foreach ($size in 16, 32, 48, 128) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)

  # Circle with a diagonal indigo gradient
  $inset = [Math]::Max(0.5, $size / 64)
  $circle = New-Object System.Drawing.RectangleF $inset, $inset, ($size - 2 * $inset), ($size - 2 * $inset)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $circle, `
    ([System.Drawing.Color]::FromArgb(255, 0x1E, 0x0F, 0x6B)), `
    ([System.Drawing.Color]::FromArgb(255, 0x2A, 0x17, 0xB5)), 45.0
  $g.FillEllipse($brush, $circle)

  # Spark: the card's SVG path (24-unit box), scaled and centred.
  # Small icons get a bigger spark so it stays readable.
  $scaleFrac = if ($size -le 16) { 0.70 } elseif ($size -le 32) { 0.64 } else { 0.58 }
  $s = $size * $scaleFrac / 20.0           # the spark spans 20 of the 24 units
  $ox = $size / 2.0 - 12 * $s
  $oy = $size / 2.0 - 12 * $s
  function P([double]$x, [double]$y) { New-Object System.Drawing.PointF ([float]($ox + $x * $s)), ([float]($oy + $y * $s)) }

  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddBezier((P 12 2),  (P 12.4 6.9),  (P 14.6 10.1), (P 22 12))
  $path.AddBezier((P 22 12), (P 14.6 13.9), (P 12.4 17.1), (P 12 22))
  $path.AddBezier((P 12 22), (P 11.6 17.1), (P 9.4 13.9),  (P 2 12))
  $path.AddBezier((P 2 12),  (P 9.4 10.1),  (P 11.6 6.9),  (P 12 2))
  $path.CloseFigure()
  $g.FillPath([System.Drawing.Brushes]::White, $path)

  $file = Join-Path $outDir "icon$size.png"
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $brush.Dispose(); $path.Dispose()
  "wrote $file"
}
