import { prisma } from "@/lib/prisma";
import { json } from "@/lib/api";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return json({ status: "ok", db: "ok", provider: process.env.FRAGRANCE_PROVIDER ?? "local" });
  } catch {
    return json({ status: "degraded", db: "down" }, { status: 503 });
  }
}
