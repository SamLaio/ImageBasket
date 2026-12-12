# 開發指南

原始碼在 outputs/PicPick，沿用早期目錄名稱。Firefox Manifest V2，原生 JavaScript，免編譯。授權為 GPL-3.0-only。

在根目錄使用 PowerShell。送審用 ZIP 不可覆寫。

```powershell
$v = (Get-Content outputs/PicPick/manifest.json -Raw -Encoding utf8 | ConvertFrom-Json).version
$zip = "outputs/ImageBasket-$v.zip"
if (Test-Path $zip) { throw "已有同版封包" }
Compress-Archive -Path outputs/PicPick/* -DestinationPath $zip
npx --yes addons-linter $zip
Get-FileHash $zip -Algorithm SHA256
```

以 Firefox 暫時載入測試右鍵、連號與隱藏分頁，核對相似圖、格式、懶載入與自訂檔名。work 下的歷史測試需 Python、Firefox、Selenium 和 Pillow，會注入測試程式並在 work 產出測試檔，不能送審。

在 Mozilla 開發者中心更新原項目，選桌面版公開發行。核准後下載簽署的 XPI。檢查 manifest 版本與 UUID，使用一般 Firefox 驗證簽章。金鑰勿放進專案。
