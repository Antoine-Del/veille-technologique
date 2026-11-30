/**
 * Fournisseur « Fragrantica » : récupération respectueuse.
 *  - vérifie robots.txt avant chaque chemin (mis en cache 24 h) ;
 *  - 1 requête max toutes les FRAGRANTICA_MIN_INTERVAL_MS (défaut 5 s), ou Crawl-delay s'il est plus long ;
 *  - User-Agent identifiable, timeout, 1 nouvelle tentative max sur erreur 5xx ;
 *  - pause de 30 min après un 403/429 (pas de contournement de protection) ;
 *  - cache des résultats (7 jours pour une fiche, 1 jour pour une recherche).
 * Seuls des faits unitaires sont stockés, à la demande, jamais une aspiration massive.
 */
import { cached, getCache, type CacheStore } from "./cache";
import { parseFragranticaPerfumePage, parseFragranticaSearch } from "./fragrantica-parser";
import { IntervalRateLimiter } from "./rate-limiter";
import { isPathAllowed, parseRobots, type RobotsRules } from "./robots";
import { ProviderError, type FragranceDataProvider, type NormalizedPerfume, type ProviderSearchResult } from "./types";

const BASE = "https://www.fragrantica.com";
const DAY = 86_400;

export interface FragranticaOptions {
  fetchImpl?: typeof fetch;
  cache?: CacheStore;
  minIntervalMs?: number;
  userAgent?: string;
  timeoutMs?: number;
}

export class FragranticaProvider implements FragranceDataProvider {
  readonly id = "fragrantica";
  readonly displayName = "Fragrantica";
  readonly attribution = "Données inspirées de Fragrantica";

  private readonly fetchImpl: typeof fetch;
  private readonly cache: CacheStore;
  private readonly limiter: IntervalRateLimiter;
  private readonly userAgent: string;
  private readonly timeoutMs: number;
  private robots: { rules: RobotsRules; at: number } | null = null;

  constructor(opts: FragranticaOptions = {}) {
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.cache = opts.cache ?? getCache();
    this.limiter = new IntervalRateLimiter(opts.minIntervalMs ?? Number(process.env.FRAGRANTICA_MIN_INTERVAL_MS ?? 5000));
    this.userAgent = opts.userAgent ?? process.env.FRAGRANTICA_USER_AGENT ?? "ScentbaseBot/0.1";
    this.timeoutMs = opts.timeoutMs ?? 10_000;
  }

  async search(query: string, opts?: { limit?: number }): Promise<ProviderSearchResult[]> {
    const q = query.trim();
    if (q.length < 2) return [];
    const path = `/search/?query=${encodeURIComponent(q)}`;
    const results = await cached(this.cache, `fragrantica:search:${q.toLowerCase()}`, DAY, async () =>
      parseFragranticaSearch(await this.fetchHtml(path)),
    );
    return results.slice(0, opts?.limit ?? 10);
  }

  async getPerfume(externalRef: string): Promise<NormalizedPerfume | null> {
    const url = new URL(externalRef, BASE);
    if (url.hostname !== "www.fragrantica.com" || !url.pathname.startsWith("/perfume/")) {
      throw new ProviderError("Référence Fragrantica invalide", "NOT_FOUND");
    }
    return cached(this.cache, `fragrantica:perfume:${url.pathname}`, 7 * DAY, async () =>
      parseFragranticaPerfumePage(await this.fetchHtml(url.pathname), url.toString()),
    );
  }

  private async loadRobots(): Promise<RobotsRules> {
    if (this.robots && Date.now() - this.robots.at < DAY * 1000) return this.robots.rules;
    const fromCache = await this.cache.get<RobotsRules>("fragrantica:robots");
    if (fromCache) {
      this.robots = { rules: fromCache, at: Date.now() };
      return fromCache;
    }
    let rules: RobotsRules;
    try {
      const res = await this.rawFetch("/robots.txt");
      // robots.txt inaccessible (4xx) → RFC 9309 autorise ; erreur serveur → on s'abstient
      if (res.status >= 500) throw new ProviderError("robots.txt indisponible", "NETWORK", true);
      rules = res.ok ? parseRobots(await res.text(), this.userAgent) : { allow: [], disallow: [], crawlDelaySec: null };
    } catch (e) {
      if (e instanceof ProviderError) throw e;
      throw new ProviderError("Impossible de lire robots.txt : récupération suspendue", "NETWORK", true);
    }
    await this.cache.set("fragrantica:robots", rules, DAY);
    this.robots = { rules, at: Date.now() };
    return rules;
  }

  private async rawFetch(path: string): Promise<Response> {
    if (this.limiter.isPaused()) throw new ProviderError("Source temporairement en pause (limitation)", "RATE_LIMITED", true);
    await this.limiter.acquire();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      return await this.fetchImpl(BASE + path, {
        headers: { "User-Agent": this.userAgent, Accept: "text/html,text/plain" },
        signal: controller.signal,
        cache: "no-store",
      });
    } catch (e) {
      if ((e as Error).name === "AbortError") throw new ProviderError("Délai dépassé", "TIMEOUT", true);
      throw new ProviderError(`Erreur réseau : ${(e as Error).message}`, "NETWORK", true);
    } finally {
      clearTimeout(timer);
    }
  }

  private async fetchHtml(path: string, attempt = 0): Promise<string> {
    const rules = await this.loadRobots();
    if (!isPathAllowed(rules, path.split("?")[0]) || !isPathAllowed(rules, path)) {
      throw new ProviderError(`Chemin interdit par robots.txt : ${path}`, "DISALLOWED_BY_ROBOTS");
    }
    const res = await this.rawFetch(path);
    if (res.status === 429 || res.status === 403) {
      this.limiter.pause(30 * 60 * 1000);
      throw new ProviderError(`Accès refusé ou limité par la source (${res.status})`, res.status === 429 ? "RATE_LIMITED" : "BLOCKED");
    }
    if (res.status === 404) throw new ProviderError("Introuvable", "NOT_FOUND");
    if (res.status >= 500) {
      if (attempt < 1) return this.fetchHtml(path, attempt + 1);
      throw new ProviderError(`Erreur serveur ${res.status}`, "NETWORK", true);
    }
    return res.text();
  }
}
