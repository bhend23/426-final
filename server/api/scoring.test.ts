import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays,
  biggestFanId,
  currentStreak,
  scoreRound,
  todayIn,
  winningAnswerIds,
} from "./scoring.ts";

const answer = (userId: string, votes: number) => ({
  id: `answer-${userId}`,
  userId,
  votes: Array.from({ length: votes }, (_, i) => ({ voterId: `v${i}` })),
});

test("votes are 1 point and a win adds 2", () => {
  const { scores, mvpIds } = scoreRound([
    { answers: [answer("a", 2), answer("b", 1)] },
    { answers: [answer("a", 0), answer("b", 1)] },
  ]);
  assert.deepEqual(scores.get("a"), { points: 4, promptWins: 1 });
  assert.deepEqual(scores.get("b"), { points: 4, promptWins: 1 });
  assert.deepEqual([...mvpIds].sort(), ["a", "b"]);
});

test("ties share the win; zero votes wins nothing", () => {
  assert.equal(winningAnswerIds([answer("a", 1), answer("b", 1)]).size, 2);
  assert.equal(winningAnswerIds([answer("a", 0), answer("b", 0)]).size, 0);
  assert.equal(scoreRound([{ answers: [answer("a", 0)] }]).mvpIds.size, 0);
  assert.equal(scoreRound([]).mvpIds.size, 0);
});

test("streaks", () => {
  const days = ["2026-02-27", "2026-02-28", "2026-03-01"];
  assert.equal(currentStreak(days, "2026-03-01"), 3);
  assert.equal(currentStreak(days, "2026-03-02"), 3);
  assert.equal(currentStreak(days, "2026-03-03"), 0);
  assert.equal(currentStreak([], "2026-03-03"), 0);
});

test("dates respect timezones", () => {
  const now = new Date("2026-01-01T03:00:00Z");
  assert.equal(todayIn("America/New_York", now), "2025-12-31");
  assert.equal(todayIn("Asia/Tokyo", now), "2026-01-01");
  assert.equal(addDays("2026-01-01", -1), "2025-12-31");
});

test("biggest fan", () => {
  assert.equal(biggestFanId(["b", "a", "b"]), "b");
  assert.equal(biggestFanId(["b", "a"]), "a");
  assert.equal(biggestFanId([]), null);
});
