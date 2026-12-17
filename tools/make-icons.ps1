# Builds icons/icon16.png, icon32.png, icon48.png and icon128.png for Simple Summary:
# an indigo gradient circle (#1E0F6B -> #2A17B5) with a white rounded page and three
# indigo lines (the "page" icon, option A in prototype/icon-options.html).
#   - 16 and 32 px get a thin light ring so they stand out on dark toolbars.
#   - 128 px draws the circle at 96x96 with 16 px of transparent padding, as the
#     Chrome Web Store asks.
# Re-run any time:
#   powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
Add-Type -AssemblyName System.Drawing

$outDir = Join-Path (Split-Path -Parent $PSScriptRoot) "icons"
New-Item -ItemType Directory -Force $outDir | Out-Null

function New-RoundRect([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = 2 * $r
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

foreach ($size in 16, 32, 48, 128) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)

  # The artwork box: the whole image, except 128 px (96 px artwork + 16 px padding).
  $pad = if ($size -eq 128) { 16 } else { 0 }
  $box = $size - 2 * $pad
  $u = $box / 24.0                                  # one unit of the 24-unit design grid
  function X([double]$v) { [float]($pad + $v * $u) }

  # Circle with a diagonal indigo gradient
  $inset = [Math]::Max(0.5, $box / 64)
  $circle = New-Object System.Drawing.RectangleF ($pad + $inset), ($pad + $inset), ($box - 2 * $inset), ($box - 2 * $inset)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $circle, `
    ([System.Drawing.Color]::FromArgb(255, 0x1E, 0x0F, 0x6B)), `
    ([System.Drawing.Color]::FromArgb(255, 0x2A, 0x17, 0xB5)), 45.0
  $g.FillEllipse($brush, $circle)

  # Thin light ring for the toolbar sizes
  if ($size -le 32) {
    $ringW = if ($size -le 16) { 1.0 } else { 1.4 }
    $ringA = if ($size -le 16) { 95 } else { 150 }
    $ringPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb($ringA, 255, 255, 255)), $ringW
    $r = $inset + $ringW / 2
    $g.DrawEllipse($ringPen, [float]($pad + $r), [float]($pad + $r), [float]($box - 2 * $r), [float]($box - 2 * $r))
    $ringPen.Dispose()
  }

  if ($size -eq 16) {
    # At 16 px, scaled lines blur together, so the page is drawn on whole pixels:
    # a 7x9 page and three 1 px lines with 1 px gaps.
    $page = New-RoundRect 4.5 3.5 7 9 1.4
    $g.FillPath([System.Drawing.Brushes]::White, $page)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Default
    $ink = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 0x2A, 0x17, 0xB5))
    $g.FillRectangle($ink, 6, 6, 4, 1)
    $g.FillRectangle($ink, 6, 8, 4, 1)
    $g.FillRectangle($ink, 6, 10, 2, 1)
    $file = Join-Path $outDir "icon$size.png"
    $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose(); $brush.Dispose(); $page.Dispose(); $ink.Dispose()
    "wrote $file"
    continue
  }

  $grow = 1.0
  $cx = 12; $cy = 12
  function GX([double]$v) { X ($cx + ($v - $cx) * $grow) }
  function GY([double]$v) { X ($cy + ($v - $cy) * $grow) }
  $page = New-RoundRect (GX 7) (GY 5) ([float](10 * $u * $grow)) ([float](14 * $u * $grow)) ([float](2.2 * $u * $grow))
  $g.FillPath([System.Drawing.Brushes]::White, $page)

  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 0x2A, 0x17, 0xB5)), ([float](1.6 * $u * $grow))
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $g.DrawLine($pen, (GX 9.6), (GY 9),  (GX 14.4), (GY 9))
  $g.DrawLine($pen, (GX 9.6), (GY 12), (GX 14.4), (GY 12))
  $g.DrawLine($pen, (GX 9.6), (GY 15), (GX 12.2), (GY 15))

  $file = Join-Path $outDir "icon$size.png"
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $brush.Dispose(); $page.Dispose(); $pen.Dispose()
  "wrote $file"
}
