import { createClient } from "@libsql/client";
import { SCHEMA } from "../server/schema.mjs";

// --if-enabled: dipakai di build Netlify; migrasi hanya jalan kalau AUTO_MIGRATE=true.
if (process.argv.includes("--if-enabled") && !["1", "true"].includes((process.env.AUTO_MIGRATE ?? "").toLowerCase())) {
  console.log("AUTO_MIGRATE tidak aktif, migrasi dilewati.");
  process.exit(0);
}

const db = createClient({
  url: process.env.DATABASE_URL || "file:local.db",
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});

await db.executeMultiple(SCHEMA);

// Kolom baru untuk DB yang sudah ada (CREATE TABLE IF NOT EXISTS tidak menambah kolom).
const cols = (await db.execute("PRAGMA table_info(trips)")).rows.map((r) => String(r.name));
if (!cols.includes("drop_off_address")) {
  await db.execute("ALTER TABLE trips ADD COLUMN drop_off_address TEXT NOT NULL DEFAULT ''");
  console.log("Kolom drop_off_address ditambahkan.");
}

console.log("Migrasi selesai.");
db.close();
