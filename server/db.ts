import { createClient } from "@libsql/client";

export const db = createClient({
  url: process.env.DATABASE_URL || "file:local.db",
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});

// Skema disisipkan sebagai string supaya aman dipakai di Netlify Functions juga.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS trips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  arrival_city TEXT NOT NULL,
  depart_date TEXT NOT NULL,
  cutoff_date TEXT NOT NULL,
  arrival_date TEXT NOT NULL,
  quota_kg REAL NOT NULL,
  price_per_kg INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'JPY',
  notes TEXT NOT NULL DEFAULT '',
  contact_wa TEXT NOT NULL DEFAULT '',
  drop_off_address TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  trip_id INTEGER NOT NULL REFERENCES trips(id),
  name TEXT NOT NULL,
  wa_country_code TEXT NOT NULL,
  wa_number TEXT NOT NULL,
  weight_kg REAL NOT NULL,
  item_description TEXT NOT NULL,
  destination_city TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  agreed_rules INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_trip ON orders(trip_id);
CREATE INDEX IF NOT EXISTS idx_trips_depart ON trips(depart_date);
`;
