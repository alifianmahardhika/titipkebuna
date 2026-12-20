import { Hono } from "hono";
import { z } from "zod";
import { db } from "./db";
import { cached, invalidateTrip, keyTrip, KEY_TRIPS } from "./cache";

const app = new Hono().basePath("/api");

// ---------- helpers ----------
const TRIP_SELECT = `
  SELECT t.*,
    COALESCE((SELECT SUM(weight_kg) FROM orders o WHERE o.trip_id = t.id AND o.status != 'cancelled'), 0) AS booked_kg
  FROM trips t`;

type Row = Record<string, unknown>;

function today() {
  return new Date().toISOString().slice(0, 10);
}

type PresentedTrip = Row & { booked_kg: number; remaining_kg: number; state: "open" | "full" | "closed" };

function presentTrip(r: Row): PresentedTrip {
  const quota = Number(r.quota_kg);
  const booked = Number(r.booked_kg ?? 0);
  const remaining = Math.max(0, +(quota - booked).toFixed(2));
  const cutoffPassed = String(r.cutoff_date) < today();
  let state: "open" | "full" | "closed" = "open";
  if (r.status === "closed" || cutoffPassed) state = "closed";
  else if (remaining <= 0) state = "full";
  return { ...r, booked_kg: booked, remaining_kg: remaining, state };
}

// Alamat pengiriman hanya boleh tampil setelah orang submit titipan, jadi disembunyikan dari API publik.
function publicTrip(r: Row) {
  const { drop_off_address: _hidden, ...rest } = presentTrip(r);
  return rest;
}

// Trip mendatang dulu (tanggal berangkat terdekat), yang sudah lewat di bawah.
function sortTrips<T extends Row>(rows: T[]) {
  const t = today();
  const upcoming = rows.filter((r) => String(r.depart_date) >= t).sort((a, b) => String(a.depart_date).localeCompare(String(b.depart_date)));
  const past = rows.filter((r) => String(r.depart_date) < t).sort((a, b) => String(b.depart_date).localeCompare(String(a.depart_date)));
  return [...upcoming, ...past];
}

// ---------- public ----------
// Baris mentah (termasuk booked_kg) disimpan di cache; status open/full/closed
// dihitung ulang tiap request supaya tetap benar saat lewat tanggal tutup koper.
const plain = (r: unknown): Row => ({ ...(r as Row) });

const loadTrips = () =>
  cached(KEY_TRIPS, async () => (await db.execute(TRIP_SELECT)).rows.map(plain));

const loadTrip = (slug: string) =>
  cached(keyTrip(slug), async () => {
    const res = await db.execute({ sql: `${TRIP_SELECT} WHERE t.slug = ?`, args: [slug] });
    return res.rows[0] ? plain(res.rows[0]) : null;
  });

app.get("/trips", async (c) => {
  const rows = await loadTrips();
  return c.json(sortTrips(rows.map(publicTrip)));
});

app.get("/trips/:slug", async (c) => {
  const row = await loadTrip(c.req.param("slug"));
  if (!row) return c.json({ error: "Trip tidak ditemukan" }, 404);
  return c.json(publicTrip(row));
});

const baseOrderSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  wa_country_code: z.string().regex(/^\d{1,4}$/, "Kode negara tidak valid"),
  wa_number: z
    .string()
    .trim()
    .regex(/^\d{6,14}$/, "Nomor WhatsApp harus berupa angka (6-14 digit)"),
  weight_kg: z.number().positive("Berat harus lebih dari 0").max(100),
  item_description: z.string().trim().min(3, "Isi deskripsi barang").max(1000),
  destination_city: z.string().trim().min(2, "Isi kota tujuan").max(80),
  notes: z.string().trim().max(1000).optional().default(""),
});

const orderSchema = baseOrderSchema.extend({
  agreed_rules: z.literal(true, { errorMap: () => ({ message: "Centang persetujuan aturan barang terlarang" }) }),
});

// Kode titipan: tanpa karakter yang mirip (0/O, 1/I/L), mis. JST-7K3Q9X
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function genCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "JST-" + Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}
const normCode = (s: string) => s.trim().toUpperCase();

// buang angka 0 di depan nomor lokal (0812... -> 812...)
const cleanNumber = (n: string) => n.replace(/^0+/, "");

type Trip = ReturnType<typeof presentTrip>;

function orderView(o: Row, trip: Trip) {
  const editable = o.status === "pending" && trip.state !== "closed";
  return {
    code: o.code,
    status: o.status,
    name: o.name,
    wa_country_code: o.wa_country_code,
    wa_number: o.wa_number,
    whatsapp: `+${o.wa_country_code}${o.wa_number}`,
    weight_kg: Number(o.weight_kg),
    item_description: o.item_description,
    destination_city: o.destination_city,
    notes: o.notes,
    estimated_cost: Math.round(Number(o.weight_kg) * Number(trip.price_per_kg)),
    contact_wa: trip.contact_wa,
    drop_off_address: String(trip.drop_off_address ?? ""),
    editable,
    max_weight_kg: editable ? +(Number(trip.remaining_kg) + Number(o.weight_kg)).toFixed(2) : Number(o.weight_kg),
    trip: {
      slug: trip.slug,
      title: trip.title,
      origin: trip.origin,
      destination: trip.destination,
      arrival_city: trip.arrival_city,
      depart_date: trip.depart_date,
      cutoff_date: trip.cutoff_date,
      price_per_kg: trip.price_per_kg,
      state: trip.state,
    },
  };
}

app.post("/trips/:slug/orders", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0].message, issues: parsed.error.flatten().fieldErrors }, 400);
  }
  const d = parsed.data;
  const number = cleanNumber(d.wa_number);
  if (number.length < 6) return c.json({ error: "Nomor WhatsApp tidak valid" }, 400);

  const tx = await db.transaction("write");
  try {
    const tripRes = await tx.execute({ sql: `${TRIP_SELECT} WHERE t.slug = ?`, args: [c.req.param("slug")] });
    if (!tripRes.rows[0]) {
      await tx.rollback();
      return c.json({ error: "Trip tidak ditemukan" }, 404);
    }
    const trip = presentTrip(tripRes.rows[0] as unknown as Row);
    if (trip.state === "closed") {
      await tx.rollback();
      return c.json({ error: "Pendaftaran trip ini sudah ditutup" }, 409);
    }
    if (d.weight_kg > trip.remaining_kg) {
      await tx.rollback();
      return c.json({ error: `Sisa kuota hanya ${trip.remaining_kg} kg` }, 409);
    }
    const code = genCode(); // 31^6 kombinasi; tabrakan sangat jarang (UNIQUE akan menolak)
    await tx.execute({
      sql: `INSERT INTO orders (code, trip_id, name, wa_country_code, wa_number, weight_kg, item_description, destination_city, notes, agreed_rules)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      args: [code, trip.id as number, d.name, d.wa_country_code, number, d.weight_kg, d.item_description, d.destination_city, d.notes],
    });
    await tx.commit();
    await invalidateTrip(trip.slug as string);
    const row = { code, status: "pending", ...d, wa_number: number } as unknown as Row;
    return c.json(orderView(row, { ...trip, remaining_kg: trip.remaining_kg - d.weight_kg }), 201);
  } catch (e) {
    await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
});

async function findOrder(code: string) {
  const o = await db.execute({ sql: "SELECT * FROM orders WHERE code = ?", args: [normCode(code)] });
  if (!o.rows[0]) return null;
  const order = plain(o.rows[0]);
  const t = await db.execute({ sql: `${TRIP_SELECT} WHERE t.id = ?`, args: [order.trip_id as number] });
  return { order, trip: presentTrip(plain(t.rows[0])) };
}

// Cek titipan pakai kode (langsung ke DB; hanya dipanggil saat orang cek kode sendiri).
app.get("/orders/:code", async (c) => {
  const f = await findOrder(c.req.param("code"));
  if (!f) return c.json({ error: "Kode tidak ditemukan" }, 404);
  return c.json(orderView(f.order, f.trip));
});

app.put("/orders/:code", async (c) => {
  const parsed = baseOrderSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0].message }, 400);
  const d = parsed.data;
  const number = cleanNumber(d.wa_number);
  if (number.length < 6) return c.json({ error: "Nomor WhatsApp tidak valid" }, 400);

  const tx = await db.transaction("write");
  try {
    const o = await tx.execute({ sql: "SELECT * FROM orders WHERE code = ?", args: [normCode(c.req.param("code"))] });
    if (!o.rows[0]) {
      await tx.rollback();
      return c.json({ error: "Kode tidak ditemukan" }, 404);
    }
    const order = plain(o.rows[0]);
    const t = await tx.execute({ sql: `${TRIP_SELECT} WHERE t.id = ?`, args: [order.trip_id as number] });
    const trip = presentTrip(plain(t.rows[0]));
    if (!orderView(order, trip).editable) {
      await tx.rollback();
      return c.json({ error: "Titipan tidak bisa diubah lagi. Hubungi jastiper via WhatsApp." }, 409);
    }
    const max = trip.remaining_kg + Number(order.weight_kg);
    if (d.weight_kg > max) {
      await tx.rollback();
      return c.json({ error: `Berat maksimal yang bisa diambil ${+max.toFixed(2)} kg` }, 409);
    }
    await tx.execute({
      sql: `UPDATE orders SET name=?, wa_country_code=?, wa_number=?, weight_kg=?, item_description=?, destination_city=?, notes=? WHERE id=?`,
      args: [d.name, d.wa_country_code, number, d.weight_kg, d.item_description, d.destination_city, d.notes, order.id as number],
    });
    await tx.commit();
    await invalidateTrip(trip.slug as string);
    const updated = { ...order, ...d, wa_number: number } as Row;
    return c.json(orderView(updated, { ...trip, remaining_kg: max - d.weight_kg }));
  } catch (e) {
    await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
});

// Pembatalan hanya selama masih "pending" dan sebelum tutup koper.
app.post("/orders/:code/cancel", async (c) => {
  const f = await findOrder(c.req.param("code"));
  if (!f) return c.json({ error: "Kode tidak ditemukan" }, 404);
  if (!orderView(f.order, f.trip).editable) {
    return c.json({ error: "Titipan tidak bisa dibatalkan lagi. Hubungi jastiper via WhatsApp." }, 409);
  }
  await db.execute({ sql: "UPDATE orders SET status = 'cancelled' WHERE id = ?", args: [f.order.id as number] });
  await invalidateTrip(f.trip.slug as string);
  return c.json(orderView({ ...f.order, status: "cancelled" }, { ...f.trip, remaining_kg: f.trip.remaining_kg + Number(f.order.weight_kg) }));
});

// ---------- admin ----------
const admin = new Hono();

admin.use("*", async (c, next) => {
  const pass = process.env.ADMIN_PASSWORD;
  const auth = c.req.header("authorization") ?? "";
  if (!pass || auth !== `Bearer ${pass}`) return c.json({ error: "Tidak diizinkan" }, 401);
  await next();
});

const tripSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Slug hanya huruf kecil, angka, dan -"),
  title: z.string().trim().min(3),
  origin: z.string().trim().min(2),
  destination: z.string().trim().min(2),
  arrival_city: z.string().trim().min(2),
  depart_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cutoff_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  arrival_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quota_kg: z.number().positive(),
  price_per_kg: z.number().int().positive(),
  notes: z.string().default(""),
  contact_wa: z.string().regex(/^\d{6,16}$/, "Nomor WA tanpa + dan spasi"),
  drop_off_address: z.string().trim().max(1000).default(""),
  status: z.enum(["open", "closed"]).default("open"),
});

admin.get("/trips", async (c) => {
  const res = await db.execute(TRIP_SELECT);
  return c.json(sortTrips(res.rows.map((r) => presentTrip(r as unknown as Row))));
});

admin.post("/trips", async (c) => {
  const p = tripSchema.safeParse(await c.req.json().catch(() => null));
  if (!p.success) return c.json({ error: p.error.issues[0].message }, 400);
  const t = p.data;
  try {
    await db.execute({
      sql: `INSERT INTO trips (slug,title,origin,destination,arrival_city,depart_date,cutoff_date,arrival_date,quota_kg,price_per_kg,notes,contact_wa,drop_off_address,status)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [t.slug, t.title, t.origin, t.destination, t.arrival_city, t.depart_date, t.cutoff_date, t.arrival_date, t.quota_kg, t.price_per_kg, t.notes, t.contact_wa, t.drop_off_address, t.status],
    });
  } catch {
    return c.json({ error: "Slug sudah dipakai" }, 409);
  }
  await invalidateTrip(t.slug);
  return c.json({ ok: true }, 201);
});

admin.put("/trips/:id", async (c) => {
  const p = tripSchema.safeParse(await c.req.json().catch(() => null));
  if (!p.success) return c.json({ error: p.error.issues[0].message }, 400);
  const t = p.data;
  const id = Number(c.req.param("id"));
  const old = await db.execute({ sql: "SELECT slug FROM trips WHERE id = ?", args: [id] });
  await db.execute({
    sql: `UPDATE trips SET slug=?,title=?,origin=?,destination=?,arrival_city=?,depart_date=?,cutoff_date=?,arrival_date=?,quota_kg=?,price_per_kg=?,notes=?,contact_wa=?,drop_off_address=?,status=? WHERE id=?`,
    args: [t.slug, t.title, t.origin, t.destination, t.arrival_city, t.depart_date, t.cutoff_date, t.arrival_date, t.quota_kg, t.price_per_kg, t.notes, t.contact_wa, t.drop_off_address, t.status, id],
  });
  await invalidateTrip(t.slug, old.rows[0]?.slug as string | undefined);
  return c.json({ ok: true });
});

admin.get("/trips/:id/orders", async (c) => {
  const res = await db.execute({
    sql: "SELECT * FROM orders WHERE trip_id = ? ORDER BY created_at DESC, id DESC",
    args: [Number(c.req.param("id"))],
  });
  return c.json(res.rows);
});

admin.patch("/orders/:id", async (c) => {
  const p = z.object({ status: z.enum(["pending", "confirmed", "cancelled"]) }).safeParse(await c.req.json().catch(() => null));
  if (!p.success) return c.json({ error: "Status tidak valid" }, 400);
  const id = Number(c.req.param("id"));
  await db.execute({ sql: "UPDATE orders SET status = ? WHERE id = ?", args: [p.data.status, id] });
  const trip = await db.execute({ sql: "SELECT t.slug FROM trips t JOIN orders o ON o.trip_id = t.id WHERE o.id = ?", args: [id] });
  await invalidateTrip(trip.rows[0]?.slug as string | undefined);
  return c.json({ ok: true });
});

app.route("/admin", admin);

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Terjadi kesalahan server" }, 500);
});

export default app;
