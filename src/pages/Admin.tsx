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
  status: "open" as "open" | "closed",
};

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
        {error && <p className="text-sm text-rose-700">{error}</p>}
        <button className="rounded-xl bg-rose-600 px-4 py-3 font-semibold text-white">Masuk</button>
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
        <button className="rounded-xl bg-rose-600 px-3 py-2 text-sm font-semibold text-white" onClick={() => setForm({ ...emptyTrip })}>
          + Trip baru
        </button>
      </div>
      {error && <p className="rounded-xl bg-rose-100 p-3 text-sm text-rose-800">{error}</p>}

      {form && (
        <form onSubmit={saveTrip} className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="font-bold">{form.id ? "Edit trip" : "Trip baru"}</h2>
          <input className="field" placeholder="Slug (mis. sub-kix-feb-2027)" value={form.slug} onChange={set("slug")} required />
          <input className="field" placeholder="Judul" value={form.title} onChange={set("title")} required />
          <div className="grid grid-cols-3 gap-2">
            <input className="field" placeholder="Asal" value={form.origin} onChange={set("origin")} required />
            <input className="field" placeholder="Tujuan" value={form.destination} onChange={set("destination")} required />
            <input className="field" placeholder="Kota tiba" value={form.arrival_city} onChange={set("arrival_city")} required />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="text-xs">Berangkat<input className="field" type="date" value={form.depart_date} onChange={set("depart_date")} required /></label>
            <label className="text-xs">Tutup koper<input className="field" type="date" value={form.cutoff_date} onChange={set("cutoff_date")} required /></label>
            <label className="text-xs">Tiba<input className="field" type="date" value={form.arrival_date} onChange={set("arrival_date")} required /></label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs">Kuota (kg)<input className="field" type="number" step="0.5" value={form.quota_kg} onChange={set("quota_kg")} required /></label>
            <label className="text-xs">Harga/kg (¥)<input className="field" type="number" value={form.price_per_kg} onChange={set("price_per_kg")} required /></label>
          </div>
          <input className="field" placeholder="WhatsApp jastiper, mis. 6281234567890" inputMode="numeric" value={form.contact_wa} onChange={set("contact_wa")} required />
          <textarea className="field" placeholder="Catatan" value={form.notes} onChange={set("notes")} />
          <select className="field" value={form.status} onChange={set("status")}>
            <option value="open">Buka</option>
            <option value="closed">Tutup manual</option>
          </select>
          <div className="flex gap-2">
            <button type="button" onClick={() => setForm(null)} className="rounded-xl border border-stone-300 px-4 py-2.5 font-semibold">Batal</button>
            <button className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 font-semibold text-white">Simpan</button>
          </div>
        </form>
      )}

      <div className="grid gap-2">
        {trips.map((t) => (
          <div key={t.id} className={`rounded-2xl border bg-white p-3 ${selected?.id === t.id ? "border-rose-400" : "border-stone-200"}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold">{t.origin} → {t.destination} · {fmtDate(t.depart_date)}</p>
                <p className="text-xs text-stone-500">{t.state} · terisi {fmtKg(t.booked_kg)} / {fmtKg(t.quota_kg)} · {yen(t.price_per_kg)}/kg</p>
              </div>
              <div className="flex shrink-0 gap-1.5 text-sm">
                <button className="rounded-lg border px-2.5 py-1.5" onClick={() => loadOrders(t)}>Titipan</button>
                <button
                  className="rounded-lg border px-2.5 py-1.5"
                  onClick={() => setForm({ ...t, notes: t.notes, contact_wa: t.contact_wa })}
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
          {orders.length === 0 && <p className="text-sm text-stone-500">Belum ada titipan.</p>}
          {orders.map((o) => (
            <div key={o.id} className="rounded-2xl border border-stone-200 bg-white p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{o.name} · {fmtKg(o.weight_kg)}</p>
                <span className="font-mono text-xs text-stone-500">{o.code}</span>
              </div>
              <p className="text-stone-600 whitespace-pre-wrap break-words">{o.item_description}</p>
              <p className="text-xs text-stone-500">Tujuan: {o.destination_city}{o.notes ? ` · ${o.notes}` : ""}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <a className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-white" target="_blank" rel="noreferrer" href={`https://wa.me/${o.wa_country_code}${o.wa_number}`}>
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
