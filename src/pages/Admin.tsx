import { useCallback, useEffect, useMemo, useState } from "react";
import { adminApi, type Order, type OrderStatus, type Trip } from "../api";
import { fmtDate, fmtKg, yen } from "../lib/format";

const TOKEN_KEY = "admin-token";

const emptyTrip = {
  slug: "",
  title: "",
  origin: "SUB",
  destination: "KIX",
  arrival_city: "Kanazawa",
  depart_date: "",
  cutoff_date: "",
  arrival_date: "",
  quota_kg: 25,
  price_per_kg: 1200,
  notes: "Biaya belum termasuk ongkir lokal di Jepang.",
  contact_wa: "",
  drop_off_address: "",
  status: "open" as "open" | "closed",
};

function Field({ label, hint, optional, children }: { label: string; hint?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <label className="grid content-start gap-1">
      <span className="text-sm font-medium">
        {label} {optional && <span className="font-normal text-sand-400">(opsional)</span>}
      </span>
      {children}
      {hint && <span className="text-xs text-sand-500">{hint}</span>}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-3 border-t border-sand-200 pt-3">
      <legend className="sr-only">{title}</legend>
      <p className="text-xs font-semibold uppercase tracking-wide text-clay-600">{title}</p>
      {children}
    </fieldset>
  );
}

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [pass, setPass] = useState("");
  const [authed, setAuthed] = useState(false);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Trip | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [form, setForm] = useState<(typeof emptyTrip & { id?: number }) | null>(null);

  const api = useMemo(() => adminApi(token), [token]);

  const loadTrips = useCallback(async () => {
    try {
      setTrips(await api.trips());
      setAuthed(true);
      setError("");
    } catch (e) {
      setAuthed(false);
      sessionStorage.removeItem(TOKEN_KEY);
      if (token) setError(e instanceof Error ? e.message : "Gagal");
    }
  }, [api, token]);

  useEffect(() => {
    if (token) loadTrips();
  }, [token, loadTrips]);

  const loadOrders = useCallback(
    async (t: Trip) => {
      setSelected(t);
      setOrders(await api.orders(t.id));
    },
    [api],
  );

  if (!authed) {
    return (
      <form
        className="mx-auto grid max-w-sm gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          sessionStorage.setItem(TOKEN_KEY, pass);
          setToken(pass);
        }}
      >
        <h1 className="text-xl font-bold">Admin</h1>
        <input className="field" type="password" placeholder="Password" value={pass} onChange={(e) => setPass(e.target.value)} autoFocus />
        {error && <p className="text-sm text-clay-700">{error}</p>}
        <button className="rounded-xl bg-clay-600 px-4 py-3 font-semibold text-white">Masuk</button>
      </form>
    );
  }

  async function saveTrip(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const { id, ...body } = form;
    try {
      await api.saveTrip(id ?? null, { ...body, quota_kg: Number(body.quota_kg), price_per_kg: Number(body.price_per_kg) });
      setForm(null);
      setError("");
      await loadTrips();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    }
  }

  async function setStatus(o: Order, status: OrderStatus) {
    await api.setOrderStatus(o.id, status);
    if (selected) await loadOrders(selected);
    await loadTrips();
  }

  const set = (k: keyof typeof emptyTrip) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => (f ? { ...f, [k]: e.target.value } : f));

  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Admin</h1>
        <button className="rounded-xl bg-clay-600 px-3 py-2 text-sm font-semibold text-white" onClick={() => setForm({ ...emptyTrip })}>
          + Trip baru
        </button>
      </div>
      {error && <p className="rounded-xl bg-clay-100 p-3 text-sm text-clay-800">{error}</p>}

      {form && (
        <form onSubmit={saveTrip} className="grid gap-3 rounded-2xl border border-sand-200 bg-surface p-4">
          <h2 className="font-bold">{form.id ? "Edit trip" : "Trip baru"}</h2>

          <Section title="Informasi trip">
            <Field label="Judul" hint="Nama jastip yang tampil di daftar dan halaman detail. Contoh: Jastip Surabaya → Jepang, Februari 2027">
              <input className="field" value={form.title} onChange={set("title")} required />
            </Field>
            <Field
              label="Slug (alamat link)"
              hint="Bagian akhir link trip: /trip/slug-ini. Huruf kecil, angka, dan tanda - saja. Contoh: sub-kix-feb-2027. Jangan diubah setelah link dibagikan, karena link lama jadi tidak berlaku."
            >
              <input className="field" value={form.slug} onChange={set("slug")} required />
            </Field>
          </Section>

          <Section title="Rute">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Asal" hint="Kode bandara berangkat. Contoh: SUB">
                <input className="field" value={form.origin} onChange={set("origin")} required />
              </Field>
              <Field label="Tujuan" hint="Kode bandara tiba di Jepang. Contoh: KIX">
                <input className="field" value={form.destination} onChange={set("destination")} required />
              </Field>
              <Field label="Kota tiba" hint="Kota akhir di Jepang tempat barang dibagikan. Contoh: Kanazawa">
                <input className="field" value={form.arrival_city} onChange={set("arrival_city")} required />
              </Field>
            </div>
          </Section>

          <Section title="Jadwal">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Tanggal berangkat" hint="Tanggal terbang dari Indonesia.">
                <input className="field" type="date" value={form.depart_date} onChange={set("depart_date")} required />
              </Field>
              <Field label="Tutup koper" hint="Batas terakhir titip. Lewat tanggal ini pendaftaran otomatis ditutup.">
                <input className="field" type="date" value={form.cutoff_date} onChange={set("cutoff_date")} required />
              </Field>
              <Field label="Estimasi tiba" hint="Perkiraan tiba di kota tujuan.">
                <input className="field" type="date" value={form.arrival_date} onChange={set("arrival_date")} required />
              </Field>
            </div>
          </Section>

          <Section title="Kuota dan harga">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Kuota (kg)" hint="Total bagasi yang tersedia. Sisa kuota berkurang otomatis setiap ada titipan.">
                <input className="field" type="number" step="0.5" min="0.5" value={form.quota_kg} onChange={set("quota_kg")} required />
              </Field>
              <Field label="Harga per kg (¥)" hint="Dalam yen, tanpa titik atau koma. Contoh: 1200">
                <input className="field" type="number" min="1" value={form.price_per_kg} onChange={set("price_per_kg")} required />
              </Field>
            </div>
            <Field label="Catatan harga" optional hint="Tampil di halaman detail di bawah harga. Contoh: Belum termasuk ongkir lokal di Jepang.">
              <textarea className="field" value={form.notes} onChange={set("notes")} />
            </Field>
          </Section>

          <Section title="Kontak dan pengiriman">
            <Field
              label="WhatsApp jastiper"
              hint="Pakai kode negara, tanpa + dan tanpa spasi. Contoh: 6281234567890. Dipakai untuk tombol chat setelah penitip submit."
            >
              <input className="field" inputMode="numeric" value={form.contact_wa} onChange={set("contact_wa")} required />
            </Field>
            <Field
              label="Alamat pengiriman barang"
              optional
              hint="Alamat tujuan kirim barang ke jastiper. Hanya tampil ke penitip setelah submit, tidak terlihat di halaman publik."
            >
              <textarea className="field min-h-24" placeholder="Nama penerima, alamat lengkap, kode pos, no. HP" value={form.drop_off_address} onChange={set("drop_off_address")} />
            </Field>
          </Section>

          <Section title="Status">
            <Field label="Status pendaftaran" hint="Buka = menerima titipan. Tutup manual = hentikan pendaftaran sekarang, walau belum lewat tanggal tutup koper.">
              <select className="field" value={form.status} onChange={set("status")}>
                <option value="open">Buka</option>
                <option value="closed">Tutup manual</option>
              </select>
            </Field>
          </Section>

          <div className="flex gap-2">
            <button type="button" onClick={() => setForm(null)} className="rounded-xl border border-sand-300 px-4 py-2.5 font-semibold">Batal</button>
            <button className="flex-1 rounded-xl bg-clay-600 px-4 py-2.5 font-semibold text-white">Simpan</button>
          </div>
        </form>
      )}

      <div className="grid gap-2">
        {trips.map((t) => (
          <div key={t.id} className={`rounded-2xl border bg-surface p-3 ${selected?.id === t.id ? "border-clay-400" : "border-sand-200"}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold">{t.origin} → {t.destination} · {fmtDate(t.depart_date)}</p>
                <p className="text-xs text-sand-500">{t.state} · terisi {fmtKg(t.booked_kg)} / {fmtKg(t.quota_kg)} · {yen(t.price_per_kg)}/kg</p>
              </div>
              <div className="flex shrink-0 gap-1.5 text-sm">
                <button className="rounded-lg border px-2.5 py-1.5" onClick={() => loadOrders(t)}>Titipan</button>
                <button
                  className="rounded-lg border px-2.5 py-1.5"
                  onClick={() => setForm({ ...t, drop_off_address: t.drop_off_address ?? "" })}
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <section className="grid gap-2">
          <h2 className="font-bold">Titipan: {selected.title}</h2>
          {orders.length === 0 && <p className="text-sm text-sand-500">Belum ada titipan.</p>}
          {orders.map((o) => (
            <div key={o.id} className="rounded-2xl border border-sand-200 bg-surface p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{o.name} · {fmtKg(o.weight_kg)}</p>
                <span className="font-mono text-xs text-sand-500">{o.code}</span>
              </div>
              <p className="text-sand-600 whitespace-pre-wrap break-words">{o.item_description}</p>
              <p className="text-xs text-sand-500">Tujuan: {o.destination_city}{o.notes ? ` · ${o.notes}` : ""}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <a className="rounded-lg bg-moss-600 px-2.5 py-1.5 text-white" target="_blank" rel="noreferrer" href={`https://wa.me/${o.wa_country_code}${o.wa_number}`}>
                  WA +{o.wa_country_code}{o.wa_number}
                </a>
                <select className="rounded-lg border px-2 py-1.5" value={o.status} onChange={(e) => setStatus(o, e.target.value as OrderStatus)}>
                  <option value="pending">Menunggu</option>
                  <option value="confirmed">Terkonfirmasi</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>
              </div>
            </div>
          ))}
          <p className="text-sm font-semibold">
            Total aktif: {fmtKg(orders.filter((o) => o.status !== "cancelled").reduce((a, o) => a + o.weight_kg, 0))}
          </p>
        </section>
      )}
    </div>
  );
}
