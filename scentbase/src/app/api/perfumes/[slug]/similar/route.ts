import { error, handler, json } from "@/lib/api";
import { cheaperAlternatives, findSimilar } from "@/lib/domain/similarity";
import { getPerfumesBySlugs, getSimilarityCandidates } from "@/lib/services/perfume-service";

export const dynamic = "force-dynamic";
export const GET = handler(async (_u, _req: Request, { params }: { params: { slug: string } }) => {
  const [target] = await getPerfumesBySlugs([params.slug]);
  if (!target) return error(404, "Parfum introuvable");
  const catalog = await getSimilarityCandidates(target, 1500);
  const slim = <T extends { perfume: { slug: string; name: string; brand: { name: string } } }>(r: T) => ({ ...r, perfume: { slug: r.perfume.slug, name: r.perfume.name, brand: r.perfume.brand.name } });
  return json({ similar: findSimilar(target, catalog, 12, 0.25).map(slim), cheaper: cheaperAlternatives(target, catalog).map(slim) });
});
