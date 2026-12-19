import { db } from "../server/db";

const wa = process.env.DEFAULT_CONTACT_WA || "6281234567890";

await db.execute({
  sql: `INSERT OR IGNORE INTO trips
    (slug, title, origin, destination, arrival_city, depart_date, cutoff_date, arrival_date, quota_kg, price_per_kg, notes, contact_wa, status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'open')`,
  args: [
    "sub-kix-jan-2027",
    "Jastip Surabaya → Jepang, Januari 2027",
    "SUB",
    "KIX",
    "Kanazawa",
    "2027-01-09",
    "2027-01-05",
    "2027-01-11",
    25,
    1200,
    "Biaya belum termasuk ongkir lokal di Jepang (dari Kanazawa ke kota lain).",
    wa,
  ],
});
console.log("Seed selesai.");
