-- Rounds without a clock. A member starts a round. It moves to voting once every
-- member has answered all 7 prompts, and to results once every member has voted
-- on every prompt with someone else's answer. The starter can move on early.
-- "Every member" means whoever is in the posse right now.

alter table public.rounds
  add column phase text not null default 'answering'
    check (phase in ('answering', 'voting', 'revealed')),
  add column started_by uuid references public.profiles on delete set null,
  add column created_at timestamptz not null default now();

-- Existing rounds keep the phase their deadlines gave them
update public.rounds set
  phase = case when now() < answer_deadline then 'answering'
               when now() < voting_deadline then 'voting'
               else 'revealed' end,
  created_at = round_date::timestamp at time zone private.game_timezone();

alter table public.rounds drop constraint rounds_group_id_round_date_key;
alter table public.rounds drop column answer_deadline, drop column voting_deadline;
-- round_date stays: the day a round started, for weekly boards and streaks.
create unique index rounds_one_unfinished on public.rounds (group_id)
  where phase <> 'revealed';
create index rounds_group_id_created_at on public.rounds (group_id, created_at desc);

-- Phase of a round prompt, or null when the caller is not in its group.
create or replace function private.phase_for_me(rpid uuid) returns text
language sql stable security definer set search_path = '' as $$
  select r.phase
  from public.round_prompts rp join public.rounds r on r.id = rp.round_id
  where rp.id = rpid and private.is_group_member(r.group_id);
$$;

-- Members the round is waiting on: while answering, anyone who hasn't answered
-- every prompt; while voting, anyone with a prompt left to vote on.
create function private.waiting_on(rid uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.user_id
  from public.rounds r
  join public.group_members m on m.group_id = r.group_id
  where r.id = rid and case r.phase
    when 'answering' then
      (select count(*) from public.answers a
        join public.round_prompts rp on rp.id = a.round_prompt_id
        where rp.round_id = rid and a.user_id = m.user_id)
      < (select count(*) from public.round_prompts where round_id = rid)
    when 'voting' then exists (
      select 1 from public.round_prompts rp
      where rp.round_id = rid
        and exists (select 1 from public.answers a
          where a.round_prompt_id = rp.id and a.user_id <> m.user_id)
        and not exists (select 1 from public.votes v
          where v.round_prompt_id = rp.id and v.voter_id = m.user_id))
    else false end;
$$;

-- Who a member's round is waiting on, by name. Never reveals answers.
create function public.round_waiting_on(rid uuid)
returns table (id uuid, username text, avatar_url text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.avatar_url
  from private.waiting_on(rid) w
  join public.profiles p on p.id = w
  where private.is_group_member((select group_id from public.rounds where id = rid))
  order by lower(p.username);
$$;

-- Moves a round on as far as it can go. Locks it so two players finishing at
-- the same moment can't both miss that the round is done.
create function private.advance_round(rid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p text;
begin
  select phase into p from public.rounds where id = rid for update;
  if p = 'answering' and not exists (select 1 from private.waiting_on(rid)) then
    update public.rounds set phase = 'voting' where id = rid;
    p := 'voting';
  end if;
  if p = 'voting' and not exists (select 1 from private.waiting_on(rid)) then
    update public.rounds set phase = 'revealed' where id = rid;
  end if;
end $$;

-- Before each answer or vote: locks the round and rechecks its phase, so
-- nothing slips in just after the round moved on.
create function private.check_phase() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p text;
begin
  select r.phase into p
  from public.round_prompts rp join public.rounds r on r.id = rp.round_id
  where rp.id = new.round_prompt_id
  for update of r;
  if p is distinct from (case tg_table_name when 'answers' then 'answering' else 'voting' end) then
    raise exception 'This round has moved on';
  end if;
  return new;
end $$;
create trigger check_phase before insert on public.answers
  for each row execute function private.check_phase();
create trigger check_phase before insert on public.votes
  for each row execute function private.check_phase();

-- After each answer or vote: maybe that was the last one the round needed.
create function private.after_play() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.advance_round(
    (select round_id from public.round_prompts where id = new.round_prompt_id));
  return null;
end $$;
create trigger after_answer after insert on public.answers
  for each row execute function private.after_play();
create trigger after_vote after insert on public.votes
  for each row execute function private.after_play();

-- Someone leaving may have been the last one the round was waiting on.
create function private.after_leave() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.advance_round(id) from public.rounds
    where group_id = old.group_id and phase <> 'revealed';
  return null;
end $$;
create trigger after_leave after delete on public.group_members
  for each row execute function private.after_leave();

-- The posse's unfinished round, or a new one started by the caller.
drop function public.get_or_create_round(uuid);
create function public.start_round(gid uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  if not private.is_group_member(gid) then raise exception 'Not a member of this group'; end if;
  perform 1 from public.groups where id = gid for update; -- one start at a time
  select id into rid from public.rounds where group_id = gid and phase <> 'revealed';
  if found then return rid; end if;

  insert into public.rounds (group_id, round_date, started_by)
    values (gid, (now() at time zone private.game_timezone())::date, auth.uid())
    returning id into rid;

  -- 7 prompts, from mild to filthy: 2, 3 and 2 of each level, taking never-used
  -- ones first, then least recently used. Other levels fill in if one runs short.
  insert into public.round_prompts (round_id, prompt_id, position)
  select rid, p.id, row_number() over (order by p.spice, random())
  from (
    select ranked.id, ranked.spice
    from (
      select pr.id, pr.spice, row_number() over (
        partition by pr.spice order by u.last_used nulls first, random()) as n
      from public.prompts pr
      left join (
        select rp.prompt_id, max(r.created_at) as last_used
        from public.round_prompts rp join public.rounds r on r.id = rp.round_id
        where r.group_id = gid and r.id <> rid group by rp.prompt_id
      ) u on u.prompt_id = pr.id
    ) ranked
    order by ranked.n <= case ranked.spice when 2 then 3 else 2 end desc, ranked.n
    limit 7
  ) p;
  return rid;
end $$;

-- The starter moves the round on without the people it's waiting on. Anyone
-- may if the starter has left. Does nothing unless the round is still in
-- from_phase, so a double click can't skip twice.
create function public.skip_ahead(rid uuid, from_phase text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.rounds;
begin
  select * into r from public.rounds where id = rid for update;
  if not found or not private.is_group_member(r.group_id) then
    raise exception 'Round not found';
  end if;
  if r.started_by is distinct from auth.uid() and exists (
      select 1 from public.group_members
      where group_id = r.group_id and user_id = r.started_by) then
    raise exception 'Only the person who started this round can move on';
  end if;
  if r.phase <> from_phase then return; end if;
  if r.phase = 'answering' then
    update public.rounds set phase = 'voting' where id = rid;
    perform private.advance_round(rid); -- maybe nobody has anything to vote on
  elsif r.phase = 'voting' then
    update public.rounds set phase = 'revealed' where id = rid;
  end if;
end $$;

-- Testing aid: move a group's latest round to a phase. service_role only.
create or replace function public.dev_set_phase(gid uuid, phase text) returns void
language plpgsql set search_path = '' as $$
begin
  if phase not in ('answering', 'voting', 'revealed') then
    raise exception 'Unknown phase';
  end if;
  update public.rounds set phase = dev_set_phase.phase
  where id = (select id from public.rounds where group_id = gid
    order by created_at desc limit 1);
  if not found then raise exception 'Group has no rounds'; end if;
end $$;

revoke execute on function
  private.waiting_on(uuid), private.advance_round(uuid),
  private.check_phase(), private.after_play(), private.after_leave(),
  public.round_waiting_on(uuid), public.start_round(uuid), public.skip_ahead(uuid, text)
  from public, anon, authenticated;
grant execute on function
  public.round_waiting_on(uuid), public.start_round(uuid), public.skip_ahead(uuid, text)
  to authenticated;
