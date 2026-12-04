-- Fills one TEST posse's current round with fake players, answers and votes.
-- Paste into the Supabase SQL editor. Never run it on a posse real people are
-- playing in. Undo with clear-leaderboard-test.sql.
--
-- stop_at picks where the round is left:
--   'answering'  bots have answered all 7; voting opens once you (and any other
--                real members) answer all 7. Bots never vote, so press "Move on
--                without them" to see the results.
--   'voting'     bots have answered and voted; results show once you've voted.
--   'revealed'   the round is over; open "Tonight's tab" right away.
do $$
declare
  posse_name text := 'LeaderboardTest'; -- change this
  bot_count int := 12;                  -- fake players to add (pyramid rows: 1, 2, 3, 4...)
  stop_at text := 'revealed';           -- 'answering', 'voting' or 'revealed'

  gid uuid;
  rid uuid;
  uid uuid;
  rp record;
  voter record;
  names text[] := array[
    'DartsQueen', 'BigTony', 'mo', 'Sk8rGrandma', 'TheBartenderIsMyDad',
    'pool_shark_99', 'lil_spill', 'Arm_Wrestle_Andy', 'quiz_night', 'NeonNed',
    'karaoke_kev', 'ShotClock', 'dive_bar_diva', 'last_call_lou', 'TabOpen'
  ];
begin
  if stop_at not in ('answering', 'voting', 'revealed') then
    raise exception 'stop_at must be answering, voting or revealed';
  end if;
  select id into gid from public.groups where name = posse_name;
  if gid is null then raise exception 'No posse named %', posse_name; end if;

  -- The round being played, or a new one if the last one is over. A round with
  -- no starter lets any member press "Move on without them".
  select id into rid from public.rounds where group_id = gid and phase <> 'revealed';
  if rid is null then
    insert into public.rounds (group_id, round_date)
      values (gid, (now() at time zone 'America/New_York')::date)
      returning id into rid;
    insert into public.round_prompts (round_id, prompt_id, position)
      select rid, id, row_number() over (order by random())
      from public.prompts order by random() limit 7;
  elsif (select phase from public.rounds where id = rid) <> 'answering' then
    raise exception 'This posse''s round is already voting. Finish it, then run this again.';
  end if;

  -- Fake players. A trigger makes each profile from the username.
  for i in 1..bot_count loop
    uid := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
      values (uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
              'leaderboard-bot-' || uid || '@example.test',
              jsonb_build_object('username', names[(i - 1) % array_length(names, 1) + 1]
                || case when i > array_length(names, 1) then '_' || i else '' end),
              now(), now());
    insert into public.group_members (group_id, user_id) values (gid, uid);
  end loop;

  -- Every bot in this posse answers all 7
  insert into public.answers (round_prompt_id, user_id, text)
    select p.id, u.id, 'test answer from ' || pr.username
    from public.round_prompts p
    cross join auth.users u
    join public.profiles pr on pr.id = u.id
    join public.group_members m on m.user_id = u.id and m.group_id = gid
    where p.round_id = rid and u.email like 'leaderboard-bot-%@example.test'
    on conflict do nothing;
  if stop_at = 'answering' then return; end if;

  -- Every bot votes once per prompt for a random answer that isn't its own.
  -- Squaring random() piles the votes onto a few answers, so scores spread out.
  update public.rounds set phase = 'voting' where id = rid;
  for rp in select id from public.round_prompts where round_id = rid loop
    for voter in
      select u.id from auth.users u
      join public.group_members m on m.user_id = u.id and m.group_id = gid
      where u.email like 'leaderboard-bot-%@example.test'
    loop
      insert into public.votes (voter_id, round_prompt_id, answer_id)
        select voter.id, rp.id, a.id
        from public.answers a
        where a.round_prompt_id = rp.id and a.user_id <> voter.id
        order by a.created_at, a.id
        offset floor(power(random(), 2) * greatest(
          (select count(*) from public.answers
            where round_prompt_id = rp.id and user_id <> voter.id), 1))
        limit 1
      on conflict do nothing;
    end loop;
  end loop;
  if stop_at = 'voting' then return; end if;

  update public.rounds set phase = 'revealed' where id = rid;
end $$;
