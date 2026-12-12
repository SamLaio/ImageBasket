# 拾圖籃 ImageBasket

Firefox 桌面版圖片掃描、篩選與批次下載工具。

## 安裝
從 Firefox 附加元件網站安裝核准版。暫時測試可開啟 about:debugging#/runtime/this-firefox，按「載入暫時性附加元件」，選取 outputs/PicPick/manifest.json。重新啟動後需重新載入。

## 使用
1. 點擊工具列或網頁右鍵選單。可選擇自動捲動，最多 60 次。
2. 批次掃描每行輸入一個網址，可用 {n} 產生連號。靜默模式重用隱藏分頁。
3. 篩選格式、寬高與網址。取消相似圖篩選可檢查誤判。原圖取得受網站及登入狀態限制。
4. 輸入下載資料夾下的相對路徑，例如 `{date}/{index}_{filename}`。用 `{title}/{filename}` 依來源網頁標題分資料夾，或用 `{title}_{index}` 當檔名。同一圖片網址出現多次時採第一頁的標題。日期用 UTC，副檔名自動加入。下載完成前保留清單分頁。

僅掃描信任的網站。套件會依分頁暫存圖片網址，圖片在本機分析。網頁及圖床請求可能使用登入資訊。

![圖片清單](docs/media/gallery.png)

[開發指南](docs/development.md) · [版本紀錄](CHANGELOG.md) · [GPL-3.0-only](LICENSE)
