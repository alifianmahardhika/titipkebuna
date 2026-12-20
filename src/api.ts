export type TripState = "open" | "full" | "closed";

export type Trip = {
  id: number;
  slug: string;
  title: string;
  origin: string;
  destination: string;
  arrival_city: string;
  depart_date: string;
  cutoff_date: string;
  arrival_date: string;
  quota_kg: number;
  price_per_kg: number;
  currency: string;
  notes: string;
  contact_wa: string;
  /** Hanya ada di respons admin; API publik tidak mengirimnya. */
  drop_off_address?: string;
  status: "open" | "closed";
  booked_kg: number;
  remaining_kg: number;
  state: TripState;
};

export type OrderInput = {
  name: string;
  wa_country_code: string;
  wa_number: string;
  weight_kg: number;
  item_description: string;
  destination_city: string;
  notes: string;
  agreed_rules: boolean;
};

export type OrderStatus = "pending" | "confirmed" | "cancelled";

export type OrderView = {
  code: string;
  status: OrderStatus;
  name: string;
  wa_country_code: string;
  wa_number: string;
  whatsapp: string;
  weight_kg: number;
  item_description: string;
  destination_city: string;
  notes: string;
  estimated_cost: number;
  contact_wa: string;
  drop_off_address: string;
  editable: boolean;
  max_weight_kg: number;
  trip: {
    slug: string;
    title: string;
    origin: string;
    destination: string;
    arrival_city: string;
    depart_date: string;
    cutoff_date: string;
    price_per_kg: number;
    state: TripState;
  };
};

export type Order = {
  id: number;
  code: string;
  trip_id: number;
  name: string;
  wa_country_code: string;
  wa_number: string;
  weight_kg: number;
  item_description: string;
  destination_city: string;
  notes: string;
  status: OrderStatus;
  created_at: string;
};

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit, token?: string): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Terjadi kesalahan", res.status);
  return data as T;
}

export const api = {
  trips: () => request<Trip[]>("/trips"),
  trip: (slug: string) => request<Trip>(`/trips/${slug}`),
  createOrder: (slug: string, body: OrderInput) =>
    request<OrderView>(`/trips/${slug}/orders`, { method: "POST", body: JSON.stringify(body) }),
  order: (code: string) => request<OrderView>(`/orders/${encodeURIComponent(code)}`),
  updateOrder: (code: string, body: Omit<OrderInput, "agreed_rules">) =>
    request<OrderView>(`/orders/${encodeURIComponent(code)}`, { method: "PUT", body: JSON.stringify(body) }),
  cancelOrder: (code: string) =>
    request<OrderView>(`/orders/${encodeURIComponent(code)}/cancel`, { method: "POST" }),
};

export const adminApi = (token: string) => ({
  trips: () => request<Trip[]>("/admin/trips", undefined, token),
  saveTrip: (id: number | null, body: unknown) =>
    request<{ ok: true }>(id ? `/admin/trips/${id}` : "/admin/trips", { method: id ? "PUT" : "POST", body: JSON.stringify(body) }, token),
  orders: (tripId: number) => request<Order[]>(`/admin/trips/${tripId}/orders`, undefined, token),
  setOrderStatus: (id: number, status: OrderStatus) =>
    request<{ ok: true }>(`/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }, token),
});
