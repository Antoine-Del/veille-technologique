import { z } from "zod";
import { error, handler, json } from "@/lib/api";
import { comparePerfumes } from "@/lib/domain/comparison";
import { getCatalog } from "@/lib/services/perfume-service";

export const dynamic = "force-dynamic";
/** POST /api/compare { "slugs": ["a", "b"] } */
export const POST = handler(async (_u, req: Request) => {
  const { slugs } = z.object({ slugs: z.array(z.string()).min(2).max(4) }).parse(await req.json());
  const catalog = await getCatalog();
  const list = slugs.map((s) => catalog.find((p) => p.slug === s));
  if (list.some((p) => !p)) return error(404, "Parfum introuvable");
  return json({ perfumes: list, ...comparePerfumes(list as NonNullable<(typeof list)[number]>[]) });
});
