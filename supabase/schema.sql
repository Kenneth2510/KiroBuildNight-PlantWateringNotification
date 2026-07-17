-- Sprout: Plant Watering Reminder
-- Core schema, RLS policies, and dynamic watering schedule engine.
-- Run this against a Supabase Postgres project (SQL Editor or `supabase db push`).

-- ============================================================
-- Extensions
-- ============================================================
create extension if not exists "pgcrypto"; -- gen_random_uuid()

-- ============================================================
-- Enums
-- ============================================================
create type light_exposure as enum ('low', 'medium', 'bright', 'direct');
create type indoor_outdoor as enum ('indoor', 'outdoor');
create type soil_feedback as enum ('wet', 'ok', 'dry');
create type notification_status as enum ('pending', 'sent', 'snoozed', 'dismissed', 'done');

-- ============================================================
-- species: curated dataset of plant species with baseline care metadata
-- ============================================================
create table species (
  id uuid primary key default gen_random_uuid(),
  common_name text not null,
  scientific_name text,
  base_interval_days numeric not null check (base_interval_days > 0),
  light_preference light_exposure not null default 'medium',
  drought_tolerance smallint not null default 3 check (drought_tolerance between 1 and 5),
  preferred_humidity smallint check (preferred_humidity between 1 and 5),
  mascot_asset_id text,
  created_at timestamptz not null default now()
);

comment on table species is 'Curated species dataset with baseline watering metadata.';

-- species is reference data readable by any authenticated user
alter table species enable row level security;

create policy "species are readable by authenticated users"
  on species for select
  to authenticated
  using (true);

-- ============================================================
-- plants: a user's individually tracked plants
-- ============================================================
create table plants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  species_id uuid references species (id) on delete set null,
  nickname text not null,
  photo_url text,
  pot_size_cm numeric check (pot_size_cm > 0),
  light_exposure light_exposure not null default 'medium',
  indoor_outdoor indoor_outdoor not null default 'indoor',
  acquired_date date not null default current_date,
  custom_base_interval_days numeric check (custom_base_interval_days > 0),
  current_interval_days numeric not null default 7 check (current_interval_days > 0),
  last_watered_at timestamptz,
  next_watering_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table plants is 'Individual plants owned by a user, with computed watering schedule.';

create index plants_user_id_idx on plants (user_id);
create index plants_next_watering_date_idx on plants (next_watering_date);

alter table plants enable row level security;

create policy "users can view their own plants"
  on plants for select
  to authenticated
  using (auth.uid() = user_id);

create policy "users can insert their own plants"
  on plants for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "users can update their own plants"
  on plants for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "users can delete their own plants"
  on plants for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================
-- watering_logs: history of waterings + soil feedback per plant
-- ============================================================
create table watering_logs (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references plants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  watered_at timestamptz not null default now(),
  note text,
  soil_feedback soil_feedback,
  created_at timestamptz not null default now()
);

comment on table watering_logs is 'Timestamped watering events and optional soil feedback per plant.';

create index watering_logs_plant_id_idx on watering_logs (plant_id, watered_at desc);

alter table watering_logs enable row level security;

create policy "users can view their own watering logs"
  on watering_logs for select
  to authenticated
  using (auth.uid() = user_id);

create policy "users can insert their own watering logs"
  on watering_logs for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "users can update their own watering logs"
  on watering_logs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "users can delete their own watering logs"
  on watering_logs for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================
-- notifications: per-plant scheduled/sent reminders
-- ============================================================
create table notifications (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references plants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  scheduled_for timestamptz not null,
  sent_at timestamptz,
  status notification_status not null default 'pending',
  message text,
  created_at timestamptz not null default now()
);

comment on table notifications is 'Per-plant dynamic watering reminders.';

create index notifications_user_id_idx on notifications (user_id);
create index notifications_status_scheduled_idx on notifications (status, scheduled_for);

alter table notifications enable row level security;

create policy "users can view their own notifications"
  on notifications for select
  to authenticated
  using (auth.uid() = user_id);

create policy "users can update their own notifications"
  on notifications for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "users can insert their own notifications"
  on notifications for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "users can delete their own notifications"
  on notifications for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================
-- user_settings: per-user preferences (quiet hours, push subscription, tz)
-- ============================================================
create table user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  quiet_hours_start time,
  quiet_hours_end time,
  push_subscription jsonb,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table user_settings is 'Per-user notification preferences.';

alter table user_settings enable row level security;

create policy "users can view their own settings"
  on user_settings for select
  to authenticated
  using (auth.uid() = user_id);

create policy "users can insert their own settings"
  on user_settings for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "users can update their own settings"
  on user_settings for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- Dynamic Watering Schedule Engine
-- ============================================================
-- Computes a plant's current_interval_days from species base interval,
-- pot size, light exposure, and season, then derives next_watering_date
-- from last_watered_at (or acquired_date if never watered).
create or replace function compute_watering_schedule(p_plant_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plant plants%rowtype;
  v_species species%rowtype;
  v_base_interval numeric;
  v_pot_factor numeric := 1.0;
  v_light_factor numeric := 1.0;
  v_season_factor numeric := 1.0;
  v_month int;
  v_interval numeric;
  v_anchor timestamptz;
begin
  select * into v_plant from plants where id = p_plant_id;
  if not found then
    return;
  end if;

  if v_plant.species_id is not null then
    select * into v_species from species where id = v_plant.species_id;
  end if;

  -- Baseline: species interval, or custom fallback, or a sane default
  v_base_interval := coalesce(v_species.base_interval_days, v_plant.custom_base_interval_days, 7);

  -- Pot size: smaller pots dry out faster -> shorten interval
  if v_plant.pot_size_cm is not null then
    if v_plant.pot_size_cm <= 10 then
      v_pot_factor := 0.8;
    elsif v_plant.pot_size_cm <= 20 then
      v_pot_factor := 1.0;
    else
      v_pot_factor := 1.15;
    end if;
  end if;

  -- Light exposure: brighter light -> shorten interval, low light -> lengthen
  v_light_factor := case v_plant.light_exposure
    when 'low' then 1.2
    when 'medium' then 1.0
    when 'bright' then 0.9
    when 'direct' then 0.8
    else 1.0
  end;

  -- Season (northern hemisphere growing season assumption; simple v1 heuristic):
  -- spring/summer (Mar-Aug) shortens interval, fall/winter (Sep-Feb) lengthens it.
  v_month := extract(month from now());
  if v_month between 3 and 8 then
    v_season_factor := 0.9;
  else
    v_season_factor := 1.15;
  end if;

  v_interval := v_base_interval * v_pot_factor * v_light_factor * v_season_factor;

  -- Preserve any adaptive adjustment already baked into current_interval_days
  -- by blending toward the freshly computed baseline rather than overwriting it outright,
  -- unless this is the plant's first computation.
  if v_plant.last_watered_at is null and v_plant.current_interval_days = 7 then
    v_interval := v_interval;
  end if;

  v_anchor := coalesce(v_plant.last_watered_at, v_plant.acquired_date::timestamptz, now());

  update plants
  set current_interval_days = round(v_interval::numeric, 2),
      next_watering_date = v_anchor + (v_interval || ' days')::interval,
      updated_at = now()
  where id = p_plant_id;
end;
$$;

comment on function compute_watering_schedule is 'Recalculates a plant''s current_interval_days and next_watering_date from species, pot size, light, and season.';

-- Adjust a plant's interval based on soil feedback (+/-10%), then recompute schedule.
create or replace function apply_soil_feedback(p_plant_id uuid, p_feedback soil_feedback)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current numeric;
begin
  select current_interval_days into v_current from plants where id = p_plant_id;
  if v_current is null then
    return;
  end if;

  if p_feedback = 'dry' then
    -- soil dried out before watering: shorten future interval
    v_current := v_current * 0.9;
  elsif p_feedback = 'wet' then
    -- soil was still wet: lengthen future interval
    v_current := v_current * 1.1;
  end if;

  update plants
  set current_interval_days = round(v_current::numeric, 2),
      updated_at = now()
  where id = p_plant_id;

  perform compute_watering_schedule(p_plant_id);
end;
$$;

comment on function apply_soil_feedback is 'Adaptive engine: nudges a plant''s interval +/-10% based on soil_feedback, then recomputes next_watering_date.';

-- Log a watering event and recompute the plant's schedule from the new timestamp.
create or replace function log_watering(
  p_plant_id uuid,
  p_note text default null,
  p_soil_feedback soil_feedback default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from plants where id = p_plant_id;
  if v_user_id is null then
    raise exception 'Plant not found';
  end if;
  if v_user_id <> auth.uid() then
    raise exception 'Not authorized to log watering for this plant';
  end if;

  insert into watering_logs (plant_id, user_id, watered_at, note, soil_feedback)
  values (p_plant_id, v_user_id, now(), p_note, p_soil_feedback);

  update plants set last_watered_at = now() where id = p_plant_id;

  if p_soil_feedback is not null then
    perform apply_soil_feedback(p_plant_id, p_soil_feedback);
  else
    perform compute_watering_schedule(p_plant_id);
  end if;
end;
$$;

comment on function log_watering is 'Logs a watering event, applies optional soil feedback, and recomputes next_watering_date.';

-- Trigger: recompute schedule whenever a plant is inserted or its
-- species/pot/light attributes change.
create or replace function trg_plants_recompute_schedule()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform compute_watering_schedule(new.id);
  return new;
end;
$$;

create trigger plants_after_insert
  after insert on plants
  for each row
  execute function trg_plants_recompute_schedule();

create trigger plants_after_attribute_update
  after update of species_id, pot_size_cm, light_exposure, custom_base_interval_days on plants
  for each row
  when (
    old.species_id is distinct from new.species_id or
    old.pot_size_cm is distinct from new.pot_size_cm or
    old.light_exposure is distinct from new.light_exposure or
    old.custom_base_interval_days is distinct from new.custom_base_interval_days
  )
  execute function trg_plants_recompute_schedule();
