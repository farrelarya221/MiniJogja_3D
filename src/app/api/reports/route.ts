import { createHash, randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { STOP_BY_ID } from "@/lib/transit/network";
import { getServerSupabase } from "@/lib/supabase/server";
import type { LiveReport, ReportType } from "@/types/transit";

export const runtime = "nodejs";

const TYPES: ReportType[] = ["CROWDED", "DELAY", "PASSED", "DISRUPTION", "NORMAL"];
const RATE_MS = 60_000;
const lastByClient = new Map<string, number>();

function clientKey(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const ua = req.headers.get("user-agent") ?? "";
  return createHash("sha256").update(ip + ua).digest("hex");
}

export async function POST(req: Request) {
  const key = clientKey(req);
  const now = Date.now();
  const prev = lastByClient.get(key) ?? 0;
  if (now - prev < RATE_MS) {
    return NextResponse.json(
      { error: "Maksimal 1 laporan per 60 detik." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((RATE_MS - (now - prev)) / 1000)) } },
    );
  }

  const body = (await req.json().catch(() => null)) as Partial<LiveReport> | null;
  if (!body || !body.stop_id || !STOP_BY_ID.has(body.stop_id) || !TYPES.includes(body.report_type as ReportType)) {
    return NextResponse.json({ error: "Data laporan tidak valid." }, { status: 400 });
  }
  const crowd = Math.min(3, Math.max(1, Number(body.crowd_level) || 1));
  const delay = body.report_type === "DELAY" ? Math.min(60, Math.max(0, Number(body.delay_minutes) || 0)) : 0;

  const created = new Date(now);
  const report: LiveReport = {
    id: randomUUID(),
    stop_id: body.stop_id,
    route_id: body.route_id ?? null,
    report_type: body.report_type as ReportType,
    crowd_level: crowd,
    delay_minutes: delay,
    note: typeof body.note === "string" ? body.note.slice(0, 140) : null,
    upvotes: 0,
    created_at: created.toISOString(),
    expires_at: new Date(now + 25 * 60_000).toISOString(),
  };

  const sb = getServerSupabase();
  if (sb) {
    const { data, error } = await sb.from("live_reports").insert(report).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    lastByClient.set(key, now);
    return NextResponse.json(data);
  }
  lastByClient.set(key, now);
  return NextResponse.json(report);
}

export async function PATCH(req: Request) {
  const body = (await req.json().catch(() => null)) as { id?: string; action?: string } | null;
  if (!body?.id || (body.action !== "upvote" && body.action !== "resolve")) {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ ok: true, source: "local" });

  if (body.action === "resolve") {
    const { error } = await sb
      .from("live_reports")
      .update({ expires_at: new Date(Date.now() - 1000).toISOString() })
      .eq("id", body.id);
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });
  }
  const { data: cur } = await sb.from("live_reports").select("upvotes").eq("id", body.id).single();
  const { error } = await sb
    .from("live_reports")
    .update({ upvotes: ((cur?.upvotes as number | undefined) ?? 0) + 1 })
    .eq("id", body.id);
  return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });
}
