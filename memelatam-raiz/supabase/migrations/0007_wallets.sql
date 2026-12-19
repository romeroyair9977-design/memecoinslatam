-- Wallets integradas (Privy). Las llaves las tiene el usuario; aquí solo guardamos las direcciones públicas.
create table if not exists public.user_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  privy_user_id text unique not null,
  solana_address text,
  evm_address text,
  created_at timestamptz not null default now()
);
alter table public.user_wallets enable row level security;
-- Cada usuario solo ve su propia fila. Escribir solo se puede desde el servidor (service role).
drop policy if exists "ver mi wallet" on public.user_wallets;
create policy "ver mi wallet" on public.user_wallets for select using (auth.uid() = user_id);
