-- Limit each posse to 100 members, including concurrent join attempts.
create or replace function public.join_posse(gid uuid, code text default null)
returns public.groups
language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into g from public.groups where id = gid for update;
  if not found then raise exception 'That posse no longer exists'; end if;
  if not g.is_public and not private.is_group_member(gid)
      and g.join_code is distinct from upper(trim(code)) then
    raise exception 'That code doesn''t match this posse';
  end if;
  if not private.is_group_member(gid)
      and (select count(*) from public.group_members where group_id = gid) >= 100 then
    raise exception 'This posse is full (100 members maximum).';
  end if;
  insert into public.group_members (group_id, user_id) values (gid, auth.uid())
    on conflict do nothing;
  return g;
end $$;

-- Keep the legacy invite-code entry point under the same member limit.
create or replace function public.join_group(code text) returns public.groups
language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into g from public.groups where join_code = upper(trim(code));
  if not found then raise exception 'Invalid join code'; end if;
  return public.join_posse(g.id, code);
end $$;
