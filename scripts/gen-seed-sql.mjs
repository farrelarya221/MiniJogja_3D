// Membuat supabase/seed.sql dari src/data/seed/*.json. Jalankan: node scripts/gen-seed-sql.mjs
import fs from "fs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/seed/${f}`, import.meta.url), "utf8"));
const stops = read("stops.json");
const routes = read("routes.json");
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const rad = (d) => (d * Math.PI) / 180;
const haversine = (a, b) => {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

const out = ["-- Dihasilkan oleh scripts/gen-seed-sql.mjs (koordinat perkiraan, bukan survei lapangan)", "begin;"];
for (const s of stops) {
  out.push(
    `insert into stops (id, name, type, location, is_transfer_hub) values (${q(s.id)}, ${q(s.name)}, ${q(s.type)}, ST_SetSRID(ST_MakePoint(${s.lng}, ${s.lat}), 4326)::geography, ${s.isTransferHub}) on conflict (id) do nothing;`,
  );
}
for (const r of routes) {
  const wkt = `LINESTRING(${r.shape.map((p) => p.join(" ")).join(", ")})`;
  out.push(
    `insert into routes (id, code, name, mode, color, fare_idr, path) values (${q(r.id)}, ${q(r.code)}, ${q(r.name)}, ${q(r.mode)}, ${q(r.color)}, ${r.fareIdr}, ST_GeogFromText('SRID=4326;${wkt}')) on conflict (id) do nothing;`,
  );
  const byId = new Map(stops.map((s) => [s.id, s]));
  let minutes = 0;
  r.stopIds.forEach((sid, i) => {
    if (i > 0) {
      const km = haversine(byId.get(r.stopIds[i - 1]), byId.get(sid));
      minutes += (km / r.speedKmh) * 60 + r.dwellSec / 60;
    }
    out.push(
      `insert into route_stops (route_id, stop_id, stop_sequence, avg_minutes_from_start) values (${q(r.id)}, ${q(sid)}, ${i + 1}, ${minutes.toFixed(1)}) on conflict do nothing;`,
    );
  });
}
out.push("commit;");
fs.mkdirSync(new URL("../supabase/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../supabase/seed.sql", import.meta.url), out.join("\n") + "\n");
console.log("supabase/seed.sql ditulis:", stops.length, "stops,", routes.length, "routes");
