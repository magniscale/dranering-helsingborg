CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,            -- hash av idempotensnyckel: dubbelklick ger en rad
  created_at TEXT NOT NULL,
  service TEXT NOT NULL, area TEXT NOT NULL, property_type TEXT NOT NULL,
  description TEXT NOT NULL, contact_pref TEXT NOT NULL,
  name TEXT NOT NULL, phone TEXT, email TEXT, preferred_time TEXT,
  notified INTEGER NOT NULL DEFAULT 0
);
-- Gallring enligt avtalad lagringstid (ej beslutad): DELETE FROM leads WHERE created_at < ?;
