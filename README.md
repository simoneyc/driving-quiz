# 汽車筆試新制題庫・分類練習

台灣汽車駕照筆試新制題庫（公路局 115.5.29 版，1090 題）的分類整理與練習網站。非官方整理。

- 網站檔案在 `public/`；留言 API 在 `src/`（Cloudflare Workers）
- `public/_headers`：安全標頭設定；`schema.sql`：留言資料表
- 部署：Cloudflare Workers 連接本 repo，自動執行 `npx wrangler deploy`
