create table if not exists saju_results (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  birth_date date not null,
  birth_time time not null,
  calendar_type text not null,
  gender text not null,
  analysis text not null,
  reason text,
  numbers int[] not null,
  bonus int not null
);

alter table saju_results enable row level security;
