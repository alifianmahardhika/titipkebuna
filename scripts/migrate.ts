import { db, SCHEMA } from "../server/db";

await db.executeMultiple(SCHEMA);

// Kolom baru untuk DB yang sudah ada (CREATE TABLE IF NOT EXISTS tidak menambah kolom).
const cols = (await db.execute("PRAGMA table_info(trips)")).rows.map((r) => String(r.name));
if (!cols.includes("drop_off_address")) {
  await db.execute("ALTER TABLE trips ADD COLUMN drop_off_address TEXT NOT NULL DEFAULT ''");
  console.log("Kolom drop_off_address ditambahkan.");
}

console.log("Migrasi selesai.");
