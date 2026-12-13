# 開發指南

原始碼在 src。Firefox Manifest V2，原生 JavaScript，免編譯。授權為 GPL-3.0-only。

每版產物集中放在 `release/<版號>/`，例如 `release/0.1.10/`。從 CHANGELOG.md 整理同版 ImageBasket-版號.md，與 ZIP 和核准後的 XPI 放在一起。GitHub Release 使用該目錄的說明及附件。

在根目錄使用 PowerShell。未簽署的送審 XPI 與 ZIP 位元組相同，放在同版 unsigned 子目錄。版本根目錄的 XPI 保留給 Mozilla 簽署檔。

執行根目錄的打包腳本。腳本從 manifest.json 讀取版號，核對 gallery.html，將指定的八個檔案統一為 UTF-8 無 BOM 與 LF 換行，逐檔驗證 SHA-256。重跑會覆寫同版 ZIP 和 unsigned 內的 XPI，保留版本根目錄的簽署檔。打包不需要金鑰，也不會自動上傳或升版。

```powershell
.\pack-firefox.ps1
$v = (Get-Content src/manifest.json -Raw -Encoding utf8 | ConvertFrom-Json).version
npx --yes addons-linter "release/$v/unsigned/ImageBasket-$v.xpi"
```

以 Firefox 暫時載入測試右鍵、連號與隱藏分頁，核對相似圖、格式、懶載入與自訂檔名。work 下的歷史測試需 Python、Firefox、Selenium 和 Pillow，會注入測試程式並在 work 產出測試檔，不能送審。

在 Mozilla 開發者中心更新原項目，上傳 unsigned 內的 XPI，選桌面版公開發行。核准後下載簽署的 XPI。檢查 manifest 版本與 UUID，使用一般 Firefox 驗證簽章。金鑰勿放進專案。
