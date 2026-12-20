import { fmtKg } from "../lib/format";

export default function QuotaBar({ quota, remaining }: { quota: number; remaining: number }) {
  const used = Math.min(100, Math.max(0, ((quota - remaining) / quota) * 100));
  const color = used >= 100 ? "bg-sand-400" : used >= 80 ? "bg-ochre-500" : "bg-moss-500";
  return (
    <div>
      <div className="flex justify-between text-xs text-sand-600 mb-1">
        <span>Sisa kuota</span>
        <span className="font-semibold">
          {fmtKg(remaining)} <span className="font-normal text-sand-400">/ {fmtKg(quota)}</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-sand-200 overflow-hidden" role="progressbar" aria-valuenow={Math.round(used)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full ${color} transition-all`} style={{ width: `${used}%` }} />
      </div>
    </div>
  );
}
