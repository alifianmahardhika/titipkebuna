import { Redis } from "@upstash/redis";

// Klien Redis (Upstash REST) untuk sisi server. Jangan diimpor dari src/ (frontend),
// supaya token tidak ikut ke bundle browser.
// null = env belum diisi, atau DISABLE_REDIS=true -> cache.ts jatuh ke cache memori
// (hanya untuk lokal; hemat kuota Upstash saat coba-coba).
const disabled = ["1", "true"].includes((process.env.DISABLE_REDIS ?? "").toLowerCase());

export const redis: Redis | null =
  !disabled && process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? Redis.fromEnv()
    : null;
