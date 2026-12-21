-- Modo demo: saldo virtual para practicar. NO es dinero real y no se puede retirar.
create table if not exists public.demo_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  cash_usd numeric not null default 1000 check (cash_usd >= 0),
  resets int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.demo_trades (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  chain text not null,
  mint text not null,
  symbol text,
  side text not null check (side in ('buy','sell')),
  price_usd numeric not null,
  qty numeric not null,
  usd numeric not null,
  fee_usd numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists demo_trades_user_idx on public.demo_trades (user_id, created_at desc);
alter table public.demo_accounts enable row level security;
alter table public.demo_trades enable row level security;
drop policy if exists "ver mi demo" on public.demo_accounts;
create policy "ver mi demo" on public.demo_accounts for select using (auth.uid() = user_id);
drop policy if exists "ver mis operaciones demo" on public.demo_trades;
create policy "ver mis operaciones demo" on public.demo_trades for select using (auth.uid() = user_id);
-- Escribir solo desde el servidor (service role).
