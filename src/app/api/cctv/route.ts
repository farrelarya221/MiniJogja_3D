import { NextResponse } from "next/server";
import { CCTV_POINTS } from "@/data/seed/cctv";

export const runtime = "nodejs";

const CHANNELS = {
  JITV: "https://www.youtube.com/@JITVPemdaDIY/streams",
  PEMKOT: "https://www.youtube.com/@CCTVPemkotYogyakarta/streams",
} as const;

interface LiveEntry {
  id: string;
  title: string;
}

async function fetchEmbeddableStreams(url: string): Promise<LiveEntry[]> {
  try {
    const res = await fetch(url, {
      headers: { "Accept-Language": "id-ID,id;q=0.9" },
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const ids = [...new Set([...html.matchAll(/"videoId":"([\w-]{11})"/g)].map((m) => m[1]))].slice(0, 28);
    const entries = await Promise.all(
      ids.map(async (id): Promise<LiveEntry | null> => {
        try {
          const oe = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`, {
            next: { revalidate: 300 },
          });
          if (!oe.ok) return null;
          const j = (await oe.json()) as { title?: string };
          return j.title ? { id, title: j.title.toLowerCase() } : null;
        } catch {
          return null;
        }
      }),
    );
    return entries.filter((x): x is LiveEntry => x !== null);
  } catch {
    return [];
  }
}

/**
 * Mengembalikan peta `{ [cctvId]: youtubeVideoId }` terbaru dari kanal resmi
 * `@JITVPemdaDIY` & `@CCTVPemkotYogyakarta` (cache 5 menit) agar siaran 24 jam
 * yang berganti ID otomatis tetap hidup.
 */
export async function GET() {
  const [jitv, pemkot] = await Promise.all([
    fetchEmbeddableStreams(CHANNELS.JITV),
    fetchEmbeddableStreams(CHANNELS.PEMKOT),
  ]);
  const byChan = { JITV: jitv, PEMKOT: pemkot };
  const resolved: Record<string, string> = {};

  for (const pt of CCTV_POINTS) {
    let vid = pt.youtubeVideoId;
    if (pt.matchChannel && pt.matchKeywords?.length) {
      const hit = byChan[pt.matchChannel].find((e) => pt.matchKeywords!.some((kw) => e.title.includes(kw)));
      if (hit) vid = hit.id;
    }
    resolved[pt.id] = vid;
  }

  return NextResponse.json(
    { ok: true, updatedAt: new Date().toISOString(), videos: resolved },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
  );
}
