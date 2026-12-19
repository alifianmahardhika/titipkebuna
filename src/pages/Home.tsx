import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, type Trip } from "../api";
import TripCard from "../components/TripCard";

export default function Home() {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.trips().then(setTrips).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="grid gap-5">
      <section className="rounded-3xl bg-gradient-to-br from-rose-500 to-orange-400 p-5 text-white">
        <h1 className="text-2xl font-bold">Titip barang ke Jepang ✈️</h1>
        <p className="mt-1 text-sm text-white/90">Pilih jadwal keberangkatan, cek sisa kuota, lalu titip langsung dari HP.</p>
        <Link href="/cek" className="mt-3 inline-block rounded-xl bg-white/20 px-3 py-2 text-sm font-semibold backdrop-blur">
          🔎 Sudah titip? Cek dengan kode
        </Link>
      </section>

      <h2 className="font-bold text-lg">Jadwal jastip</h2>
      {error && <p className="rounded-xl bg-rose-100 p-3 text-sm text-rose-800">{error}</p>}
      {!trips && !error && <p className="text-stone-500">Memuat…</p>}
      {trips?.length === 0 && <p className="text-stone-500">Belum ada jadwal jastip.</p>}
      <div className="grid gap-3">{trips?.map((t) => <TripCard key={t.id} trip={t} />)}</div>
    </div>
  );
}
