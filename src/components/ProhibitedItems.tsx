import { PROHIBITED, PROHIBITED_NOTE } from "../data/prohibited";

export default function ProhibitedItems() {
  return (
    <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4" aria-labelledby="prohibited-title">
      <h2 id="prohibited-title" className="font-bold text-rose-700 flex items-center gap-2">
        🚫 Barang yang dilarang dibawa
      </h2>
      <p className="text-sm text-rose-900/80 mt-1">Baca dulu sebelum titip. Barang berikut tidak akan diterima.</p>
      <div className="mt-3 grid gap-3">
        {PROHIBITED.map((g) => (
          <div key={g.title} className="rounded-xl bg-white/70 p-3">
            <h3 className="text-sm font-semibold text-stone-800">
              {g.icon} {g.title}
            </h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-stone-700 space-y-0.5">
              {g.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-rose-900/70">{PROHIBITED_NOTE}</p>
    </section>
  );
}
