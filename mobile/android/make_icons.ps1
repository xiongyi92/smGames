Add-Type -AssemblyName System.Drawing

function New-Icon([int]$size, [string]$path) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
    $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        [System.Drawing.Color]::FromArgb(255, 255, 209, 102),
        [System.Drawing.Color]::FromArgb(255, 247, 120, 107),
        45)
    $g.FillRectangle($bg, $rect)

    $m = [int]($size * 0.13)
    $d = $size - 2 * $m
    $dark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 17, 25, 46))
    $g.FillEllipse($dark, $m, $m, $d, $d)
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 255, 209, 102), [Math]::Max(2, $size * 0.028))
    $g.DrawEllipse($pen, $m, $m, $d, $d)

    $font = New-Object System.Drawing.Font('Microsoft YaHei', ($size * 0.40), [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = [System.Drawing.StringAlignment]::Center
    $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
    $gold = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 224, 130))
    $char = [string][char]0x91D1
    $rf = New-Object System.Drawing.RectangleF(0, 0, [float]$size, [float]$size)
    $g.DrawString($char, $font, $gold, $rf, $fmt)

    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $font.Dispose(); $fmt.Dispose(); $gold.Dispose(); $pen.Dispose(); $dark.Dispose(); $bg.Dispose(); $g.Dispose(); $bmp.Dispose()
}

$base = Split-Path -Parent $MyInvocation.MyCommand.Path
$sizes = @{ 'mdpi' = 48; 'hdpi' = 72; 'xhdpi' = 96; 'xxhdpi' = 144; 'xxxhdpi' = 192 }
foreach ($k in $sizes.Keys) {
    $dir = Join-Path $base ("res\mipmap-" + $k)
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    New-Icon $sizes[$k] (Join-Path $dir 'ic_launcher.png')
}
Write-Output 'icons ok'
