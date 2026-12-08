# Copia las ilustraciones de ..\02_Criaturas\<Criatura>\*ilustracion* al juego, reducidas.
#   powershell -ExecutionPolicy Bypass -File tools\preparar-ilustraciones.ps1
# Escribe public\assets\ilustraciones\<id>.png (lado mayor de 512 px). No toca los originales.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path (Split-Path -Parent $root) '02_Criaturas'
$out = Join-Path $root 'public\assets\ilustraciones'
New-Item -ItemType Directory -Force $out | Out-Null
$max = 512
foreach ($dir in Get-ChildItem $src -Directory) {
  $file = Get-ChildItem $dir.FullName -File | Where-Object { $_.Name -match 'ilustracion' } | Select-Object -First 1
  if (-not $file) { Write-Host "Sin ilustracion: $($dir.Name)"; continue }
  $img = [System.Drawing.Image]::FromFile($file.FullName)
  $scale = [Math]::Min([double]1, $max / [Math]::Max($img.Width, $img.Height))
  $w = [int]($img.Width * $scale); $h = [int]($img.Height * $scale)
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($img, 0, 0, $w, $h)
  $id = $dir.Name.ToLower()
  $bmp.Save((Join-Path $out "$id.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $img.Dispose()
  Write-Host "$id.png  $w x $h  (de $($file.Name))"
}

