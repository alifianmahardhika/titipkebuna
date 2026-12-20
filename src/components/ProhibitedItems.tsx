import { PROHIBITED, PROHIBITED_NOTE } from "../data/prohibited";

export default function ProhibitedItems() {
  return (
    <section className="rounded-2xl border border-clay-200 bg-clay-50 p-4" aria-labelledby="prohibited-title">
      <h2 id="prohibited-title" className="font-bold text-clay-700 flex items-center gap-2">
        🚫 Barang yang dilarang dibawa
      </h2>
      <p className="text-sm text-clay-900/80 mt-1">Baca dulu sebelum titip. Barang berikut tidak akan diterima.</p>
      <div className="mt-3 grid gap-3">
        {PROHIBITED.map((g) => (
          <div key={g.title} className="rounded-xl bg-surface/70 p-3">
            <h3 className="text-sm font-semibold text-sand-800">
              {g.icon} {g.title}
            </h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-sand-700 space-y-0.5">
              {g.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-clay-900/70">{PROHIBITED_NOTE}</p>
    </section>
  );
}
