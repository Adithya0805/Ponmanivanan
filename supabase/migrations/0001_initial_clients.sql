create table public.clients (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id),
  name text not null,
  loan_type text not null,
  amount numeric(12,2) not null check (amount >= 0),
  mobile text not null,
  alt_contact text,
  place text not null,
  created_at timestamptz not null default now()
);
alter table public.clients enable row level security;
create policy "own clients only" on public.clients
  for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
revoke all on public.clients from anon;
grant select, insert, update, delete on public.clients to authenticated;
alter publication supabase_realtime add table public.clients;
