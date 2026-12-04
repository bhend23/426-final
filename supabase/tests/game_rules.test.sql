begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, 't' || i || '@example.com',
  jsonb_build_object('username', case i when 5 then 'TESTER1' else 'tester' || i end)
from generate_series(1, 102) i;
select matches((select username from profiles where id::text like '%5' and username like 'player%'),
  '^player_', 'taken username falls back instead of failing sign-up');

create temp table s (k text primary key, v text);
grant all on s to authenticated, service_role;
create function pg_temp.as_user(i int) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-' || lpad(i::text, 12, '0'), 'role', 'authenticated')::text, true);
$$;

select pg_temp.as_user(1);
set local role authenticated;
insert into s select 'gid', id from create_group('Test');
insert into s select 'code', join_code from groups;
select throws_ok($$ insert into group_members values ((select v::uuid from s where k='gid'), auth.uid()) $$,
  '42501', null, 'cannot insert membership directly');

insert into s select 'open', id from create_group('Pub', true);
select pg_temp.as_user(2);
select is((select count(*) from groups), 0::bigint, 'non-member cannot see group');
select is((select count(*) from search_groups(' tES ') where id = (select v::uuid from s where k='gid') and not is_public and not is_member and member_count = 1), 1::bigint, 'search finds private groups by name');
select is((select count(*) from search_groups('%')), 0::bigint, 'search treats wildcards as text');
select throws_ok($$ select join_posse((select v::uuid from s where k='gid')) $$, 'That code doesn''t match this posse');
select throws_ok($$ select join_posse((select v::uuid from s where k='gid'), 'WRONG1') $$, 'That code doesn''t match this posse');
select throws_ok($$ select join_posse(gen_random_uuid()) $$, 'That posse no longer exists');
select is((select count(*) from group_members), 0::bigint, 'failed joins add nothing');
select lives_ok($$ select join_posse((select v::uuid from s where k='open')) $$, 'public groups need no code');
select lives_ok($$ select join_posse((select v::uuid from s where k='open')) $$, 'joining twice is harmless');
select is((select count(*) from groups), 1::bigint, 'joined group is visible');
delete from group_members where user_id = auth.uid();
select throws_ok($$ select start_round((select v::uuid from s where k='gid')) $$,
  'Not a member of this group');
select throws_ok($$ select join_group('NOPE') $$, 'Invalid join code');
select lives_ok($$ select join_group(lower((select v from s where k='code'))) $$, 'join by code');
select pg_temp.as_user(3);
select lives_ok($$ select join_posse((select v::uuid from s where k='gid'), lower((select v from s where k='code'))) $$, 'private group with its code');
select is((select count(*) from groups), 1::bigint);
select lives_ok($$ select join_posse((select v::uuid from s where k='open')) $$, 'one person, many groups');
select is((select count(*) from groups), 2::bigint, 'in both groups');

reset role;
set local role service_role;
insert into public.group_members (group_id, user_id)
select (select v::uuid from s where k='gid'),
  ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid
from generate_series(4, 100) i
on conflict do nothing;
insert into public.group_members (group_id, user_id)
select (select v::uuid from s where k='open'),
  ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid
from generate_series(4, 101) i
on conflict do nothing;
set local role authenticated;
select pg_temp.as_user(3);
select is((select count(*) from group_members where group_id = (select v::uuid from s where k='gid')),
  100::bigint, 'private posse reaches exactly 100 members');
select is((select count(*) from group_members where group_id = (select v::uuid from s where k='open')),
  100::bigint, 'public posse reaches exactly 100 members');
select lives_ok($$ select join_group((select v from s where k='code')) $$,
  'existing private member can rejoin when full');
select lives_ok($$ select join_posse((select v::uuid from s where k='open')) $$,
  'existing public member can rejoin when full');
select pg_temp.as_user(101);
select throws_ok($$ select join_group((select v from s where k='code')) $$,
  'This posse is full (100 members maximum).', 'private posse rejects member 101');
select pg_temp.as_user(102);
select throws_ok($$ select join_posse((select v::uuid from s where k='open')) $$,
  'This posse is full (100 members maximum).', 'public posse rejects member 101');
reset role;
set local role service_role;
delete from public.group_members
where group_id in ((select v::uuid from s where k='gid'), (select v::uuid from s where k='open'))
  and user_id in (
    select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid
    from generate_series(4, 101) i
  );
set local role authenticated;
select pg_temp.as_user(3);
delete from group_members where group_id = (select v::uuid from s where k='open') and user_id = auth.uid();

-- Rounds: started by a member, and moved on by play rather than a clock.
-- Members of 'gid' from here on: users 1, 2 and 3.
reset role;
create function pg_temp.answer_rest(rid uuid, tag text) returns void language sql as $$
  insert into public.answers (round_prompt_id, user_id, text)
  select rp.id, auth.uid(), tag || rp.position from public.round_prompts rp
  where rp.round_id = rid and not exists (select 1 from public.answers a
    where a.round_prompt_id = rp.id and a.user_id = auth.uid());
$$;
create function pg_temp.vote_rest(rid uuid) returns void language sql as $$
  insert into public.votes (voter_id, round_prompt_id, answer_id)
  select distinct on (b.round_prompt_id) auth.uid(), b.round_prompt_id, b.answer_id
  from public.get_ballot(rid) b
  where not b.is_mine and not exists (select 1 from public.votes v
    where v.round_prompt_id = b.round_prompt_id and v.voter_id = auth.uid())
  order by b.round_prompt_id, b.answer_id;
$$;
create function pg_temp.phase(k text) returns text language sql as $$
  select phase from public.rounds where id = (select v::uuid from s where s.k = phase.k);
$$;
set local role authenticated;

select pg_temp.as_user(4);
select throws_ok($$ select start_round((select v::uuid from s where k='gid')) $$,
  'Not a member of this group', 'non-member cannot start a round');
select pg_temp.as_user(1);
insert into s select 'rid', start_round((select v::uuid from s where k='gid'));
select is(start_round((select v::uuid from s where k='gid'))::text,
  (select v from s where k='rid'), 'one unfinished round at a time');
select is((select started_by from rounds where id = (select v::uuid from s where k='rid')),
  auth.uid(), 'the starter is recorded');
select is(pg_temp.phase('rid'), 'answering', 'a round starts with answering');
select is((select count(*) from round_prompts), 7::bigint, '7 prompts');
select is((select array_agg(p.spice::int order by rp.position) from round_prompts rp join prompts p on p.id = rp.prompt_id), array[1,1,2,2,2,3,3], 'mild to filthy');
select is((select count(*) from round_waiting_on((select v::uuid from s where k='rid'))), 3::bigint, 'waiting on every member');
insert into s select 'p1', id from round_prompts where position = 1;
insert into s select 'p2', id from round_prompts where position = 2;

select pg_temp.as_user(3);
select lives_ok($$ insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p1'), auth.uid(), 'three') $$);
select pg_temp.as_user(2);
insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p1'), auth.uid(), 'two');
select pg_temp.as_user(1);
insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p1'), auth.uid(), 'one');
select is((select count(*) from answers), 1::bigint, 'only own answer visible while answering');
select throws_ok($$ update answers set text = 'x' $$, '42501', null, 'answers are locked');
select throws_ok($$ insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p1'), auth.uid(), 'again') $$, '23505', null, 'one answer per prompt');
select throws_ok($$ insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p2'), '00000000-0000-0000-0000-000000000002', 'fake') $$, '42501', null, 'cannot answer as someone else');
select is((select count(*) from get_ballot((select v::uuid from s where k='rid'))), 0::bigint, 'no ballot before voting');
select throws_ok($$ select dev_set_phase((select v::uuid from s where k='gid'), 'voting') $$, '42501', null, 'players cannot change phase');
select throws_ok($$ update rounds set phase = 'revealed' $$, '42501', null, 'players cannot update rounds');
select pg_temp.as_user(4);
select throws_ok($$ insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p1'), auth.uid(), 'x') $$, '42501', null, 'non-member cannot answer');
select is((select count(*) from round_waiting_on((select v::uuid from s where k='rid'))), 0::bigint, 'non-member cannot see who is playing');
select pg_temp.as_user(2);
select throws_ok($$ select skip_ahead((select v::uuid from s where k='rid'), 'answering') $$,
  'Only the person who started this round can move on');

select pg_temp.as_user(1);
select pg_temp.answer_rest((select v::uuid from s where k='rid'), 'u1p');
select pg_temp.as_user(2);
select pg_temp.answer_rest((select v::uuid from s where k='rid'), 'u2p');
select is(pg_temp.phase('rid'), 'answering', 'still answering while someone is left');
select is((select array_agg(username) from round_waiting_on((select v::uuid from s where k='rid'))),
  array['tester3'], 'waiting on the one who is left');
select pg_temp.as_user(3);
select pg_temp.answer_rest((select v::uuid from s where k='rid'), 'u3p');
select is(pg_temp.phase('rid'), 'voting', 'voting opens once everyone has answered all 7');

select pg_temp.as_user(4);
select is((select count(*) from get_ballot((select v::uuid from s where k='rid'))), 0::bigint, 'non-member gets no ballot');
select pg_temp.as_user(1);
select is((select count(*) from get_ballot((select v::uuid from s where k='rid'))), 21::bigint, 'ballot has every answer');
select is((select count(*) from answers), 7::bigint, 'authors still hidden while voting');
select throws_ok($$ insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p1'), '00000000-0000-0000-0000-000000000004', 'late') $$, 'This round has moved on', 'no late answers');
insert into s select answer_text, answer_id from get_ballot((select v::uuid from s where k='rid'));
select throws_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='one')) $$, 'You cannot vote for your own answer');
select throws_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='u2p2')) $$, '23503', null, 'answer must match prompt');
select lives_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='two')) $$, 'valid vote');
select throws_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='three')) $$, '23505', null, 'one vote per prompt');
select pg_temp.as_user(2);
select is((select count(*) from votes), 0::bigint, 'votes hidden before reveal');

select ok((select join_code is null and is_public and neon_color = 'green' from create_group('Open', true, 'green')), 'public groups have no code');
select throws_ok($$ select create_group('Odd', true, 'beige') $$, '23514', null, 'unknown neon color');
select throws_ok($$ select join_group('') $$, 'Invalid join code');
select matches((select v from s where k='code'), '^[A-Z2-9]{6}$', 'join codes have 6 characters');

select pg_temp.as_user(1);
select pg_temp.vote_rest((select v::uuid from s where k='rid'));
select pg_temp.as_user(2);
select pg_temp.vote_rest((select v::uuid from s where k='rid'));
select is(pg_temp.phase('rid'), 'voting', 'still voting while someone is left');
select pg_temp.as_user(3);
select pg_temp.vote_rest((select v::uuid from s where k='rid'));
select is(pg_temp.phase('rid'), 'revealed', 'results once everyone has voted');
select is((select count(*) from answers), 21::bigint, 'answers revealed');
select is((select count(*) from votes), 21::bigint, 'votes revealed');
select throws_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='one')) $$, 'This round has moved on', 'no late votes');
select pg_temp.as_user(4);
select is((select count(*) from answers), 0::bigint, 'non-member sees nothing after reveal');

-- A second round, moved on by its starter
select pg_temp.as_user(2);
insert into s select 'rid2', start_round((select v::uuid from s where k='gid'));
select isnt((select v from s where k='rid2'), (select v from s where k='rid'), 'a new round after the last one ends');
select is((select count(*) from round_prompts a join round_prompts b using (prompt_id)
  where a.round_id = (select v::uuid from s where k='rid') and b.round_id = (select v::uuid from s where k='rid2')),
  0::bigint, 'the next round uses fresh prompts');
select pg_temp.as_user(1);
insert into answers (round_prompt_id, user_id, text)
  select id, auth.uid(), 'early' from round_prompts where round_id = (select v::uuid from s where k='rid2') and position = 1;
select pg_temp.as_user(2);
select lives_ok($$ select skip_ahead((select v::uuid from s where k='rid2'), 'answering') $$, 'the starter can move on');
select is(pg_temp.phase('rid2'), 'voting', 'voting opens without waiting');
select lives_ok($$ select skip_ahead((select v::uuid from s where k='rid2'), 'answering') $$, 'a second click is harmless');
select is(pg_temp.phase('rid2'), 'voting', 'a second click skips nothing');
delete from group_members where group_id = (select v::uuid from s where k='gid') and user_id = auth.uid();
select pg_temp.as_user(1);
select is(pg_temp.phase('rid2'), 'voting', 'still waiting on someone after the starter leaves');
select lives_ok($$ select skip_ahead((select v::uuid from s where k='rid2'), 'voting') $$, 'anyone can move on once the starter leaves');
select is(pg_temp.phase('rid2'), 'revealed', 'results without waiting');

set local role anon;
select throws_ok('select * from answers', '42501', null, 'signed-out users have no access');
select throws_ok($$ select join_group('x') $$, '42501', null, 'signed-out users cannot call RPCs');
select throws_ok($$ select * from search_groups('') $$, '42501', null, 'signed-out users cannot search');
select throws_ok($$ select start_round(gen_random_uuid()) $$, '42501', null, 'signed-out users cannot start rounds');
reset role;
select * from finish();
rollback;
