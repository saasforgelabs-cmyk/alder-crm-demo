-- Alder needs the signed-in role to reach its four tables.
-- RLS policies (auth.uid() = user_id) only apply once the role has table privileges.
-- Run once in the Supabase SQL editor.

grant usage on schema public to authenticated;

grant select, insert, update, delete
  on table public.companies, public.contacts, public.deals, public.activities
  to authenticated;

-- If any id column uses a sequence rather than gen_random_uuid():
grant usage, select on all sequences in schema public to authenticated;
