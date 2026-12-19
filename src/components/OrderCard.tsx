import { useState } from "react";
import { Link } from "wouter";
import type { OrderView } from "../api";
import { fmtDate, fmtKg, yen } from "../lib/format";
import { waLink } from "../lib/wa";

const STATUS: Record<OrderView["status"], { label: string; cls: string }> = {
  pending: { label: "Menunggu konfirmasi", cls: "bg-amber-100 text-amber-800" },
  confirmed: { label: "Terkonfirmasi", cls: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "Dibatalkan", cls: "bg-stone-200 text-stone-600" },
};

export function CodeBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl border-2 border-dashed border-rose-300 bg-rose-50 p-4 text-center">
      <p className="text-xs text-rose-800">Kode titipan kamu — simpan untuk cek atau ubah titipan</p>
      <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-rose-700 select-all">{code}</p>
      <button
        type="button"
        className="mt-2 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-rose-700 border border-rose-200"
        onClick={() => {
          navigator.clipboard?.writeText(code).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
      >
        {copied ? "✓ Tersalin" : "Salin kode"}
      </button>
    </div>
  );
}

export default function OrderCard({ order, showCode = true, actions }: { order: OrderView; showCode?: boolean; actions?: React.ReactNode }) {
  const st = STATUS[order.status];
  return (
    <div className="grid gap-4">
      {showCode && <CodeBox code={order.code} />}

      <div className="rounded-2xl border border-stone-200 bg-white p-4">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/trip/${order.trip.slug}`} className="font-semibold text-stone-800 hover:text-rose-600">
            {order.trip.title}
          </Link>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>
        </div>
        <p className="text-sm text-stone-500">
          {order.trip.origin} → {order.trip.destination} · berangkat {fmtDate(order.trip.depart_date)}
        </p>
        <dl className="mt-3 grid grid-cols-[7.5rem_1fr] gap-y-1.5 text-sm">
          <dt className="text-stone-500">Nama</dt>
          <dd>{order.name}</dd>
          <dt className="text-stone-500">WhatsApp</dt>
          <dd>{order.whatsapp}</dd>
          <dt className="text-stone-500">Berat</dt>
          <dd>{fmtKg(order.weight_kg)}</dd>
          <dt className="text-stone-500">Estimasi biaya</dt>
          <dd>
            <b>{yen(order.estimated_cost)}</b> <span className="text-stone-500">(belum termasuk ongkir lokal)</span>
          </dd>
          <dt className="text-stone-500">Barang</dt>
          <dd className="whitespace-pre-wrap break-words">{order.item_description}</dd>
          <dt className="text-stone-500">Tujuan</dt>
          <dd>{order.destination_city}</dd>
          {order.notes && (
            <>
              <dt className="text-stone-500">Catatan</dt>
              <dd className="whitespace-pre-wrap break-words">{order.notes}</dd>
            </>
          )}
        </dl>
      </div>

      {order.status !== "cancelled" && (
        <a
          href={waLink(order)}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl bg-emerald-600 px-4 py-3 text-center font-semibold text-white active:bg-emerald-700"
        >
          💬 Chat jastiper via WhatsApp
        </a>
      )}
      {actions}
    </div>
  );
}
