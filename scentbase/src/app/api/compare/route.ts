import { z } from "zod";
import { error, handler, json } from "@/lib/api";
import { comparePerfumes } from "@/lib/domain/comparison";
import { getPerfumesBySlugs } from "@/lib/services/perfume-service";

export const dynamic = "force-dynamic";
/** POST /api/compare { "slugs": ["a", "b"] } */
export const POST = handler(async (_u, req: Request) => {
  const { slugs } = z.object({ slugs: z.array(z.string()).min(2).max(4) }).parse(await req.json());
  const list = await getPerfumesBySlugs(slugs);
  if (list.length !== slugs.length) return error(404, "Parfum introuvable");
  return json({ perfumes: list, ...comparePerfumes(list) });
});
