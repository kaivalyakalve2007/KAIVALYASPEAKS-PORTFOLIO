Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\user\.gemini\antigravity-ide\brain\afa02190-a157-4672-bd31-52e88c99b1f7\.user_uploaded\media_1790741855924.jpg"
$bmp = New-Object System.Drawing.Bitmap($srcPath)

function CropAndSave($x, $y, $w, $h, $name) {
    $rect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
    $crop = $bmp.Clone($rect, $bmp.PixelFormat)
    $dest = Join-Path $PSScriptRoot $name
    $crop.Save($dest, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    $crop.Dispose()
    Write-Host "Saved $name ($w x $h)"
}

# 4 featured card image thumbnails (clean visual part)
CropAndSave 24 456 128 115 "card-sketch.jpg"
CropAndSave 161 456 124 115 "card-photo.jpg"
CropAndSave 292 456 128 115 "card-video.jpg"
CropAndSave 430 456 124 115 "card-music.jpg"

# About Me center photo
CropAndSave 205 595 180 180 "about-portrait.jpg"

# Let's connect banner background
CropAndSave 17 858 542 128 "banner-connect.jpg"

$bmp.Dispose()
Write-Host "Refined assets cropped successfully!"
