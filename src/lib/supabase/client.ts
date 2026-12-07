import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ActivePing, LiveReport } from "@/types/transit";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(URL && KEY);

let client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) client = createClient(URL!, KEY!, { realtime: { params: { eventsPerSecond: 10 } } });
  return client;
}

type Msg = { kind: "report"; report: LiveReport } | { kind: "ping"; ping: ActivePing };

const LS_KEY = "minijogja:reports";
const isLive = (r: LiveReport) => Date.parse(r.expires_at) > Date.now();

function readLocal(): LiveReport[] {
  try {
    return (JSON.parse(localStorage.getItem(LS_KEY) ?? "[]") as LiveReport[]).filter(isLive);
  } catch {
    return [];
  }
}

function writeLocal(report: LiveReport) {
  const all = readLocal().filter((r) => r.id !== report.id);
  all.push(report);
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(all));
  } catch {
    /* quota penuh: abaikan */
  }
}

let bc: BroadcastChannel | null = null;
function channel() {
  if (!bc && typeof BroadcastChannel !== "undefined") bc = new BroadcastChannel("minijogja-rt");
  return bc;
}

/**
 * Lapisan realtime. Dengan Supabase: postgres_changes. Tanpa Supabase: BroadcastChannel + localStorage
 * sehingga antar-tab di browser yang sama tetap sinkron < 2 detik (untuk demo/dev).
 */
export const realtime = {
  async fetchActiveReports(): Promise<LiveReport[]> {
    const sb = getSupabase();
    if (!sb) return readLocal();
    const { data } = await sb.from("live_reports").select("*").gt("expires_at", new Date().toISOString());
    return (data as LiveReport[] | null) ?? [];
  },

  /** Terapkan/siarkan laporan baru atau yang diperbarui. Dengan Supabase, server sudah menyimpannya. */
  publishReport(report: LiveReport) {
    if (isSupabaseConfigured) return;
    writeLocal(report);
    channel()?.postMessage({ kind: "report", report } satisfies Msg);
  },

  async publishPing(ping: ActivePing) {
    const sb = getSupabase();
    if (!sb) {
      channel()?.postMessage({ kind: "ping", ping } satisfies Msg);
      return;
    }
    await sb.from("active_pings").upsert({
      id: ping.id,
      route_id: ping.route_id,
      trip_code: ping.trip_code,
      session_hash: ping.session_hash,
      lng: ping.lng,
      lat: ping.lat,
      heading: ping.heading,
      updated_at: ping.updated_at,
    });
  },

  async removePing(id: string) {
    const sb = getSupabase();
    if (sb) await sb.from("active_pings").delete().eq("id", id);
  },

  subscribe(onReport: (r: LiveReport) => void, onPing: (p: ActivePing) => void): () => void {
    const sb = getSupabase();
    if (!sb) {
      const ch = channel();
      const handler = (ev: MessageEvent<Msg>) => {
        if (ev.data.kind === "report") onReport(ev.data.report);
        else onPing(ev.data.ping);
      };
      ch?.addEventListener("message", handler);
      return () => ch?.removeEventListener("message", handler);
    }
    const toPing = (row: Record<string, unknown>): ActivePing => ({
      id: String(row.id),
      route_id: String(row.route_id),
      trip_code: (row.trip_code as string | null) ?? null,
      session_hash: String(row.session_hash),
      lng: Number(row.lng),
      lat: Number(row.lat),
      heading: row.heading == null ? null : Number(row.heading),
      updated_at: String(row.updated_at),
    });
    const sub = sb
      .channel("minijogja-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "live_reports" }, (p) => {
        if (p.new && "id" in p.new) onReport(p.new as LiveReport);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "active_pings" }, (p) => {
        if (p.new && "id" in p.new) onPing(toPing(p.new as Record<string, unknown>));
      })
      .subscribe();
    return () => {
      void sb.removeChannel(sub);
    };
  },
};
