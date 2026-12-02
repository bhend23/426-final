-- Tables ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  avatar_url text,
  created_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username));

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 50),
  join_code text not null unique,
  timezone text not null default 'America/New_York',
  creator_id uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index on public.group_members (user_id);

create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  text text not null unique,
  active boolean not null default true
);

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  date date not null, -- in the group's timezone
  answer_deadline timestamptz not null,
  voting_deadline timestamptz not null,
  unique (group_id, date),
  check (answer_deadline < voting_deadline)
);

create table public.round_prompts (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds on delete cascade,
  prompt_id uuid not null references public.prompts,
  position smallint not null,
  unique (round_id, prompt_id),
  unique (round_id, position)
);
create index on public.round_prompts (prompt_id);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  round_prompt_id uuid not null references public.round_prompts on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  text text not null check (char_length(trim(text)) between 1 and 200),
  created_at timestamptz not null default now(),
  unique (round_prompt_id, user_id),
  unique (id, round_prompt_id) -- target of the votes foreign key
);
create index on public.answers (user_id);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  voter_id uuid not null references public.profiles on delete cascade,
  round_prompt_id uuid not null,
  answer_id uuid not null,
  created_at timestamptz not null default now(),
  unique (voter_id, round_prompt_id),
  foreign key (answer_id, round_prompt_id)
    references public.answers (id, round_prompt_id) on delete cascade
);
create index on public.votes (answer_id, round_prompt_id);

-- Helpers used by policies. Security definer avoids recursive RLS; the private
-- schema keeps them off the Data API. -----------------------------------------
create schema private;
grant usage on schema private to authenticated;

create function private.is_group_member(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members
    where group_id = gid and user_id = (select auth.uid()));
$$;

create function private.shares_group(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members a
    join public.group_members b using (group_id)
    where a.user_id = (select auth.uid()) and b.user_id = uid);
$$;

-- Phase of a round prompt, or null when the caller is not in its group.
create function private.phase_for_me(rpid uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when now() < r.answer_deadline then 'answering'
              when now() < r.voting_deadline then 'voting'
              else 'revealed' end
  from public.round_prompts rp join public.rounds r on r.id = rp.round_id
  where rp.id = rpid and private.is_group_member(r.group_id);
$$;

-- Privileges: start from nothing, grant only what the app needs. --------------
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant update (username, avatar_url) on public.profiles to authenticated;
grant delete on public.group_members to authenticated;
-- Column grants stop clients from forging ids and timestamps.
grant insert (round_prompt_id, user_id, text) on public.answers to authenticated;
grant insert (voter_id, round_prompt_id, answer_id) on public.votes to authenticated;
grant all on all tables in schema public to service_role;

-- Row Level Security ----------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.prompts enable row level security;
alter table public.rounds enable row level security;
alter table public.round_prompts enable row level security;
alter table public.answers enable row level security;
alter table public.votes enable row level security;

create policy "read self and groupmates" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_group(id));
create policy "update self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "members read" on public.groups for select to authenticated
  using (private.is_group_member(id));
create policy "members read" on public.group_members for select to authenticated
  using (private.is_group_member(group_id));
create policy "leave group" on public.group_members for delete to authenticated
  using (user_id = (select auth.uid()));
create policy "members read" on public.rounds for select to authenticated
  using (private.is_group_member(group_id));
create policy "members read" on public.round_prompts for select to authenticated
  using (private.phase_for_me(id) is not null);
create policy "read used prompts" on public.prompts for select to authenticated
  using (exists (select 1 from public.round_prompts rp where rp.prompt_id = prompts.id));

create policy "read own or revealed" on public.answers for select to authenticated
  using (user_id = (select auth.uid()) or private.phase_for_me(round_prompt_id) = 'revealed');
create policy "answer before deadline" on public.answers for insert to authenticated
  with check (user_id = (select auth.uid())
    and private.phase_for_me(round_prompt_id) = 'answering');

create policy "read own or revealed" on public.votes for select to authenticated
  using (voter_id = (select auth.uid()) or private.phase_for_me(round_prompt_id) = 'revealed');
create policy "vote during voting" on public.votes for insert to authenticated
  with check (voter_id = (select auth.uid())
    and private.phase_for_me(round_prompt_id) = 'voting');
-- No update or delete policies: answers and votes are final.

-- Triggers --------------------------------------------------------------------
create function private.check_vote() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.answers
      where id = new.answer_id and user_id = new.voter_id) then
    raise exception 'You cannot vote for your own answer';
  end if;
  if (select count(*) from public.answers
      where round_prompt_id = new.round_prompt_id) < 3 then
    raise exception 'This prompt needs at least 3 answers to be voted on';
  end if;
  return new;
end $$;
create trigger check_vote before insert on public.votes
  for each row execute function private.check_vote();

-- Create a profile on sign-up. Never fails on a bad or taken username.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := new.raw_user_meta_data ->> 'username';
begin
  if wanted ~ '^[A-Za-z0-9_]{3,24}$' then
    insert into public.profiles (id, username) values (new.id, wanted)
      on conflict do nothing;
    if found then return new; end if;
  end if;
  insert into public.profiles (id, username)
    values (new.id, 'player_' || left(replace(new.id::text, '-', ''), 16));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- RPCs ------------------------------------------------------------------------
create function public.create_group(group_name text, tz text default 'America/New_York')
returns public.groups
language plpgsql security definer set search_path = '' as $$
declare
  g public.groups;
  code text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = tz) then
    raise exception 'Unknown timezone';
  end if;
  loop
    -- 8 characters from a 32-letter alphabet without 0/O/1/I
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b, i) % 32 + 1, 1), '')
      into code
      from (select extensions.gen_random_bytes(8) as b) s, generate_series(0, 7) i;
    insert into public.groups (name, join_code, timezone, creator_id)
      values (trim(group_name), code, tz, auth.uid())
      on conflict (join_code) do nothing returning * into g;
    exit when found;
  end loop;
  insert into public.group_members (group_id, user_id) values (g.id, auth.uid());
  return g;
end $$;

create function public.join_group(code text) returns public.groups
language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into g from public.groups where join_code = upper(trim(code));
  if not found then raise exception 'Invalid join code'; end if;
  insert into public.group_members (group_id, user_id) values (g.id, auth.uid())
    on conflict do nothing;
  return g;
end $$;

-- Today's round id. Null when nobody opened the group before 6 PM.
create function public.get_or_create_round(gid uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tz text;
  today date;
  deadline timestamptz;
  rid uuid;
begin
  if not private.is_group_member(gid) then raise exception 'Not a member of this group'; end if;
  select timezone into tz from public.groups where id = gid;
  today := (now() at time zone tz)::date;
  select id into rid from public.rounds where group_id = gid and date = today;
  if found then return rid; end if;

  deadline := (today + time '18:00') at time zone tz;
  if now() >= deadline then return null; end if;

  insert into public.rounds (group_id, date, answer_deadline, voting_deadline)
    values (gid, today, deadline, (today + 1)::timestamp at time zone tz)
    on conflict (group_id, date) do nothing returning id into rid;
  if rid is null then -- another member created it at the same moment
    select id into rid from public.rounds where group_id = gid and date = today;
    return rid;
  end if;

  -- 5 to 7 prompts: never-used first, then least recently used
  insert into public.round_prompts (round_id, prompt_id, position)
  select rid, p.id, row_number() over (order by random())
  from (
    select pr.id from public.prompts pr
    left join (
      select rp.prompt_id, max(r.date) as last_used
      from public.round_prompts rp join public.rounds r on r.id = rp.round_id
      where r.group_id = gid group by rp.prompt_id
    ) u on u.prompt_id = pr.id
    where pr.active
    order by u.last_used nulls first, random()
    limit (select 5 + floor(random() * 3)::int)
  ) p;
  return rid;
end $$;

-- Anonymous answers, available only while voting is open. The order is stable
-- for each viewer but unrelated to author or submission time.
create function public.get_ballot(rid uuid)
returns table (round_prompt_id uuid, answer_id uuid, answer_text text, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select a.round_prompt_id, a.id, a.text, a.user_id = (select auth.uid())
  from public.round_prompts rp
  join public.answers a on a.round_prompt_id = rp.id
  where rp.round_id = rid and private.phase_for_me(rp.id) = 'voting'
  order by rp.position, md5(a.id::text || auth.uid()::text);
$$;

-- Testing aid: move a group's latest round to a phase. service_role only.
create function public.dev_set_phase(gid uuid, phase text) returns void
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
  where id = (select id from public.rounds where group_id = gid order by date desc limit 1);
  if not found then raise exception 'Group has no rounds'; end if;
end $$;

revoke execute on all functions in schema public, private from public, anon, authenticated;
grant execute on function
  private.is_group_member(uuid), private.shares_group(uuid), private.phase_for_me(uuid),
  public.create_group(text, text), public.join_group(text),
  public.get_or_create_round(uuid), public.get_ballot(uuid)
  to authenticated;
grant execute on function public.dev_set_phase(uuid, text) to service_role;

-- Avatar storage: public images, each user writes only to <user id>/... --------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']);
create policy "manage own avatar" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
