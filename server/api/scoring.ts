/** Game rules as pure functions: points, winners, MVP, weeks, streaks, biggest fan. */

type ScorableAnswer = {
  id: string;
  userId: string;
  createdAt: Date;
  votes: { voterId: string }[];
};
export type ScorablePrompt = { answers: ScorableAnswer[] };
export type Score = { points: number; promptWins: number };

const WIN_BONUS = 2;

/** The answer with the most votes. Ties go to the earliest; zero never wins. */
export function winningAnswerId(answers: ScorableAnswer[]): string | null {
  const [best] = answers
    .filter((a) => a.votes.length > 0)
    .sort(
      (a, b) =>
        b.votes.length - a.votes.length ||
        a.createdAt.getTime() - b.createdAt.getTime() ||
        a.id.localeCompare(b.id),
    );
  return best?.id ?? null;
}

/** Scores by user id. */
export function scoreRound(prompts: ScorablePrompt[]): Map<string, Score> {
  const scores = new Map<string, Score>();
  for (const { answers } of prompts) {
    const winnerId = winningAnswerId(answers);
    for (const answer of answers) {
      const score = scores.get(answer.userId) ?? { points: 0, promptWins: 0 };
      score.points += answer.votes.length;
      if (answer.id === winnerId) {
        score.points += WIN_BONUS;
        score.promptWins += 1;
      }
      scores.set(answer.userId, score);
    }
  }
  return scores;
}

/**
 * The player with the most points. Ties go to whoever joined the group first,
 * and people who have left come last. Nobody wins with zero points.
 */
export function mvpId(
  scores: Map<string, Score>,
  joinedAt: Map<string, Date>,
): string | null {
  const joined = (id: string) => joinedAt.get(id)?.getTime() ?? Infinity;
  const [best] = [...scores]
    .filter(([, score]) => score.points > 0)
    .sort(
      ([idA, a], [idB, b]) =>
        b.points - a.points ||
        // Comparing avoids Infinity - Infinity
        (joined(idA) < joined(idB) ? -1 : joined(idA) > joined(idB) ? 1 : 0) ||
        idA.localeCompare(idB),
    );
  return best?.[0] ?? null;
}

/** Every group plays on Eastern time. Must match private.game_timezone(). */
const GAME_TIMEZONE = "America/New_York";

/** Today's date (YYYY-MM-DD) in the game. */
export function gameToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: GAME_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** The Monday on or before a date. */
export function weekStart(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}

/** Days played in a row. Not having played yet today doesn't break it. */
export function currentStreak(datesPlayed: Iterable<string>, today: string) {
  const played = new Set(datesPlayed);
  let day = played.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (played.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/** The most frequent voter. Ties go to the lowest id, so it is stable. */
export function biggestFanId(voterIds: string[]): string | null {
  const counts = new Map<string, number>();
  for (const id of voterIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  const sorted = [...counts].sort(
    ([idA, a], [idB, b]) => b - a || idA.localeCompare(idB),
  );
  return sorted[0]?.[0] ?? null;
}
