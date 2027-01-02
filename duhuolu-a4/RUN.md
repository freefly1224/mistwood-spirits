# A4-v01 候選・本機靜態入口
1. 解壓候選 ZIP，核對 SHA256SUMS。
2. 在解壓目錄啟動 localhost HTTP：Python 3 已有時可執行 `python -m http.server 4173 --bind 127.0.0.1`。
3. 打開 http://127.0.0.1:4173/index.html ；需支援 WebGL、IndexedDB與WebCrypto的瀏覽器。file://不是進入方式。
4. 原內容必須留在 content/approved-v01.json 路徑，不可改字或轉碼；卡171/174定案 SHA256 e19c39d827782629b426c3f8981e5fc933ef6036ce23e9f0ff9454341c7a8c8d。
5. 第一次選角；方向WASD／搖桿，E渡火、M地圖、N任務、I背包、Space輕功、J攻擊、G格擋、K閃避、L切換武器、F拾取、R倒下醒來。等待實際遊戲行動時關任務窗，做完再開。
6. 只有本A4隔離存檔槽；可匯出JSON，角色入口或任務冊的匯入須明確確認。不可拿舊A3或原V3.1存檔強行匯入。
7. 這是A4灰盒候選，未公開部署。A3原站/已上架見證/其他專案不得替換。唐國豪真機及小鯊驗收後再議。
