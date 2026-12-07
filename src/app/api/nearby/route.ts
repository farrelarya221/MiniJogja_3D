import { NextResponse } from "next/server";
import * as turf from "@turf/turf";
import { STOPS } from "@/lib/transit/network";
import { getServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  const radius = Math.min(5000, Number(sp.get("radius") ?? 1000) || 1000);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || sp.get("lat") === null || sp.get("lng") === null) {
    return NextResponse.json({ error: "lat & lng wajib" }, { status: 400 });
  }

  const sb = getServerSupabase();
  if (sb) {
    const { data, error } = await sb.rpc("get_nearby_stops", { user_lat: lat, user_lng: lng, radius_m: radius });
    if (!error && data) return NextResponse.json({ source: "supabase", stops: data });
  }

  const stops = STOPS.map((s) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    lng: s.lng,
    lat: s.lat,
    distance_m: Math.round(turf.distance([lng, lat], [s.lng, s.lat], { units: "meters" })),
  }))
    .filter((s) => s.distance_m <= radius)
    .sort((a, b) => a.distance_m - b.distance_m)
    .slice(0, 10);
  return NextResponse.json({ source: "seed", stops });
}
