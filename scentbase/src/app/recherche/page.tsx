import Link from "next/link";
import type { Metadata } from "next";
import { PerfumeGrid } from "@/components/perfume/perfume-card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { RemoteSearch } from "@/components/perfume/remote-search";
import { getFilterOptions, searchPerfumes } from "@/lib/services/search-service";
import { GENDERS, INTENSITY_SCALE, LONGEVITY_SCALE, OCCASIONS, PROJECTION_SCALE, SEASONS } from "@/lib/taxonomy";
import { searchParamsSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Recherche" };
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const flat = Object.fromEntries(Object.entries(searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const parsed = searchParamsSchema.safeParse(flat);
  const params = parsed.success ? parsed.data : searchParamsSchema.parse({});
  const [{ results, total, page, pages }, options] = await Promise.all([searchPerfumes(params), getFilterOptions()]);
  const remoteEnabled = process.env.FRAGRANCE_PROVIDER === "fragrantica";
  const activeFilters = Object.entries(flat).filter(([k, v]) => v && k !== "page" && k !== "sort").length;

  const pageHref = (p: number) => {
    const q = new URLSearchParams(Object.entries(flat).filter(([, v]) => v) as [string, string][]);
    q.set("page", String(p));
    return `/recherche?${q}`;
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="page-title mt-2">Explorer</h1>
      </header>

      <form className="space-y-4" action="/recherche">
        <div className="flex gap-2">
          <Input name="q" defaultValue={params.q} placeholder="Nom, marque, note, accord, famille…" aria-label="Recherche" className="h-12 rounded-full px-5" />
          <Button type="submit" size="lg">Rechercher</Button>
        </div>

        <details className="rounded-lg border bg-card p-4" open={activeFilters > (params.q ? 1 : 0)}>
          <summary className="cursor-pointer select-none text-sm">
            Filtres {activeFilters > 0 && <span className="text-gold">({activeFilters} actif{activeFilters > 1 ? "s" : ""})</span>}
          </summary>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <Filter label="Genre" name="gender" value={params.gender} options={GENDERS.map((g) => [g.value, g.name])} />
            <Filter label="Saison" name="season" value={params.season} options={SEASONS.map((s) => [s.slug, s.name])} />
            <Filter label="Occasion" name="occasion" value={params.occasion} options={OCCASIONS.map((o) => [o.slug, o.name])} />
            <Filter label="Famille" name="family" value={params.family} options={options.families.map((f) => [f.slug, f.name])} />
            <Suggest label="Note" name="note" value={params.note} placeholder="ex. Vétiver" options={options.notes.map((n) => n.name)} />
            <Filter label="Accord" name="accord" value={params.accord} options={options.accords.map((a) => [a.slug, a.name])} />
            <Suggest label="Marque" name="brand" value={params.brand} placeholder="ex. Chanel" options={options.brands.map((b) => b.name)} />
            <div className="space-y-1.5">
              <Label htmlFor="maxPrice">Prix max (€)</Label>
              <Input id="maxPrice" name="maxPrice" type="number" min={0} defaultValue={params.maxPrice} placeholder="ex. 100" />
            </div>
            <Filter label="Intensité min." name="minIntensity" value={params.minIntensity?.toString()} options={INTENSITY_SCALE.map((l, i) => [String(i + 1), l])} />
            <Filter label="Projection min." name="minProjection" value={params.minProjection?.toString()} options={PROJECTION_SCALE.map((l, i) => [String(i + 1), l])} />
            <Filter label="Longévité min." name="minLongevity" value={params.minLongevity?.toString()} options={LONGEVITY_SCALE.map((l, i) => [String(i + 1), l])} />
            <Filter
              label="Trier par"
              name="sort"
              value={params.sort}
              placeholder="Popularité"
              options={[["name", "Nom"], ["year", "Année (récent)"], ["rating", "Note communautaire"], ["price", "Prix croissant"]]}
            />
          </div>
          <div className="mt-4 flex gap-2">
            <Button type="submit" size="sm">Appliquer</Button>
            <Button asChild variant="ghost" size="sm"><Link href="/recherche">Réinitialiser</Link></Button>
          </div>
        </details>
      </form>

      <p className="text-sm text-muted-foreground" data-testid="result-count">
        {new Intl.NumberFormat("fr-FR").format(total)} parfum{total > 1 ? "s" : ""}
      </p>
      <PerfumeGrid perfumes={results} empty="Aucun parfum ne correspond à ces critères." />

      {pages > 1 && (
        <nav className="flex justify-center gap-2" aria-label="Pagination">
          {page > 1 && <Button asChild variant="outline" size="sm"><Link href={pageHref(page - 1)}>Précédent</Link></Button>}
          <span className="px-3 py-1.5 text-sm text-muted-foreground">Page {page} / {pages}</span>
          {page < pages && <Button asChild variant="outline" size="sm"><Link href={pageHref(page + 1)}>Suivant</Link></Button>}
        </nav>
      )}

      {params.q && remoteEnabled && <RemoteSearch query={params.q} />}
      {params.q && total === 0 && (
        <p className="text-sm text-muted-foreground">
          Le parfum n’est pas dans la base ? <Link href="/collection/ajouter" className="text-gold hover:underline">Ajoute-le manuellement</Link>.
        </p>
      )}
      <p className="text-xs text-muted-foreground">Données : Fragrantica et Parfumo.</p>
    </div>
  );
}

function Filter({ label, name, value, options, placeholder = "Tous" }: { label: string; name: string; value?: string; options: [string, string][]; placeholder?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Select id={name} name={name} defaultValue={value ?? ""}>
        <option value="">{placeholder}</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </Select>
    </div>
  );
}

/** Champ libre avec suggestions (marques et notes : trop nombreuses pour une liste déroulante) */
function Suggest({ label, name, value, options, placeholder }: { label: string; name: string; value?: string; options: string[]; placeholder?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={value} list={`${name}-options`} placeholder={placeholder} autoComplete="off" />
      <datalist id={`${name}-options`}>
        {options.map((o) => <option key={o} value={o} />)}
      </datalist>
    </div>
  );
}
