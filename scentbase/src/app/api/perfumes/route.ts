import type { NextRequest } from "next/server";
import { handler, json } from "@/lib/api";
import { SOURCE_ATTRIBUTION } from "@/lib/fragrance-data-provider";
import { searchPerfumes } from "@/lib/services/search-service";
import { searchParamsSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
/** GET /api/perfumes?q=&gender=&season=&occasion=&family=&note=&accord=&brand=&maxPrice=&minProjection=&minLongevity=&minIntensity=&sort=&page= */
export const GET = handler(async (_u, req: NextRequest) => {
  const params = searchParamsSchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return json({ ...(await searchPerfumes(params)), attribution: SOURCE_ATTRIBUTION });
});
