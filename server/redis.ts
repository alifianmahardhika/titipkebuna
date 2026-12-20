import { Redis } from "@upstash/redis";

// Klien Redis (Upstash REST) untuk sisi server. Jangan diimpor dari src/ (frontend),
// supaya token tidak ikut ke bundle browser.
// null = env belum diisi -> cache.ts jatuh ke cache memori (hanya untuk lokal).
export const redis: Redis | null =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? Redis.fromEnv()
    : null;
