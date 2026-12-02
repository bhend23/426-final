/** Game rules as pure functions: points, winners, MVP, streaks, biggest fan. */

type ScorableAnswer = {
  id: string;
  userId: string;
  votes: { voterId: string }[];
};
export type ScorablePrompt = { answers: ScorableAnswer[] };
export type Score = { points: number; promptWins: number };

const WIN_BONUS = 2;

/** Ids of the answers with the most votes. Ties share; zero votes never wins. */
export function winningAnswerIds(answers: ScorableAnswer[]): Set<string> {
  const most = Math.max(0, ...answers.map((a) => a.votes.length));
  return new Set(
    answers.filter((a) => most > 0 && a.votes.length === most).map((a) => a.id),
  );
}

/** Scores by user id, and the MVPs (ties share; nobody with zero points). */
export function scoreRound(prompts: ScorablePrompt[]) {
  const scores = new Map<string, Score>();
  for (const { answers } of prompts) {
    const winners = winningAnswerIds(answers);
    for (const answer of answers) {
      const score = scores.get(answer.userId) ?? { points: 0, promptWins: 0 };
      score.points += answer.votes.length;
      if (winners.has(answer.id)) {
        score.points += WIN_BONUS;
        score.promptWins += 1;
      }
      scores.set(answer.userId, score);
    }
  }
  const most = Math.max(0, ...[...scores.values()].map((s) => s.points));
  const mvpIds = new Set(
    [...scores].filter(([, s]) => most > 0 && s.points === most).map(([id]) => id),
  );
  return { scores, mvpIds };
}

/** Today's date (YYYY-MM-DD) in a timezone. */
export function todayIn(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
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
