import { db, SCHEMA } from "../server/db";

await db.executeMultiple(SCHEMA);
console.log("Migrasi selesai.");
