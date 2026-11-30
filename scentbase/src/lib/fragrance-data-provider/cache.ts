/**
 * Cache clé/valeur avec TTL. Redis si REDIS_URL est défini, sinon LRU en mémoire.
 */
export interface CacheStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
}

export class MemoryCache implements CacheStore {
  private store = new Map<string, { value: unknown; expiresAt: number }>();
  constructor(private readonly maxEntries = 500, private readonly now: () => number = Date.now) {}

  async get<T>(key: string): Promise<T | null> {
    const hit = this.store.get(key);
    if (!hit) return null;
    if (hit.expiresAt <= this.now()) {
      this.store.delete(key);
      return null;
    }
    // LRU : réinsertion en fin de Map
    this.store.delete(key);
    this.store.set(key, hit);
    return hit.value as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    if (this.store.has(key)) this.store.delete(key);
    this.store.set(key, { value, expiresAt: this.now() + ttlSeconds * 1000 });
    while (this.store.size > this.maxEntries) {
      const oldest = this.store.keys().next().value as string;
      this.store.delete(oldest);
    }
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  get size() {
    return this.store.size;
  }
}

interface RedisLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, mode: "EX", ttl: number): Promise<unknown>;
  del(key: string): Promise<unknown>;
}

export class RedisCache implements CacheStore {
  constructor(private readonly client: RedisLike, private readonly prefix = "scentbase:") {}
  async get<T>(key: string): Promise<T | null> {
    const raw = await this.client.get(this.prefix + key);
    return raw ? (JSON.parse(raw) as T) : null;
  }
  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    await this.client.set(this.prefix + key, JSON.stringify(value), "EX", ttlSeconds);
  }
  async delete(key: string): Promise<void> {
    await this.client.del(this.prefix + key);
  }
}

const globalForCache = globalThis as unknown as { scentbaseCache?: CacheStore };

export function getCache(): CacheStore {
  if (globalForCache.scentbaseCache) return globalForCache.scentbaseCache;
  let cache: CacheStore = new MemoryCache();
  const url = process.env.REDIS_URL;
  if (url) {
    try {
      const Redis = require("ioredis") as typeof import("ioredis").default;
      const client = new Redis(url, { maxRetriesPerRequest: 1, lazyConnect: false });
      client.on("error", (e: Error) => console.warn("[cache] Redis indisponible :", e.message));
      cache = new RedisCache(client);
    } catch (e) {
      console.warn("[cache] ioredis non chargé, repli sur la mémoire", e);
    }
  }
  globalForCache.scentbaseCache = cache;
  return cache;
}

/** Récupère depuis le cache ou calcule puis met en cache. */
export async function cached<T>(cache: CacheStore, key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T> {
  try {
    const hit = await cache.get<T>(key);
    if (hit !== null) return hit;
  } catch {
    /* cache indisponible : on continue */
  }
  const value = await fn();
  try {
    await cache.set(key, value, ttlSeconds);
  } catch {
    /* ignore */
  }
  return value;
}
