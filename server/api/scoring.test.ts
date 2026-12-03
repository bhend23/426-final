import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays,
  biggestFanId,
  currentStreak,
  gameToday,
  mvpId,
  scoreRound,
  weekStart,
  winningAnswerId,
} from "./scoring.ts";

const answer = (userId: string, votes: number, minute = 0) => ({
  id: `answer-${userId}`,
  userId,
  createdAt: new Date(2026, 0, 1, 12, minute),
  votes: Array.from({ length: votes }, (_, i) => ({ voterId: `v${i}` })),
});

test("votes are 1 point and a win adds 2", () => {
  const scores = scoreRound([
    { answers: [answer("a", 2), answer("b", 1)] },
    { answers: [answer("a", 0), answer("b", 1)] },
  ]);
  assert.deepEqual(scores.get("a"), { points: 4, promptWins: 1 });
  assert.deepEqual(scores.get("b"), { points: 4, promptWins: 1 });
});

test("the earliest answer wins a tie; zero votes wins nothing", () => {
  assert.equal(winningAnswerId([answer("a", 1, 5), answer("b", 1, 2)]), "answer-b");
  assert.equal(winningAnswerId([answer("a", 2, 5), answer("b", 1, 2)]), "answer-a");
  assert.equal(winningAnswerId([answer("a", 0), answer("b", 0)]), null);
});

test("the earliest member wins an MVP tie; people who left come last", () => {
  const points = (n: number) => ({ points: n, promptWins: 0 });
  const joined = new Map([
    ["a", new Date("2026-01-02")],
    ["b", new Date("2026-01-01")],
  ]);
  const tied = new Map([["left", points(3)], ["a", points(3)], ["b", points(3)]]);
  assert.equal(mvpId(tied, joined), "b");
  assert.equal(mvpId(new Map([["a", points(4)], ["b", points(3)]]), joined), "a");
  assert.equal(mvpId(new Map([["y", points(1)], ["x", points(1)]]), joined), "x");
  assert.equal(mvpId(new Map([["a", points(0)]]), joined), null);
});

test("weeks start on Monday", () => {
  assert.equal(weekStart("2026-11-30"), "2026-11-30");
  assert.equal(weekStart("2026-12-06"), "2026-11-30");
  assert.equal(weekStart("2026-12-07"), "2026-12-07");
});

test("streaks", () => {
  const days = ["2026-02-27", "2026-02-28", "2026-03-01"];
  assert.equal(currentStreak(days, "2026-03-01"), 3);
  assert.equal(currentStreak(days, "2026-03-02"), 3);
  assert.equal(currentStreak(days, "2026-03-03"), 0);
  assert.equal(currentStreak([], "2026-03-03"), 0);
});

test("dates use Eastern time", () => {
  const now = new Date("2026-01-01T03:00:00Z");
  assert.equal(gameToday(now), "2025-12-31");
  assert.equal(addDays("2026-01-01", -1), "2025-12-31");
});

test("biggest fan", () => {
  assert.equal(biggestFanId(["b", "a", "b"]), "b");
  assert.equal(biggestFanId(["b", "a"]), "a");
  assert.equal(biggestFanId([]), null);
});
