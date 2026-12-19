export const yen = (n: number) => `¥${Math.round(n).toLocaleString("id-ID")}`;

export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  // "T00:00:00" supaya tidak bergeser karena zona waktu
  return new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", opts);
}

export const fmtShort = (iso: string) => fmtDate(iso, { day: "numeric", month: "short" });

export const fmtKg = (n: number) => `${+n.toFixed(2)} kg`;
