# 開發指南

原始碼在 src。Firefox Manifest V2，原生 JavaScript，免編譯。授權為 GPL-3.0-only。

每版產物集中放在 `release/<版號>/`，例如 `release/0.1.10/`。從 CHANGELOG.md 整理同版 ImageBasket-版號.md，與 ZIP 和核准後的 XPI 放在一起。GitHub Release 使用該目錄的說明及附件。

在根目錄使用 PowerShell。未簽署的送審 XPI 與 ZIP 位元組相同，放在同版 unsigned 子目錄。版本根目錄的 XPI 保留給 Mozilla 簽署檔。

```powershell
$v = (Get-Content src/manifest.json -Raw -Encoding utf8 | ConvertFrom-Json).version
$dir = "release/$v"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$zip = "$dir/ImageBasket-$v.zip"
if (Test-Path $zip) { throw "已有同版封包" }
Compress-Archive -Path src/* -DestinationPath $zip
New-Item -ItemType Directory -Force -Path "$dir/unsigned" | Out-Null
$xpi = "$dir/unsigned/ImageBasket-$v.xpi"
Copy-Item -LiteralPath $zip -Destination $xpi
npx --yes addons-linter $xpi
Get-FileHash $zip -Algorithm SHA256
```

以 Firefox 暫時載入測試右鍵、連號與隱藏分頁，核對相似圖、格式、懶載入與自訂檔名。work 下的歷史測試需 Python、Firefox、Selenium 和 Pillow，會注入測試程式並在 work 產出測試檔，不能送審。

在 Mozilla 開發者中心更新原項目，上傳 unsigned 內的 XPI，選桌面版公開發行。核准後下載簽署的 XPI。檢查 manifest 版本與 UUID，使用一般 Firefox 驗證簽章。金鑰勿放進專案。
