# Titip ke Buna — Jastip Indonesia → Jepang

Vite + React + TypeScript + Tailwind, API Hono, DB SQLite (libSQL/Turso), cache Redis (Upstash). Runtime/package manager: **bun**.

## Development
```bash
bun install
cp .env.example .env      # isi ADMIN_PASSWORD & DEFAULT_CONTACT_WA
bun run db:migrate
bun run db:seed           # trip pertama SUB → KIX, 9 Jan 2027
bun run dev               # web :5173, API :8787
```

## Fitur
- Home: daftar jastip diurutkan berdasarkan tanggal berangkat, dengan sisa kuota.
- Detail trip: info, peringatan barang terlarang, form titip (kode negara WA, berat, dll).
- Setelah submit dapat **kode titipan** (mis. `JST-7K3Q9X`) → `/cek` untuk cek, ubah, atau batalkan (selama status menunggu & sebelum tutup koper).
- `/admin`: kelola trip dan status titipan (login pakai `ADMIN_PASSWORD`).

## Cache
Daftar trip & kuota di-cache di Redis; DB hanya di-query saat cache kosong. Cache dihapus saat ada titipan baru/diubah/dibatalkan atau admin mengubah data.
Tanpa `UPSTASH_REDIS_REST_*` otomatis pakai cache memori (lokal saja).

## Deploy (Netlify + Turso + Upstash)
1. Buat DB Turso, lalu set env `DATABASE_URL` (`libsql://...`) dan `DATABASE_AUTH_TOKEN`.
2. Deploy pertama: jalankan `bun run db:migrate` dan `bun run db:seed` dengan env Turso tersebut.
3. Buat database Upstash Redis, set `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN`.
4. Set `ADMIN_PASSWORD` di Netlify. Build: `npm run build`, publish: `dist` (sudah di `netlify.toml`).

### Migrasi database
- **Manual** (default): `bun run db:migrate` dengan env Turso, sebelum deploy kode yang mengubah skema. Aman dijalankan berulang.
- **Otomatis**: set `AUTO_MIGRATE=true` di Netlify. Setiap build menjalankan migrasi dulu (`build:netlify` di `netlify.toml`), dan build gagal kalau migrasi gagal, jadi kode baru tidak aktif tanpa skemanya.
  Set variabel ini **hanya untuk konteks Production** (Netlify: Environment variables → Scopes/Deploy contexts), supaya deploy preview tidak menyentuh database produksi.
- `db:seed` tidak pernah otomatis.
