-- SaveSync cloud: games, backups and their files, one private space per account.

create table public.games (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id uuid not null,
  name text not null check (char_length(name) between 1 and 200),
  catalog_id text check (catalog_id ~ '^[a-z0-9-]{1,100}$'),
  keep integer check (keep between 1 and 250),
  cover_checksum text check (cover_checksum ~ '^[a-f0-9]{64}$'),
  cover_type text check (cover_type in ('image/webp', 'image/png', 'image/jpeg')),
  changed_at bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.backups (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id uuid not null,
  game_id uuid not null,
  game_name text not null check (char_length(game_name) between 1 and 200),
  created_at bigint not null,
  file_count integer not null check (file_count between 1 and 512),
  size bigint not null check (size >= 0),
  stored_size bigint not null check (stored_size between 0 and 52428800),
  file_name text check (char_length(file_name) <= 512),
  checksum text not null check (checksum ~ '^[a-f0-9]{64}$'),
  trashed boolean not null default false,
  changed_at bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, game_id) references public.games (user_id, id) on delete cascade
);
create index backups_user_game on public.backups (user_id, game_id);

alter table public.games enable row level security;
alter table public.backups enable row level security;

create policy "games: own rows" on public.games for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "backups: own rows" on public.backups for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

create trigger games_touch before update on public.games for each row execute function public.touch_updated_at();
create trigger backups_touch before update on public.backups for each row execute function public.touch_updated_at();

-- Private bucket: <user id>/covers/<game id> and <user id>/backups/<backup id>.
insert into storage.buckets (id, name, public, file_size_limit)
values ('savesync', 'savesync', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

create policy "savesync: read own files" on storage.objects for select to authenticated
  using (bucket_id = 'savesync' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "savesync: add own files" on storage.objects for insert to authenticated
  with check (bucket_id = 'savesync' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "savesync: replace own files" on storage.objects for update to authenticated
  using (bucket_id = 'savesync' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'savesync' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "savesync: delete own files" on storage.objects for delete to authenticated
  using (bucket_id = 'savesync' and (storage.foldername(name))[1] = (select auth.uid())::text);
