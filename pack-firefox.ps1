#requires -Version 5.1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$src = Join-Path $PSScriptRoot 'src'
$manifest = Get-Content -LiteralPath "$src/manifest.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$v = $manifest.version
if ($v -notmatch '^0\.1\.\d+$') { throw "版號格式錯誤 $v" }
$html = Get-Content -LiteralPath "$src/gallery.html" -Raw -Encoding UTF8
if (!$html.Contains("ImageBasket <small>$v</small>")) { throw "gallery.html 版號與 $v 不一致" }
$dir = Join-Path $PSScriptRoot "release/$v"
[IO.Directory]::CreateDirectory("$dir/unsigned") | Out-Null
$base = "ImageBasket-$v"
$zip = "$dir/$base.zip"
$xpi = "$dir/unsigned/$base.xpi"
$names = 'background.js','gallery.html','gallery.js','icon.svg','manifest.json','scan.js','scroll.js','series.js'
$stage = Join-Path $dir ([guid]::NewGuid().ToString())
[IO.Directory]::CreateDirectory($stage) | Out-Null
try {
    $utf8 = [Text.UTF8Encoding]::new($false, $true)
    foreach ($name in $names) {
        $source = [IO.File]::ReadAllText("$src/$name", $utf8)
        [IO.File]::WriteAllText("$stage/$name", $source.Replace("`r`n", "`n"), $utf8)
    }
    Compress-Archive -LiteralPath ($names | ForEach-Object { "$stage/$_" }) -DestinationPath "$stage/$base.zip"
    $archive = [IO.Compression.ZipFile]::OpenRead("$stage/$base.zip")
    try {
        if ($archive.Entries.Count -ne $names.Count) { throw '封包檔案數量錯誤' }
        foreach ($name in $names) {
            $stream = $archive.GetEntry($name).Open()
            try { $hash = (Get-FileHash -InputStream $stream).Hash }
            finally { $stream.Dispose() }
            if ($hash -ne (Get-FileHash -LiteralPath "$stage/$name").Hash) { throw "內容不符 $name" }
        }
    } finally { $archive.Dispose() }
    Copy-Item -LiteralPath "$stage/$base.zip" -Destination $zip -Force
    Copy-Item -LiteralPath $zip -Destination $xpi -Force
    $hashes = Get-FileHash -LiteralPath $zip,$xpi
    if ($hashes[0].Hash -ne $hashes[1].Hash) { throw 'ZIP 與 XPI 不一致' }
    $hashes
} finally {
    foreach ($name in ($names + "$base.zip")) {
        if (Test-Path -LiteralPath "$stage/$name") { Remove-Item -LiteralPath "$stage/$name" }
    }
    [IO.Directory]::Delete($stage)
}
