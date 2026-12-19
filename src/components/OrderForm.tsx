import { useState } from "react";
import type { OrderInput } from "../api";
import { yen } from "../lib/format";
import PhoneInput from "./PhoneInput";

type Props = {
  mode: "create" | "edit";
  pricePerKg: number;
  maxKg: number;
  initial?: Partial<OrderInput>;
  onSubmit: (v: OrderInput) => Promise<void>;
  onCancel?: () => void;
};

export default function OrderForm({ mode, pricePerKg, maxKg, initial, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [code, setCode] = useState(initial?.wa_country_code ?? "62");
  const [number, setNumber] = useState(initial?.wa_number ?? "");
  const [weight, setWeight] = useState(initial?.weight_kg ? String(initial.weight_kg) : "");
  const [item, setItem] = useState(initial?.item_description ?? "");
  const [city, setCity] = useState(initial?.destination_city ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [agreed, setAgreed] = useState(mode === "edit");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const kg = parseFloat(weight);
  const validKg = Number.isFinite(kg) && kg > 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!validKg) return setError("Isi berat titipan (kg)");
    if (kg > maxKg) return setError(`Berat melebihi sisa kuota (${maxKg} kg)`);
    if (!agreed) return setError("Centang persetujuan aturan barang terlarang");
    setBusy(true);
    try {
      await onSubmit({
        name,
        wa_country_code: code,
        wa_number: number,
        weight_kg: kg,
        item_description: item,
        destination_city: city,
        notes,
        agreed_rules: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <label className="grid gap-1">
        <span className="text-sm font-medium">Nama</span>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={80} />
      </label>

      <div className="grid gap-1">
        <span className="text-sm font-medium">Nomor WhatsApp</span>
        <PhoneInput code={code} number={number} onCode={setCode} onNumber={setNumber} />
        <span className="text-xs text-stone-500">Tanpa angka 0 di depan, mis. 81234567890</span>
      </div>

      <label className="grid gap-1">
        <span className="text-sm font-medium">Berat yang dititip (kg)</span>
        <input
          className="field"
          type="number"
          inputMode="decimal"
          step="0.5"
          min="0.5"
          max={maxKg}
          placeholder="mis. 2.5"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          required
        />
        <span className="text-xs text-stone-500">
          Maksimal {maxKg} kg
          {validKg && (
            <>
              {" "}· Estimasi biaya: <b className="text-stone-800">{yen(kg * pricePerKg)}</b> (belum termasuk ongkir lokal)
            </>
          )}
        </span>
      </label>

      <label className="grid gap-1">
        <span className="text-sm font-medium">Deskripsi barang</span>
        <textarea className="field min-h-24" value={item} onChange={(e) => setItem(e.target.value)} placeholder="Isi titipan, mis. snack kering, baju, buku" required maxLength={1000} />
      </label>

      <label className="grid gap-1">
        <span className="text-sm font-medium">Kota tujuan di Jepang</span>
        <input className="field" value={city} onChange={(e) => setCity(e.target.value)} placeholder="mis. Kanazawa, Osaka, Tokyo" required maxLength={80} />
      </label>

      <label className="grid gap-1">
        <span className="text-sm font-medium">
          Catatan <span className="text-stone-400 font-normal">(opsional)</span>
        </span>
        <textarea className="field min-h-16" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
      </label>

      {mode === "create" && (
        <label className="flex items-start gap-3 rounded-xl bg-stone-100 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-5 accent-rose-600 shrink-0" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>Saya sudah membaca daftar barang terlarang dan menjamin titipan saya tidak mengandung barang tersebut.</span>
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-rose-100 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-xl border border-stone-300 px-4 py-3 font-semibold">
            Batal
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-xl bg-rose-600 px-4 py-3 font-semibold text-white active:bg-rose-700 disabled:opacity-60"
        >
          {busy ? "Mengirim…" : mode === "create" ? "Kirim titipan" : "Simpan perubahan"}
        </button>
      </div>
    </form>
  );
}
