import { describe, expect, it, vi } from "vitest";
import { MemoryCache, cached } from "@/lib/fragrance-data-provider/cache";
import { IntervalRateLimiter } from "@/lib/fragrance-data-provider/rate-limiter";
import { isPathAllowed, parseRobots } from "@/lib/fragrance-data-provider/robots";
import { parseFragranticaPerfumePage } from "@/lib/fragrance-data-provider/fragrantica-parser";
import { FragranticaProvider } from "@/lib/fragrance-data-provider/fragrantica-provider";
import { ProviderError } from "@/lib/fragrance-data-provider/types";

describe("robots.txt", () => {
  const txt = `User-agent: *\nDisallow: /search/\nAllow: /search/public$\nCrawl-delay: 10\n\nUser-agent: BadBot\nDisallow: /`;
  it("applique les règles du groupe *", () => {
    const r = parseRobots(txt, "ScentbaseBot/0.1");
    expect(r.crawlDelaySec).toBe(10);
    expect(isPathAllowed(r, "/search/?query=x")).toBe(false);
    expect(isPathAllowed(r, "/search/public")).toBe(true);
    expect(isPathAllowed(r, "/perfume/Chanel/Bleu-9099.html")).toBe(true);
  });
  it("applique un groupe spécifique à l'agent", () => {
    expect(isPathAllowed(parseRobots(txt, "BadBot/1.0"), "/perfume/x")).toBe(false);
  });
});

describe("cache mémoire", () => {
  it("expire selon le TTL et évince en LRU", async () => {
    let now = 0;
    const c = new MemoryCache(2, () => now);
    await c.set("a", 1, 10);
    await c.set("b", 2, 10);
    await c.get("a"); // a devient récent
    await c.set("c", 3, 10); // évince b
    expect(await c.get("b")).toBeNull();
    expect(await c.get("a")).toBe(1);
    now = 11_000;
    expect(await c.get("a")).toBeNull();
  });
  it("cached() n'appelle la fonction qu'une fois", async () => {
    const c = new MemoryCache();
    const fn = vi.fn(async () => 42);
    await cached(c, "k", 60, fn);
    expect(await cached(c, "k", 60, fn)).toBe(42);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("limiteur de débit", () => {
  it("espace les requêtes d'au moins l'intervalle", async () => {
    let now = 0;
    const waits: number[] = [];
    const lim = new IntervalRateLimiter(5000, () => now, async (ms) => { waits.push(ms); now += ms; });
    await lim.acquire();
    await lim.acquire();
    await lim.acquire();
    expect(waits).toEqual([5000, 5000]);
  });
  it("se met en pause", () => {
    const lim = new IntervalRateLimiter(1000, () => 0);
    lim.pause(1000);
    expect(lim.isPaused()).toBe(true);
  });
});

const PAGE = `<html><body>
<h1 itemprop="name">Bleu de Chanel Chanel for men</h1>
<span itemprop="brand"><span itemprop="name">Chanel</span></span>
<p>Bleu de Chanel was launched in 2010.</p>
<div class="accord-bar" style="width: 100%;">citrus</div>
<div class="accord-bar" style="width: 72.5%;">woody</div>
<h4>Top Notes</h4><div><a>Grapefruit</a><a>Lemon</a></div>
<h4>Middle Notes</h4><div><a>Ginger</a></div>
<h4>Base Notes</h4><div><a>Incense</a></div>
<span itemprop="ratingValue">4.25</span><span itemprop="ratingCount">20,123</span>
</body></html>`;

describe("parseur Fragrantica", () => {
  it("extrait les faits sans inventer le reste", () => {
    const p = parseFragranticaPerfumePage(PAGE, "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-9099.html", new Date("2026-01-01"))!;
    expect(p.name).toBe("Bleu de Chanel");
    expect(p.brand.name).toBe("Chanel");
    expect(p.gender).toBe("MALE");
    expect(p.year).toBe(2010);
    expect(p.accords.map((a) => [a.slug, a.strength])).toEqual([["citrus", 100], ["woody", 73]]);
    expect(p.notes.top.map((n) => n.name)).toEqual(["Grapefruit", "Lemon"]);
    expect(p.rating).toBe(8.5);
    expect(p.ratingCount).toBe(20123);
    // Champs non fournis par la page → null (affichés « Non renseigné »)
    expect(p.projection).toBeNull();
    expect(p.description).toBeNull();
    expect(p.price).toBeNull();
    expect(p.source.name).toBe("Fragrantica");
  });
  it("renvoie null sur une page illisible", () => {
    expect(parseFragranticaPerfumePage("<html></html>", "https://www.fragrantica.com/perfume/x")).toBeNull();
  });
});

describe("FragranticaProvider", () => {
  const mkFetch = (routes: Record<string, { status: number; body: string }>) =>
    vi.fn(async (url: string) => {
      const path = url.replace("https://www.fragrantica.com", "");
      const r = routes[path] ?? { status: 404, body: "" };
      return new Response(r.body, { status: r.status });
    }) as unknown as typeof fetch;

  it("refuse un chemin interdit par robots.txt sans le requêter", async () => {
    const fetchImpl = mkFetch({ "/robots.txt": { status: 200, body: "User-agent: *\nDisallow: /perfume/" } });
    const p = new FragranticaProvider({ fetchImpl, cache: new MemoryCache(), minIntervalMs: 0 });
    await expect(p.getPerfume("/perfume/Chanel/Bleu-de-Chanel-9099.html")).rejects.toMatchObject({ code: "DISALLOWED_BY_ROBOTS" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("met la fiche en cache et se met en pause sur 429", async () => {
    const fetchImpl = mkFetch({
      "/robots.txt": { status: 200, body: "User-agent: *\nDisallow: /admin/" },
      "/perfume/Chanel/Bleu-de-Chanel-9099.html": { status: 200, body: PAGE },
      "/perfume/X/Y-1.html": { status: 429, body: "" },
    });
    const p = new FragranticaProvider({ fetchImpl, cache: new MemoryCache(), minIntervalMs: 0 });
    const a = await p.getPerfume("/perfume/Chanel/Bleu-de-Chanel-9099.html");
    const b = await p.getPerfume("https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-9099.html");
    expect(a?.name).toBe("Bleu de Chanel");
    expect(b).toEqual(a);
    expect(fetchImpl).toHaveBeenCalledTimes(2); // robots + 1 fiche
    await expect(p.getPerfume("/perfume/X/Y-1.html")).rejects.toMatchObject({ code: "RATE_LIMITED" });
    await expect(p.getPerfume("/perfume/X/Z-2.html")).rejects.toBeInstanceOf(ProviderError);
  });

  it("rejette une référence hors du domaine", async () => {
    const p = new FragranticaProvider({ fetchImpl: mkFetch({}), cache: new MemoryCache(), minIntervalMs: 0 });
    await expect(p.getPerfume("https://evil.example.com/perfume/x")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
