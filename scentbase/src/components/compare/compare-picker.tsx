"use client";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

type Hit = { slug: string; name: string; brand: { name: string }; year: number | null };

/** Recherche de parfums à comparer (2 à 4), sur tout le catalogue. */
export function ComparePicker({ selected }: { selected: { slug: string; label: string }[] }) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const slugs = selected.map((s) => s.slug);
  const go = (list: string[]) => router.push(list.length ? `/comparateur?p=${list.join(",")}` : "/comparateur");

  useEffect(() => {
    if (q.trim().length < 2) return setHits([]);
    const t = setTimeout(async () => {
      abort.current?.abort();
      abort.current = new AbortController();
      setLoading(true);
      try {
        const res = await fetch(`/api/perfumes?q=${encodeURIComponent(q)}`, { signal: abort.current.signal });
        const data = await res.json();
        setHits((data.results as Hit[]).filter((h) => !slugs.includes(h.slug)).slice(0, 8));
        setActive(0);
      } catch {
        /* requête annulée */
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const pick = (h: Hit) => {
    setQ("");
    setHits([]);
    go([...slugs, h.slug]);
  };

  return (
    <div className="space-y-3">
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {selected.map((s) => (
            <li key={s.slug} className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/10 py-1 pl-3 pr-1 text-sm">
              {s.label}
              <button onClick={() => go(slugs.filter((x) => x !== s.slug))} aria-label={`Retirer ${s.label}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected.length < 4 && (
        <div className="relative max-w-xl">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-label="Ajouter un parfum à comparer"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === "Enter" && hits[active]) { e.preventDefault(); pick(hits[active]); }
              if (e.key === "Escape") setHits([]);
            }}
            placeholder={`Ajouter un parfum (${selected.length}/4) : nom ou marque…`}
            className="h-12 w-full rounded-full border border-input bg-card pl-11 pr-4 text-base outline-none focus:border-gold"
          />
          {(hits.length > 0 || (loading && q.length >= 2)) && (
            <ul id={listId} role="listbox" className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border bg-card shadow-[0_16px_40px_-16px_rgba(0,0,0,0.7)]">
              {loading && !hits.length && <li className="px-4 py-3 text-sm text-muted-foreground">Recherche…</li>}
              {hits.map((h, i) => (
                <li
                  key={h.slug}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => { e.preventDefault(); pick(h); }}
                  onMouseEnter={() => setActive(i)}
                  className={`cursor-pointer px-4 py-3 text-sm ${i === active ? "bg-secondary" : ""}`}
                >
                  <span className="text-gold">{h.brand.name}</span> · {h.name}
                  {h.year ? <span className="text-muted-foreground"> · {h.year}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
