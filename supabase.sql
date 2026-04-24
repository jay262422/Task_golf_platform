-- Supabase schema for Golf Performance & Charity Reward Platform

create table if not exists charities (
  id uuid primary key default uuid_generate_v4(),
  slug text unique,
  name text not null,
  description text not null,
  impact_summary text,
  location text,
  image_url text,
  support_url text,
  upcoming_event text,
  featured boolean default false,
  active boolean default true,
  created_at timestamp with time zone default timezone('utc', now())
);

alter table charities add column if not exists slug text unique;
alter table charities add column if not exists impact_summary text;
alter table charities add column if not exists location text;
alter table charities add column if not exists image_url text;
alter table charities add column if not exists support_url text;
alter table charities add column if not exists upcoming_event text;

create table if not exists scores (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null,
  score int not null,
  score_date date not null,
  created_at timestamp with time zone default timezone('utc', now()),
  constraint unique_score_per_day unique (user_id, score_date)
);

create table if not exists draws (
  id uuid primary key default uuid_generate_v4(),
  winning_numbers int[] not null,
  total_pool numeric(10,2) not null,
  rollover_amount numeric(10,2) not null default 0,
  mode text not null default 'random',
  config_snapshot jsonb,
  status text not null,
  created_at timestamp with time zone default timezone('utc', now())
);

alter table draws add column if not exists mode text not null default 'random';
alter table draws add column if not exists config_snapshot jsonb;

create table if not exists entries (
  id uuid primary key default uuid_generate_v4(),
  draw_id uuid references draws(id) on delete cascade,
  user_id uuid not null,
  user_email text not null,
  numbers int[] not null,
  match_count int not null,
  prize_tier text not null,
  payout numeric(10,2) not null,
  created_at timestamp with time zone default timezone('utc', now())
);

-- Optional: create a small table to record subscription metadata if needed
create table if not exists subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null,
  plan text not null,
  status text not null,
  amount numeric(10,2) not null,
  charity_id uuid,
  started_at timestamp with time zone default timezone('utc', now())
);

create table if not exists winner_claims (
  id uuid primary key default uuid_generate_v4(),
  entry_id uuid not null references entries(id) on delete cascade,
  user_id uuid not null,
  user_email text not null,
  proof_summary text not null,
  proof_link text,
  verification_status text not null default 'pending',
  payout_status text not null default 'pending',
  admin_notes text,
  submitted_at timestamp with time zone default timezone('utc', now()),
  reviewed_at timestamp with time zone,
  paid_at timestamp with time zone
);

create table if not exists draw_settings (
  key text primary key default 'default',
  mode text not null default 'random',
  number_min int not null default 1,
  number_max int not null default 45,
  score_window int not null default 5,
  pool_per_user numeric(10,2) not null default 10,
  simulation_runs int not null default 200,
  three_share numeric(6,4) not null default 0.25,
  four_share numeric(6,4) not null default 0.35,
  five_share numeric(6,4) not null default 0.40,
  updated_at timestamp with time zone default timezone('utc', now())
);

insert into draw_settings (
  key,
  mode,
  number_min,
  number_max,
  score_window,
  pool_per_user,
  simulation_runs,
  three_share,
  four_share,
  five_share
)
values ('default', 'random', 1, 45, 5, 10, 200, 0.25, 0.35, 0.40)
on conflict (key) do nothing;
