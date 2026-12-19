import type { OrderView } from "../api";
import { fmtDate, fmtKg, yen } from "./format";

export function waLink(order: OrderView) {
  const text = [
    `Halo, saya mau konfirmasi titipan jastip.`,
    ``,
    `Kode: ${order.code}`,
    `Trip: ${order.trip.title} (berangkat ${fmtDate(order.trip.depart_date)})`,
    `Nama: ${order.name}`,
    `Berat: ${fmtKg(order.weight_kg)} (estimasi ${yen(order.estimated_cost)})`,
    `Barang: ${order.item_description}`,
    `Tujuan di Jepang: ${order.destination_city}`,
    ...(order.notes ? [`Catatan: ${order.notes}`] : []),
  ].join("\n");
  return `https://wa.me/${order.contact_wa}?text=${encodeURIComponent(text)}`;
}
