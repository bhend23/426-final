begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-00000000000' || i)::uuid, 't' || i || '@example.com',
  jsonb_build_object('username', case i when 5 then 'TESTER1' else 'tester' || i end)
from generate_series(1, 5) i;
select matches((select username from profiles where id::text like '%5' and username like 'player%'),
  '^player_', 'taken username falls back instead of failing sign-up');

create temp table s (k text primary key, v text);
grant all on s to authenticated, service_role;
create function pg_temp.as_user(i int) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-00000000000' || i, 'role', 'authenticated')::text, true);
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
select throws_ok($$ select get_or_create_round((select v::uuid from s where k='gid')) $$,
  'Not a member of this group');
select throws_ok($$ select join_group('NOPE') $$, 'Invalid join code');
select lives_ok($$ select join_group(lower((select v from s where k='code'))) $$, 'join by code');
select pg_temp.as_user(3);
select lives_ok($$ select join_posse((select v::uuid from s where k='gid'), lower((select v from s where k='code'))) $$, 'private group with its code');
select is((select count(*) from groups), 1::bigint);
select lives_ok($$ select join_posse((select v::uuid from s where k='open')) $$, 'one person, many groups');
select is((select count(*) from groups), 2::bigint, 'in both groups');
delete from group_members where group_id = (select v::uuid from s where k='open') and user_id = auth.uid();

-- now() is the real clock, so a zone where it is morning keeps this deterministic (rolled back below)
reset role;
create or replace function private.game_timezone() returns text
language sql stable set search_path = '' as $$
  select name from pg_catalog.pg_timezone_names
  where (now() at time zone name)::time between '01:00' and '16:00' and name like 'Etc/GMT%' limit 1
$$;
set local role authenticated;
insert into s select 'rid', get_or_create_round((select v::uuid from s where k='gid'));
select is(get_or_create_round((select v::uuid from s where k='gid'))::text,
  (select v from s where k='rid'), 'round is created once');
select is((select count(*) from round_prompts), 7::bigint, '7 prompts');
select is((select array_agg(p.spice::int order by rp.position) from round_prompts rp join prompts p on p.id = rp.prompt_id), array[1,1,2,2,2,3,3], 'mild to filthy');
insert into s select 'p1', id from round_prompts where position = 1;
insert into s select 'p2', id from round_prompts where position = 2;

select lives_ok($$ insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p1'), auth.uid(), 'three') $$);
insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p2'), auth.uid(), 'lonely');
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
select pg_temp.as_user(4);
select throws_ok($$ insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p1'), auth.uid(), 'x') $$, '42501', null, 'non-member cannot answer');

set local role service_role;
select dev_set_phase((select v::uuid from s where k='gid'), 'voting');
set local role authenticated;
select is((select count(*) from get_ballot((select v::uuid from s where k='rid'))), 0::bigint, 'non-member gets no ballot');
select pg_temp.as_user(1);
select is((select count(*) from get_ballot((select v::uuid from s where k='rid'))), 4::bigint, 'ballot has every answer');
select is((select count(*) from answers), 1::bigint, 'authors still hidden while voting');
select throws_ok($$ insert into answers (round_prompt_id, user_id, text) values ((select v::uuid from s where k='p2'), auth.uid(), 'late') $$, '42501', null, 'no late answers');
insert into s select answer_text, answer_id from get_ballot((select v::uuid from s where k='rid'));
select throws_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='one')) $$, 'You cannot vote for your own answer');
select lives_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p2'), (select v::uuid from s where k='lonely')) $$, 'a lone answer can be voted on');
select ok((select join_code is null and is_public and neon_color = 'green' from create_group('Open', true, 'green')), 'public groups have no code');
select throws_ok($$ select create_group('Odd', true, 'beige') $$, '23514', null, 'unknown neon color');
select throws_ok($$ select join_group('') $$, 'Invalid join code');
select matches((select v from s where k='code'), '^[A-Z2-9]{6}$', 'join codes have 6 characters');
select throws_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='lonely')) $$, '23503', null, 'answer must match prompt');
select lives_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='two')) $$, 'valid vote');
select throws_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='three')) $$, '23505', null, 'one vote per prompt');
select pg_temp.as_user(2);
select is((select count(*) from votes), 0::bigint, 'votes hidden before reveal');

set local role service_role;
select dev_set_phase((select v::uuid from s where k='gid'), 'revealed');
set local role authenticated;
select is((select count(*) from answers), 4::bigint, 'answers revealed');
select is((select count(*) from votes), 2::bigint, 'votes revealed');
select throws_ok($$ insert into votes (voter_id, round_prompt_id, answer_id) values (auth.uid(), (select v::uuid from s where k='p1'), (select v::uuid from s where k='one')) $$, '42501', null, 'no late votes');
select pg_temp.as_user(4);
select is((select count(*) from answers), 0::bigint, 'non-member sees nothing after reveal');
set local role anon;
select throws_ok('select * from answers', '42501', null, 'signed-out users have no access');
select throws_ok($$ select join_group('x') $$, '42501', null, 'signed-out users cannot call RPCs');
select throws_ok($$ select * from search_groups('') $$, '42501', null, 'signed-out users cannot search');
reset role;
select * from finish();
rollback;
