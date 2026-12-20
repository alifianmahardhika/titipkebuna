import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, type OrderView, type Trip } from "../api";
import OrderCard from "../components/OrderCard";
import OrderForm from "../components/OrderForm";
import ProhibitedItems from "../components/ProhibitedItems";
import QuotaBar from "../components/QuotaBar";
import { fmtDate, yen } from "../lib/format";

function Step({ label, date, active }: { label: string; date: string; active?: boolean }) {
  return (
    <li className="flex-1 text-center">
      <div className={`mx-auto mb-1 size-3 rounded-full ${active ? "bg-clay-500" : "bg-sand-300"}`} />
      <p className="text-xs text-sand-500">{label}</p>
      <p className="text-sm font-semibold">{date}</p>
    </li>
  );
}

export default function TripDetail({ params }: { params: { slug: string } }) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<OrderView | null>(null);

  useEffect(() => {
    api.trip(params.slug).then(setTrip).catch((e) => setError(e.message));
  }, [params.slug]);

  if (error) return <p className="rounded-xl bg-clay-100 p-3 text-clay-800">{error}</p>;
  if (!trip) return <p className="text-sand-500">Memuat…</p>;

  const canOrder = trip.state === "open";

  return (
    <div className="grid gap-5">
      <Link href="/" className="text-sm text-sand-500">
        ← Semua jadwal
      </Link>

      <section className="rounded-2xl border border-sand-200 bg-surface p-4 grid gap-4">
        <div>
          <p className="text-2xl font-bold">
            {trip.origin} <span className="text-clay-500">✈</span> {trip.destination}
          </p>
          <p className="text-sand-600">{trip.title}</p>
        </div>

        <ol className="flex items-start rounded-xl bg-sand-50 py-3">
          <Step label="Tutup koper" date={fmtDate(trip.cutoff_date, { day: "numeric", month: "short" })} />
          <Step label="Berangkat" date={fmtDate(trip.depart_date, { day: "numeric", month: "short" })} active />
          <Step label={`Tiba ${trip.arrival_city}`} date={fmtDate(trip.arrival_date, { day: "numeric", month: "short" })} />
        </ol>

        <div className="rounded-xl bg-clay-50 p-3">
          <p className="text-2xl font-bold text-clay-700">
            {yen(trip.price_per_kg)} <span className="text-base font-medium">/ kg</span>
          </p>
          {trip.notes && <p className="text-sm text-clay-900/80">{trip.notes}</p>}
        </div>

        <QuotaBar quota={trip.quota_kg} remaining={trip.remaining_kg} />
      </section>

      <ProhibitedItems />

      <section id="form" className="rounded-2xl border border-sand-200 bg-surface p-4">
        {done ? (
          <div className="grid gap-4">
            <div>
              <h2 className="text-lg font-bold text-moss-700">✅ Titipan berhasil dikirim!</h2>
              <p className="text-sm text-sand-600">Simpan kode di bawah. Hubungi jastiper via WhatsApp untuk konfirmasi.</p>
            </div>
            <OrderCard order={done} />
            <Link href={`/cek/${done.code}`} className="text-center text-sm font-medium text-clay-600">
              Lihat / ubah titipan →
            </Link>
          </div>
        ) : (
          <>
            <h2 className="mb-4 text-lg font-bold">Form titipan</h2>
            {canOrder ? (
              <OrderForm
                mode="create"
                pricePerKg={trip.price_per_kg}
                maxKg={trip.remaining_kg}
                onSubmit={async (v) => {
                  const res = await api.createOrder(trip.slug, v);
                  setDone(res);
                  window.scrollTo({ top: document.getElementById("form")!.offsetTop - 70, behavior: "smooth" });
                }}
              />
            ) : (
              <p className="rounded-xl bg-sand-100 p-3 text-sand-600">
                {trip.state === "full" ? "Kuota sudah penuh." : "Pendaftaran trip ini sudah ditutup."}
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
