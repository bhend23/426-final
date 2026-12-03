-- Matches the game rules in DB_schema.md. Scoring rules are in server/api/scoring.ts.

-- Any prompt with someone else's answer can be voted on.
create or replace function private.check_vote() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.answers
      where id = new.answer_id and user_id = new.voter_id) then
    raise exception 'You cannot vote for your own answer';
  end if;
  return new;
end $$;

-- Shorter join codes. Existing codes keep working.
create or replace function public.create_group(group_name text)
returns public.groups
language plpgsql security definer set search_path = '' as $$
declare
  g public.groups;
  code text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  loop
    -- 6 characters from a 32-letter alphabet without 0/O/1/I
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b, i) % 32 + 1, 1), '')
      into code
      from (select extensions.gen_random_bytes(6) as b) s, generate_series(0, 5) i;
    insert into public.groups (name, join_code, created_by)
      values (trim(group_name), code, auth.uid())
      on conflict (join_code) do nothing returning * into g;
    exit when found;
  end loop;
  insert into public.group_members (group_id, user_id) values (g.id, auth.uid());
  return g;
end $$;
