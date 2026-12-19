import { Link } from "wouter";
import type { Trip, TripState } from "../api";
import { fmtDate, fmtShort, yen } from "../lib/format";
import QuotaBar from "./QuotaBar";

const BADGE: Record<TripState, { label: string; cls: string }> = {
  open: { label: "Buka", cls: "bg-emerald-100 text-emerald-800" },
  full: { label: "Penuh", cls: "bg-amber-100 text-amber-800" },
  closed: { label: "Ditutup", cls: "bg-stone-200 text-stone-600" },
};

export default function TripCard({ trip }: { trip: Trip }) {
  const b = BADGE[trip.state];
  return (
    <Link
      href={`/trip/${trip.slug}`}
      className={`block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition active:scale-[.99] hover:shadow-md ${trip.state === "closed" ? "opacity-70" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xl font-bold">
          {trip.origin} <span className="text-rose-500">✈</span> {trip.destination}
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.cls}`}>{b.label}</span>
      </div>
      <p className="mt-1 text-sm text-stone-600">{trip.title}</p>

      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-stone-500">Berangkat</p>
          <p className="font-semibold">{fmtDate(trip.depart_date)}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500">Tutup koper</p>
          <p className="font-semibold">{fmtShort(trip.cutoff_date)}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500">Tiba di {trip.arrival_city}</p>
          <p className="font-semibold">{fmtShort(trip.arrival_date)}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500">Harga</p>
          <p className="font-semibold">{yen(trip.price_per_kg)}/kg</p>
        </div>
      </div>

      <div className="mt-3">
        <QuotaBar quota={trip.quota_kg} remaining={trip.remaining_kg} />
      </div>
    </Link>
  );
}
