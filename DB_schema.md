# Database Schema and API Documentation

## Overview

Our project is a comedy game for friend groups. It uses Next.js Route Handlers (deployed on Vercel), Supabase PostgreSQL, Supabase Auth, and Supabase Storage for avatars.

## 1. Database Schema

All IDs are UUIDs. `PK` means primary key, `FK` means foreign key, and `UQ` means unique constraint.

| Table | Columns and types | Constraints |
| --- | --- | --- |
| `profiles` | `id UUID`, `username TEXT`, `avatar_url TEXT` (nullable), `created_at TIMESTAMPTZ` | PK: `id`; FK: `id → auth.users.id`; UQ: `username` |
| `groups` | `id UUID`, `name TEXT`, `join_code TEXT` (nullable), `is_public BOOLEAN`, `neon_color TEXT`, `created_by UUID`, `created_at TIMESTAMPTZ` | PK: `id`; FK: `created_by → profiles.id`; UQ: `join_code`; `join_code` is null exactly when `is_public`; `neon_color` is `pink`, `blue`, `yellow`, `green`, or `red` |
| `group_members` | `group_id UUID`, `user_id UUID`, `joined_at TIMESTAMPTZ` | Composite PK: `(group_id, user_id)`; FKs: `group_id → groups.id`, `user_id → profiles.id` |
| `prompts` | `id UUID`, `text TEXT`, `spice SMALLINT`, `created_at TIMESTAMPTZ` | PK: `id`; UQ: `text`; `spice` is 1 (mild) to 3 (filthy) |
| `rounds` | `id UUID`, `group_id UUID`, `round_date DATE`, `phase TEXT`, `started_by UUID` (nullable), `created_at TIMESTAMPTZ` | PK: `id`; FKs: `group_id → groups.id`, `started_by → profiles.id`; `phase` is `answering`, `voting`, or `revealed`; at most one unfinished round per group; `round_date` is the Eastern date it started |
| `round_prompts` | `id UUID`, `round_id UUID`, `prompt_id UUID`, `position INTEGER` | PK: `id`; FKs: `round_id → rounds.id`, `prompt_id → prompts.id`; UQ: `(round_id, prompt_id)` |
| `answers` | `id UUID`, `round_prompt_id UUID`, `user_id UUID`, `text TEXT`, `created_at TIMESTAMPTZ` | PK: `id`; FKs: `round_prompt_id → round_prompts.id`, `user_id → profiles.id`; UQ: `(round_prompt_id, user_id)` |
| `votes` | `id UUID`, `round_prompt_id UUID`, `answer_id UUID`, `voter_id UUID`, `created_at TIMESTAMPTZ` | PK: `id`; FKs: `round_prompt_id → round_prompts.id`, `answer_id → answers.id`, `voter_id → profiles.id`; UQ: `(round_prompt_id, voter_id)` |





### Entity Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : has
    PROFILES ||--o{ GROUPS : creates
    PROFILES ||--o{ GROUP_MEMBERS : joins
    GROUPS ||--o{ GROUP_MEMBERS : contains
    GROUPS ||--o{ ROUNDS : hosts
    ROUNDS ||--|{ ROUND_PROMPTS : contains
    PROMPTS ||--o{ ROUND_PROMPTS : selected_for
    ROUND_PROMPTS ||--o{ ANSWERS : receives
    PROFILES ||--o{ ANSWERS : submits
    ANSWERS ||--o{ VOTES : receives
    PROFILES ||--o{ VOTES : casts
    ROUND_PROMPTS ||--o{ VOTES : receives
```

We decided that points, prompt wins, MVP days, streaks, and biggest fans are calculated from existing records rather than stored in additional tables.



## 2. API Documentation

| Method and endpoint | JSON input / parameters | JSON output |
| --- | --- | --- |
| `GET /api/groups` | None | `{"groups":[{"id":"g1","name":"Roommates","member_count":5}]}` |
| `POST /api/groups` | `{"name":"Roommates","is_public":false,"neon_color":"pink"}` | `{"id":"g1","name":"Roommates","is_public":false,"neon_color":"pink","join_code":"ABC123"}` (`join_code` is null for public groups) |
| `GET /api/groups/search` | Query `query=room` | `{"groups":[{"id":"g1","name":"Roommates","is_public":false,"neon_color":"pink","member_count":5,"is_member":false}]}` |
| `POST /api/groups/:id/join` | Group ID; `{"join_code":"ABC123"}` (private groups only) | `{"success":true}` |
| `POST /api/groups/join` | `{"join_code":"ABC123"}` | `{"group_id":"g1","name":"Roommates","success":true}` |
| `GET /api/groups/:id/round` | Group ID | `{"round_id":"r1","round_date":"2026-11-25","phase":"answering","waiting_on":[{"user_id":"u3","username":"sam"}],"can_skip":false,"prompts":[{"round_prompt_id":"rp1","text":"Worst first date comment?","submitted":false}]}` (null before the first round) |
| `POST /api/groups/:id/rounds` | Group ID | `{"round_id":"r2"}` (the unfinished round if there is one) |
| `POST /api/rounds/:id/skip` | Round ID; `{"from":"answering"}` | `{"success":true}` (starter only, or anyone once the starter has left) |
| `POST /api/answers` | `{"round_prompt_id":"rp1","text":"You look like my ex."}` | `{"answer_id":"a1","success":true}` |
| `GET /api/rounds/:id/answers` | Round ID | `{"prompts":[{"round_prompt_id":"rp1","text":"Worst first date comment?","answers":[{"id":"a2","text":"My mom is joining us."}]}]}` |
| `POST /api/votes` | `{"round_prompt_id":"rp1","answer_id":"a2"}` | `{"vote_id":"v1","success":true}` |
| `GET /api/rounds/:id/results` | Round ID | `{"round_id":"r1","prompts":[{"round_prompt_id":"rp1","text":"Worst first date comment?","answers":[{"id":"a2","text":"My mom is joining us.","username":"alex","votes":3,"is_winner":true}]}],"daily_mvp":{"user_id":"u2","username":"alex","points":12}}` |
| `GET /api/groups/:id/leaderboard` | Group ID; query `period=latest`, `weekly`, or `all_time` | `{"period":"weekly","leaderboard":[{"rank":1,"user_id":"u2","username":"alex","points":42,"prompt_wins":8,"mvp_days":3,"streak":5}]}` |
| `GET /api/profiles/:id` | User ID | `{"id":"u2","username":"alex","avatar_url":null,"total_points":150,"prompt_wins":25,"mvp_days":8,"current_streak":5,"biggest_fan":"sam"}` |
| `PATCH /api/profiles/me` | `{"username":"alex123","avatar_url":"https://example.com/avatar.png"}` | `{"id":"u2","username":"alex123","avatar_url":"https://example.com/avatar.png"}` |
| `GET /api/profiles/me/history` | None | `{"history":[{"round_date":"2026-11-25","group_name":"Roommates","prompt":"Worst first date comment?","answer":"My mom is joining us.","votes":3,"points":5,"is_winner":true}],"best_answer":{"text":"My mom is joining us.","votes":3}}` |

## 3. Game Logic

There is no clock. A member starts a round of 7 prompts, ordered from mild to filthy, and becomes its starter. Each phase ends once every current member is done, checked by a database trigger after each answer and vote, so no scheduled job is required. The starter can move the round on without the people it is waiting on; if the starter has left the group, any member can. Once a round is revealed, any member can start the next one.

| Phase | Ends when | Actions |
| --- | --- | --- |
| Answering | Every member has answered all 7 prompts | Submit one answer per prompt; answers cannot be edited. |
| Voting | Every member has voted on every prompt with someone else's answer | View anonymous answers and vote once per prompt, excluding one's own answer. |
| Revealed | Never; the next round can start | View authors, votes, winners, and scores. |

Each received vote earns 1 point. The highest-voted answer per prompt earns 2 bonus points. The player with the most points in a round is its MVP, and the player who answered with the fewest points is buying. Leaderboards sum points from completed rounds. Streaks count consecutive days with at least one submitted answer, and biggest fan counts which friend voted for a player's answers most often. Best answer is the player's highest-voted answer.

## 4. Authentication and Security

Supabase Auth supports email/password and optional Google sign-in. Row Level Security (RLS) and backend authorization enforce group membership, the round's phase, one answer and one vote per prompt, and the prohibition on self-voting. The backend verifies that voted answers belong to the correct prompt.

Other players' answers cannot be read directly before results are revealed. During voting, a protected backend endpoint returns only anonymous answer IDs and text. Anyone signed in can search groups by name and see whether they are public and how many members they have; join codes and member lists stay hidden from non-members. Public groups can be joined freely, and private groups need their code. Users can update only their own profiles and view profiles of players in shared groups. Voter identities and unrevealed scores are not exposed during voting.

## 5. Design Assumptions

For simplicity, all groups use Eastern time, weeks begin on Monday, and statistics are computed dynamically. Ties are resolved by earliest answer submission for prompt winners and earliest group join time for MVPs. Prompts with zero votes have no winner. These rules are proposed and can be adjusted during implementation.
