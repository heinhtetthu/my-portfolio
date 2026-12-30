-- Ask Allen's saved conversations (Cloudflare D1 database portfolio-chats, bound to the Pages project as CHATS).
CREATE TABLE IF NOT EXISTS chats (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  mode TEXT NOT NULL,
  updated INTEGER NOT NULL,   -- milliseconds
  messages TEXT NOT NULL      -- JSON, see admin/js/chats.js
);
CREATE INDEX IF NOT EXISTS chats_updated ON chats (updated);
