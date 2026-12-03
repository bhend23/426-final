-- Matches the tables in DB_schema.md.
alter table public.groups rename column creator_id to created_by;
alter table public.groups rename constraint groups_creator_id_fkey to groups_created_by_fkey;
alter table public.groups drop column timezone; -- every group uses Eastern time
alter table public.prompts drop column active;
alter table public.prompts add column created_at timestamptz not null default now();
alter table public.rounds rename column date to round_date;
alter table public.rounds rename constraint rounds_group_id_date_key to rounds_group_id_round_date_key;
alter table public.round_prompts alter column position type integer;
-- In addition to the composite key, which keeps a vote's answer on its prompt.
alter table public.votes add constraint votes_round_prompt_id_fkey
  foreign key (round_prompt_id) references public.round_prompts on delete cascade;
create index on public.votes (round_prompt_id);

create function private.game_timezone() returns text
language sql stable set search_path = '' as $$ select 'America/New_York' $$;
revoke execute on function private.game_timezone() from public, anon, authenticated;

drop function public.create_group(text, text);
create function public.create_group(group_name text)
returns public.groups
language plpgsql security definer set search_path = '' as $$
declare
  g public.groups;
  code text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  loop
    -- 8 characters from a 32-letter alphabet without 0/O/1/I
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b, i) % 32 + 1, 1), '')
      into code
      from (select extensions.gen_random_bytes(8) as b) s, generate_series(0, 7) i;
    insert into public.groups (name, join_code, created_by)
      values (trim(group_name), code, auth.uid())
      on conflict (join_code) do nothing returning * into g;
    exit when found;
  end loop;
  insert into public.group_members (group_id, user_id) values (g.id, auth.uid());
  return g;
end $$;
revoke execute on function public.create_group(text) from public, anon;
grant execute on function public.create_group(text) to authenticated;

-- Today's round id. Null when nobody opened the group before 6 PM.
create or replace function public.get_or_create_round(gid uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tz text := private.game_timezone();
  today date;
  deadline timestamptz;
  rid uuid;
begin
  if not private.is_group_member(gid) then raise exception 'Not a member of this group'; end if;
  today := (now() at time zone tz)::date;
  select id into rid from public.rounds where group_id = gid and round_date = today;
  if found then return rid; end if;

  deadline := (today + time '18:00') at time zone tz;
  if now() >= deadline then return null; end if;

  insert into public.rounds (group_id, round_date, answer_deadline, voting_deadline)
    values (gid, today, deadline, (today + 1)::timestamp at time zone tz)
    on conflict (group_id, round_date) do nothing returning id into rid;
  if rid is null then -- another member created it at the same moment
    select id into rid from public.rounds where group_id = gid and round_date = today;
    return rid;
  end if;

  -- 5 to 7 prompts: never-used first, then least recently used
  insert into public.round_prompts (round_id, prompt_id, position)
  select rid, p.id, row_number() over (order by random())
  from (
    select pr.id from public.prompts pr
    left join (
      select rp.prompt_id, max(r.round_date) as last_used
      from public.round_prompts rp join public.rounds r on r.id = rp.round_id
      where r.group_id = gid group by rp.prompt_id
    ) u on u.prompt_id = pr.id
    order by u.last_used nulls first, random()
    limit (select 5 + floor(random() * 3)::int)
  ) p;
  return rid;
end $$;

-- Testing aid: move a group's latest round to a phase. service_role only.
create or replace function public.dev_set_phase(gid uuid, phase text) returns void
language plpgsql set search_path = '' as $$
begin
  if phase not in ('answering', 'voting', 'revealed') then
    raise exception 'Unknown phase';
  end if;
  update public.rounds set
    answer_deadline = now() + case phase when 'answering' then interval '6 hours'
      when 'voting' then interval '-1 minute' else interval '-2 minutes' end,
    voting_deadline = now() + case phase when 'revealed' then interval '-1 minute'
      else interval '12 hours' end
  where id = (select id from public.rounds where group_id = gid order by round_date desc limit 1);
  if not found then raise exception 'Group has no rounds'; end if;
end $$;
