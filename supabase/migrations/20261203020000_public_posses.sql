-- Posses are public or private, and have a neon sign color. Only private ones
-- have a join code.
alter table public.groups
  add column is_public boolean not null default false,
  add column neon_color text not null default 'pink'
    check (neon_color in ('pink', 'blue', 'yellow', 'green', 'red')),
  alter column join_code drop not null,
  add constraint groups_join_code_if_private check (is_public = (join_code is null));

drop function public.create_group(text);
create function public.create_group(
  group_name text, public_group boolean default false, color text default 'pink')
returns public.groups
language plpgsql security definer set search_path = '' as $$
declare
  g public.groups;
  code text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  loop
    if not public_group then
      -- 6 characters from a 32-letter alphabet without 0/O/1/I
      select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b, i) % 32 + 1, 1), '')
        into code
        from (select extensions.gen_random_bytes(6) as b) s, generate_series(0, 5) i;
    end if;
    insert into public.groups (name, join_code, is_public, neon_color, created_by)
      values (trim(group_name), code, public_group, color, auth.uid())
      on conflict (join_code) do nothing returning * into g;
    exit when found;
  end loop;
  insert into public.group_members (group_id, user_id) values (g.id, auth.uid());
  return g;
end $$;
revoke execute on function public.create_group(text, boolean, text) from public, anon;
grant execute on function public.create_group(text, boolean, text) to authenticated;
