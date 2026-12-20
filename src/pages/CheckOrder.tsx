import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { api, type OrderView } from "../api";
import OrderCard from "../components/OrderCard";
import OrderForm from "../components/OrderForm";

export default function CheckOrder({ params }: { params: { code?: string } }) {
  const [, navigate] = useLocation();
  const [input, setInput] = useState(params.code ?? "");
  const [order, setOrder] = useState<OrderView | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setEditing(false);
    if (!params.code) {
      setOrder(null);
      return;
    }
    setLoading(true);
    setError("");
    api
      .order(params.code)
      .then(setOrder)
      .catch((e) => {
        setOrder(null);
        setError(e.message);
      })
      .finally(() => setLoading(false));
  }, [params.code]);

  async function cancel() {
    if (!order || !confirm("Batalkan titipan ini? Kuota akan dikembalikan.")) return;
    try {
      setOrder(await api.cancelOrder(order.code));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membatalkan");
    }
  }

  return (
    <div className="grid gap-5">
      <Link href="/" className="text-sm text-sand-500">
        ← Beranda
      </Link>
      <h1 className="text-xl font-bold">Cek titipan</h1>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const c = input.trim().toUpperCase();
          if (c) navigate(`/cek/${encodeURIComponent(c)}`);
        }}
      >
        <input
          className="field font-mono uppercase tracking-wider"
          placeholder="JST-XXXXXX"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
        />
        <button className="rounded-xl bg-clay-600 px-5 font-semibold text-white active:brightness-90">Cek</button>
      </form>

      {loading && <p className="text-sand-500">Memuat…</p>}
      {error && (
        <p role="alert" className="rounded-xl bg-clay-100 px-3 py-2 text-sm text-clay-800">
          {error}
        </p>
      )}

      {order &&
        (editing ? (
          <section className="rounded-2xl border border-sand-200 bg-surface p-4">
            <h2 className="mb-4 text-lg font-bold">Ubah titipan {order.code}</h2>
            <OrderForm
              mode="edit"
              pricePerKg={order.trip.price_per_kg}
              maxKg={order.max_weight_kg}
              initial={{
                name: order.name,
                wa_country_code: order.wa_country_code,
                wa_number: order.wa_number,
                weight_kg: order.weight_kg,
                item_description: order.item_description,
                destination_city: order.destination_city,
                notes: order.notes,
              }}
              onCancel={() => setEditing(false)}
              onSubmit={async ({ agreed_rules: _a, ...v }) => {
                setOrder(await api.updateOrder(order.code, v));
                setEditing(false);
              }}
            />
          </section>
        ) : (
          <OrderCard
            order={order}
            showCode={false}
            actions={
              order.editable ? (
                <div className="flex gap-2">
                  <button onClick={() => setEditing(true)} className="flex-1 rounded-xl border border-sand-300 bg-surface px-4 py-3 font-semibold">
                    ✏️ Ubah
                  </button>
                  <button onClick={cancel} className="rounded-xl border border-clay-300 px-4 py-3 font-semibold text-clay-600">
                    Batalkan
                  </button>
                </div>
              ) : order.status !== "cancelled" ? (
                <p className="text-center text-xs text-sand-500">Titipan sudah dikonfirmasi / pendaftaran ditutup. Untuk perubahan, hubungi jastiper via WhatsApp.</p>
              ) : null
            }
          />
        ))}
    </div>
  );
}
