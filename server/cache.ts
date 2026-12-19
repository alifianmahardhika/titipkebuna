import { Redis } from "@upstash/redis";

// Redis via HTTP (Upstash) supaya jalan di serverless Netlify.
// Tanpa env, pakai cache memori (cukup untuk development lokal).
const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const mem = new Map<string, unknown>();

// TTL hanya jaring pengaman; cache utamanya dihapus manual saat data berubah.
const SAFETY_TTL_SECONDS = 60 * 60 * 6;

export const cacheMode = redis ? "redis" : "memory";

export async function cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  try {
    const hit = redis ? await redis.get<T>(key) : (mem.get(key) as T | undefined);
    if (hit !== null && hit !== undefined) return hit;
  } catch (e) {
    console.error("cache read gagal, fallback ke DB", e);
  }
  const value = await loader();
  try {
    if (redis) await redis.set(key, value, { ex: SAFETY_TTL_SECONDS });
    else mem.set(key, value);
  } catch (e) {
    console.error("cache write gagal", e);
  }
  return value;
}

export async function invalidate(...keys: string[]) {
  if (!keys.length) return;
  try {
    if (redis) await redis.del(...keys);
    else keys.forEach((k) => mem.delete(k));
  } catch (e) {
    console.error("cache invalidate gagal", e);
  }
}

export const KEY_TRIPS = "trips:all";
export const keyTrip = (slug: string) => `trip:${slug}`;

// Hapus cache daftar + detail trip tertentu (dipanggil setiap data berubah).
export const invalidateTrip = (...slugs: (string | null | undefined)[]) =>
  invalidate(KEY_TRIPS, ...slugs.filter((s): s is string => !!s).map(keyTrip));
