create table if not exists settings (
  id serial primary key,
  grace_days int not null default 7,
  max_resets int not null default 1,
  atc_block boolean not null default true,
  watermark_text text not null default 'Unlicensed Theme',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into settings (grace_days, max_resets, atc_block, watermark_text)
select 7, 1, true, 'Unlicensed Theme'
where not exists (select 1 from settings);

create table if not exists licenses (
  id uuid primary key,
  license_key text unique not null,
  status text not null default 'unused',      -- 'unused' | 'active' | 'revoked'
  assigned_domain text,                       -- example: mystore.myshopify.com
  resets_used int not null default 0,
  activated_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists licenses_key_idx on licenses(license_key);
create index if not exists licenses_domain_idx on licenses(assigned_domain);
