-- Tables of the visit counter (Cloudflare D1 database portfolio-visits, bound to the Pages project as VISITS).
-- One row per page opened. There is no IP address in it, and nothing that says who a visitor is.
CREATE TABLE IF NOT EXISTS views (
  id TEXT PRIMARY KEY,        -- made up by the page each time it opens
  visitor TEXT NOT NULL,      -- a code that changes every day, see api/visit.js
  day TEXT NOT NULL,          -- 2026-12-30, in Allen's time zone
  at INTEGER NOT NULL,        -- when it opened, in milliseconds
  page TEXT NOT NULL,         -- home, resume or cover-letter
  place TEXT NOT NULL,        -- the country version, such as singapore. Empty on the main site
  country TEXT NOT NULL,
  city TEXT NOT NULL,
  language TEXT NOT NULL,
  device TEXT NOT NULL,
  browser TEXT NOT NULL,
  source TEXT NOT NULL,       -- the site they came from. Empty when there was none
  tag TEXT NOT NULL,          -- ?ref=... in the link
  seconds INTEGER NOT NULL,
  sections TEXT NOT NULL,     -- JSON: seconds per section
  actions TEXT NOT NULL,      -- JSON: what they opened or clicked
  hosted INTEGER NOT NULL     -- 1 when it came from a data centre, as link scanners do
);
CREATE INDEX IF NOT EXISTS views_day ON views (day);
-- The secret that goes into the visitor codes of one day. Deleted the next day, so old codes can't be traced.
CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
