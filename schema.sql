-- Comment database (Cloudflare D1). Paste into the D1 console and run once.
CREATE TABLE IF NOT EXISTS comments (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  q       INTEGER NOT NULL,            -- question no. (1–1090; video questions 2001–2010)
  name    TEXT    NOT NULL,            -- display name (always "匿名" / anonymous)
  body    TEXT    NOT NULL,            -- comment text (plain text)
  ts      INTEGER NOT NULL,            -- created at (ms)
  reports INTEGER NOT NULL DEFAULT 0,  -- report count
  hidden  INTEGER NOT NULL DEFAULT 0   -- 1 = hidden (report threshold reached or hidden by admin)
);
CREATE INDEX IF NOT EXISTS idx_comments_q ON comments (q, hidden, ts);

-- Rate limiting: stores only a hash of (IP + secret salt + date), never the IP itself; rows are deleted after 24 h
CREATE TABLE IF NOT EXISTS rl (
  h    TEXT    NOT NULL,
  kind TEXT    NOT NULL,
  ts   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rl ON rl (h, kind, ts);

-- One report per person per comment per day
CREATE TABLE IF NOT EXISTS reports (
  cid INTEGER NOT NULL,
  h   TEXT    NOT NULL,
  PRIMARY KEY (cid, h)
);
