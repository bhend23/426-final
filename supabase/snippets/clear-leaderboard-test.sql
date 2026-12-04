-- Removes the fake players added by seed-leaderboard-test.sql. Their profiles,
-- memberships, answers and votes go with them.
delete from auth.users where email like 'leaderboard-bot-%@example.test';

-- Optional: also delete the test posse's rounds, so it starts from "Start a
-- round" again. Your own answers go too.
-- delete from public.rounds
-- where group_id = (select id from public.groups where name = 'YOUR TEST POSSE');
