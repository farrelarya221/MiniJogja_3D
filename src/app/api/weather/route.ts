import { NextResponse } from "next/server";

export const runtime = "nodejs";

const URL_METEO =
  "https://api.open-meteo.com/v1/forecast?latitude=-7.7956&longitude=110.3695&current=temperature_2m,weather_code,precipitation";

export async function GET() {
  try {
    const res = await fetch(URL_METEO, { next: { revalidate: 900 } });
    if (!res.ok) throw new Error(String(res.status));
    const j = (await res.json()) as { current: { temperature_2m: number; weather_code: number; precipitation: number } };
    return NextResponse.json(
      {
        ok: true,
        temperature: j.current.temperature_2m,
        code: j.current.weather_code,
        precipitation: j.current.precipitation,
      },
      { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json({ ok: false });
  }
}
