"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { importFromProvider, searchRemote } from "@/server/actions/provider";

/** Recherche à la demande sur la source distante (Fragrantica), avec import unitaire */
export function RemoteSearch({ query }: { query: string }) {
  const router = useRouter();
  const [items, setItems] = useState<{ externalRef: string; name: string; brand: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <section className="rounded-lg border border-dashed p-4">
      <p className="text-sm">Chercher « {query} » sur la source externe (requête limitée, mise en cache).</p>
      <Button
        className="mt-3"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await searchRemote(query);
            if (r.ok) setItems(r.data ?? []);
            else setError(r.error);
          })
        }
      >
        Rechercher sur Fragrantica
      </Button>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      {items && (
        <ul className="mt-3 divide-y">
          {items.length === 0 && <li className="py-2 text-sm text-muted-foreground">Aucun résultat.</li>}
          {items.map((it) => (
            <li key={it.externalRef} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="capitalize">{it.brand} — {it.name}</span>
              <Button
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await importFromProvider(it.externalRef);
                    if (r.ok) router.push(`/parfum/${r.data!.slug}`);
                    else setError(r.error);
                  })
                }
              >
                Importer
              </Button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Données inspirées de Fragrantica. Seuls les faits de base (notes, accords) sont importés.</p>
    </section>
  );
}
