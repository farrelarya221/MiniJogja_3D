import { NextResponse } from "next/server";
import { planRoutes } from "@/lib/transit/pathfinder";

export const runtime = "nodejs";

function parse(v: string | null): { lng: number; lat: number } | null {
  if (!v) return null;
  const [lng, lat] = v.split(",").map(Number);
  return Number.isFinite(lng) && Number.isFinite(lat) ? { lng, lat } : null;
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const from = parse(sp.get("from"));
  const to = parse(sp.get("to"));
  if (!from || !to) return NextResponse.json({ error: "Gunakan ?from=lng,lat&to=lng,lat" }, { status: 400 });
  const t0 = performance.now();
  const result = planRoutes(from, to);
  return NextResponse.json({ ...result, computeMs: Math.round(performance.now() - t0) });
}
