import { error, handler, json } from "@/lib/api";
import { SOURCE_ATTRIBUTION, toNormalized } from "@/lib/fragrance-data-provider";
import { getCommunityRating, getPerfumeBySlug } from "@/lib/services/perfume-service";

export const dynamic = "force-dynamic";
export const GET = handler(async (_u, _req: Request, { params }: { params: { slug: string } }) => {
  const row = await getPerfumeBySlug(params.slug);
  if (!row) return error(404, "Parfum introuvable");
  return json({ perfume: toNormalized(row), community: await getCommunityRating(row.id), attribution: SOURCE_ATTRIBUTION });
});
