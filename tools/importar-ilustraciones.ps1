# Reduce las ilustraciones descargadas del Criadero (artefacto FERARIA) y las pone en el juego.
#   powershell -ExecutionPolicy Bypass -File tools\importar-ilustraciones.ps1 -Carpeta <carpeta>
# En <carpeta> va un archivo por criatura llamado <id>.<lo que sea> (glidelon.png, falkryo.jpg...).
# Escribe public\assets\ilustraciones\<id>.png (lado mayor de 512 px). No toca los originales.
param([Parameter(Mandatory = $true)][string]$Carpeta)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'public\assets\ilustraciones'
New-Item -ItemType Directory -Force $out | Out-Null
$max = 512
foreach ($file in Get-ChildItem $Carpeta -File) {
  $id = $file.BaseName.ToLower()
  $img = [System.Drawing.Image]::FromFile($file.FullName)
  $scale = [Math]::Min([double]1, $max / [Math]::Max($img.Width, $img.Height))
  $w = [int]($img.Width * $scale); $h = [int]($img.Height * $scale)
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($img, 0, 0, $w, $h)
  $bmp.Save((Join-Path $out "$id.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $img.Dispose()
  Write-Host "$id.png  $w x $h  (de $($file.Name))"
}
