-- Finding and joining posses. Anyone signed in can find any posse by name, but
-- join codes and members stay hidden from people outside it.
create function public.search_groups(query text)
returns table (id uuid, name text, is_public boolean, neon_color text,
  member_count integer, is_member boolean)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, g.is_public, g.neon_color,
    (select count(*)::int from public.group_members m where m.group_id = g.id),
    private.is_group_member(g.id)
  from public.groups g
  where auth.uid() is not null
    and strpos(lower(g.name), lower(trim(query))) > 0
  order by strpos(lower(g.name), lower(trim(query))), lower(g.name), g.id
  limit 30;
$$;

-- Joins one posse. Private ones need their code. Joining twice is harmless.
create function public.join_posse(gid uuid, code text default null)
returns public.groups
language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into g from public.groups where id = gid;
  if not found then raise exception 'That posse no longer exists'; end if;
  if not g.is_public and not private.is_group_member(gid)
      and g.join_code is distinct from upper(trim(code)) then
    raise exception 'That code doesn''t match this posse';
  end if;
  insert into public.group_members (group_id, user_id) values (gid, auth.uid())
    on conflict do nothing;
  return g;
end $$;

revoke execute on function public.search_groups(text), public.join_posse(uuid, text)
  from public, anon;
grant execute on function public.search_groups(text), public.join_posse(uuid, text)
  to authenticated;
