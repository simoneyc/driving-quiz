-- 留言資料庫（Cloudflare D1）。在 D1 主控台貼上執行一次即可。
CREATE TABLE IF NOT EXISTS comments (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  q       INTEGER NOT NULL,            -- 題號（1–1090；影片題 2001–2010）
  name    TEXT    NOT NULL,            -- 暱稱
  body    TEXT    NOT NULL,            -- 留言內容（純文字）
  ts      INTEGER NOT NULL,            -- 建立時間（毫秒）
  reports INTEGER NOT NULL DEFAULT 0,  -- 被檢舉次數
  hidden  INTEGER NOT NULL DEFAULT 0   -- 1 = 隱藏（檢舉達門檻或管理員隱藏）
);
CREATE INDEX IF NOT EXISTS idx_comments_q ON comments (q, hidden, ts);

-- 頻率限制：只存「IP + 每日更換的鹽」算出的雜湊，不存 IP，24 小時後刪除
CREATE TABLE IF NOT EXISTS rl (
  h    TEXT    NOT NULL,
  kind TEXT    NOT NULL,
  ts   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rl ON rl (h, kind, ts);

-- 同一人同一天只能檢舉同一則留言一次
CREATE TABLE IF NOT EXISTS reports (
  cid INTEGER NOT NULL,
  h   TEXT    NOT NULL,
  PRIMARY KEY (cid, h)
);
