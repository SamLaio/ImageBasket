# 拾圖籃 ImageBasket

## 文件語言
自行撰寫的 README、慣例檔、技能文件、介面、版本說明、操作說明、進度與回覆均用正體中文（臺灣用語）。識別字、API、檔名、產品名稱及第三方授權可留原文。當次使用者指示優先。

## 文件分工
README 僅介紹功能、安裝與使用。開發、建置、測試與簽章見 docs/development.md。根目錄 CHANGELOG.md 隨原始碼維護，收錄各版已完成並提交的新增、修正、遷移與刪除。發版說明取自對應版本，兩者固定採版本、日期、新增／修改／刪除內容，只列具體變更，排除狀態標籤、免責敘述、測試紀錄、內部歷程和待辦。忽略的附件不得是唯一紀錄。

## Git 操作授權
僅當最新使用者訊息明確要求時執行相應的 commit、push、tag、release 或資產上傳，分別授權，不沿用先前回合。變更索引、歷史、分支及遠端需在授權內。可讀取狀態、編輯、驗證、建置及本機打包。

## Commit 前檢查
核對需求、變更差異與暫存清單，更新文件，依影響範圍測試。排除憑證、個資、本機依賴、下載樣本與打包產物。

## Push 前檢查
確認 origin 指向 SamLaio/ImageBasket，核對分支、待推送提交與版本。公開前檢查所有檔案及歷史是否含秘密。

## ZIP 與 XPI 產出前版本檢查
以 src/manifest.json 的 version 為準，同步 gallery.html。以新 Release 為升版時點。兩次 Release 之間的修改共用目前版號，不逐次升版。準備新 Release 時才遞增 0.1.x 並整理對應變更紀錄，使用者明確指定優先。更新既有 Release 時沿用原版號。Mozilla 已使用的版號無法覆蓋，遇到衝突先回報，不自行升版或撤回。僅更新文件、授權、包裝或附件時沿用版號，比對程式檔 SHA-256，更新同版附件與說明，不移動程式碼標籤。

## Release 前檢查
核對來源提交、版本、版本說明、測試、附件與 Mozilla 審核狀態。逐檔比對 ZIP 解壓內容與驗證過的來源。確認 XPI 版本、識別碼及簽章。本機打包不觸發遠端發布。

## Release 輸出慣例
每次發版先建立 `release/<版號>/`，資料夾不加 v。將 ImageBasket-版本.zip、ImageBasket-版本.md 及核准後的 ImageBasket-版本.xpi 放在同一目錄。從該目錄上傳附件與發版說明，逐項核對 GitHub Release。src 僅存放原始碼，release/ 是唯一的發版目錄。ZIP 根目錄只放 manifest.json、icon.svg、gallery.html 和 background、gallery、series、scan、scroll 五個 JS 檔。封包留在本機，不納入 Git。

## 簽章設定慣例
由 Mozilla AMO 簽署，沿用現有 UUID 與帳號金鑰。未設定專案內憑證路徑。不得讀出、記錄或提交密鑰。測試 XPI 不可作為正式附件。
