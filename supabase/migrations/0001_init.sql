-- MiniJogja 3D — skema inti (Supabase PostgreSQL + PostGIS)
create extension if not exists postgis;

create table if not exists routes (
  id text primary key,
  code text unique not null,
  name text not null,
  mode text not null check (mode in ('KRL','KA_BANDARA','TRANSJOGJA')),
  color text not null,
  fare_idr integer not null,
  path geography(LineString, 4326) not null
);

create table if not exists stops (
  id text primary key,
  name text not null,
  type text not null check (type in ('STATION','SHELTER')),
  location geography(Point, 4326) not null,
  is_transfer_hub boolean not null default false
);
create index if not exists stops_location_gix on stops using gist (location);

create table if not exists route_stops (
  route_id text not null references routes(id) on delete cascade,
  stop_id text not null references stops(id) on delete cascade,
  stop_sequence integer not null,
  avg_minutes_from_start numeric not null default 0,
  primary key (route_id, stop_id, stop_sequence)
);

create table if not exists schedules (
  id uuid primary key default gen_random_uuid(),
  route_id text not null references routes(id) on delete cascade,
  trip_code text not null,
  departure_time time not null,
  direction text not null check (direction in ('OUTBOUND','INBOUND'))
);

create table if not exists live_reports (
  id uuid primary key default gen_random_uuid(),
  stop_id text not null references stops(id) on delete cascade,
  route_id text references routes(id) on delete set null,
  report_type text not null check (report_type in ('CROWDED','DELAY','PASSED','DISRUPTION','NORMAL')),
  crowd_level smallint not null default 1 check (crowd_level between 1 and 3),
  delay_minutes integer not null default 0,
  note text,
  upvotes integer not null default 0,
  expires_at timestamptz not null default (now() + interval '25 minutes'),
  created_at timestamptz not null default now()
);
create index if not exists live_reports_stop_idx on live_reports (stop_id, expires_at);

-- lng/lat disimpan eksplisit agar payload Realtime mudah dibaca klien; `location` diturunkan otomatis.
create table if not exists active_pings (
  id uuid primary key default gen_random_uuid(),
  route_id text not null references routes(id) on delete cascade,
  trip_code text,
  session_hash text not null,
  lng double precision not null,
  lat double precision not null,
  location geography(Point, 4326) generated always as (st_setsrid(st_makepoint(lng, lat), 4326)::geography) stored,
  heading double precision,
  updated_at timestamptz not null default now()
);
create index if not exists active_pings_route_idx on active_pings (route_id, updated_at);

-- Row Level Security: baca publik, tulis anonim hanya untuk laporan & ping (tanpa login).
alter table routes enable row level security;
alter table stops enable row level security;
alter table route_stops enable row level security;
alter table schedules enable row level security;
alter table live_reports enable row level security;
alter table active_pings enable row level security;

create policy "public read routes" on routes for select using (true);
create policy "public read stops" on stops for select using (true);
create policy "public read route_stops" on route_stops for select using (true);
create policy "public read schedules" on schedules for select using (true);
create policy "public read live_reports" on live_reports for select using (true);
create policy "public insert live_reports" on live_reports for insert with check (true);
create policy "public update live_reports" on live_reports for update using (true) with check (true);
create policy "public read active_pings" on active_pings for select using (true);
create policy "public insert active_pings" on active_pings for insert with check (true);
create policy "public update active_pings" on active_pings for update using (true) with check (true);
create policy "public delete active_pings" on active_pings for delete using (true);

-- Realtime hanya untuk live_reports dan active_pings
alter publication supabase_realtime add table live_reports, active_pings;

create or replace function get_nearby_stops(
  user_lat double precision,
  user_lng double precision,
  radius_m integer default 1000
)
returns table (id text, name text, type text, distance_m double precision, lng double precision, lat double precision)
language sql stable as $$
  select
    s.id, s.name, s.type,
    ST_Distance(s.location, ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography) as distance_m,
    ST_X(s.location::geometry) as lng,
    ST_Y(s.location::geometry) as lat
  from stops s
  where ST_DWithin(s.location, ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography, radius_m)
  order by distance_m asc
  limit 10;
$$;
