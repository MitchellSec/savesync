-- New Supabase projects no longer grant table access to the API roles by default.
-- Signed-in players need read/write on their own rows (RLS keeps them to their own data);
-- signed-out visitors get nothing.

revoke all on table public.games, public.backups from anon;
revoke all on table public.games, public.backups from authenticated;
grant select, insert, update, delete on table public.games, public.backups to authenticated;
