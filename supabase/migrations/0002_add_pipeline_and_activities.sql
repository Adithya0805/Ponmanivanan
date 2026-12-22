-- Phase 1 migration: add pipeline status, follow-up date, notes, and activities table
alter table public.clients
  add column if not exists status text not null default 'Lead'
    check (status in ('Lead', 'Documents', 'Applied', 'Approved', 'Disbursed', 'Rejected')),
  add column if not exists status_changed_at timestamptz not null default now(),
  add column if not exists next_follow_up date,
  add column if not exists notes text;

create or replace function public.update_client_status_changed_at()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_clients_status_changed_at on public.clients;
create trigger trg_clients_status_changed_at
  before update on public.clients
  for each row
  execute function public.update_client_status_changed_at();

create index if not exists idx_clients_owner_created
  on public.clients (owner, created_at desc);
create index if not exists idx_clients_owner_status
  on public.clients (owner, status);
create index if not exists idx_clients_owner_followup
  on public.clients (owner, next_follow_up);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  owner uuid not null default auth.uid() references auth.users(id),
  type text not null check (type in ('call', 'visit', 'note', 'status')),
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_activities_client_created
  on public.activities (client_id, created_at desc);

alter table public.activities enable row level security;

create policy "own activities for own clients only" on public.activities
  for all to authenticated
  using (
    owner = auth.uid()
    and exists (
      select 1 from public.clients c
      where c.id = activities.client_id and c.owner = auth.uid()
    )
  )
  with check (
    owner = auth.uid()
    and exists (
      select 1 from public.clients c
      where c.id = activities.client_id and c.owner = auth.uid()
    )
  );

revoke all on public.activities from anon;
grant select, insert, update, delete on public.activities to authenticated;
alter publication supabase_realtime add table public.activities;
