"use client";

import type { ReactNode } from "react";
import { api } from "@/utils/trpc/api";
import { GameShell, PromptText } from ".";
import DailyLeaderboard from "./daily-leaderboard";

/** Who wrote what, the winners, and the MVP. */
export default function Results({
  roundId,
  groupId,
  color,
  newRound,
  onBack,
}: {
  roundId: string;
  groupId: string;
  color: string;
  /** The button to start the next round, when one can start */
  newRound: ReactNode;
  onBack: () => void;
}) {
  const { data, error, refetch } = api.rounds.getResults.useQuery({ roundId });
  // Same query as the leaderboard above, so it's shared, not fetched twice
  const leaderboard = api.groups.getLeaderboard.useQuery({ groupId, period: "latest" });

  // Lowest score among people who answered something. Ties all pay.
  const players = new Set(
    data?.prompts.flatMap((p) => p.answers.flatMap((a) => (a.author ? [a.author.id] : []))) ?? [],
  );
  const scored = leaderboard.data?.filter((row) => players.has(row.profile.id)) ?? [];
  const lowest = Math.min(...scored.map((row) => row.points));
  const buying = scored.length > 1 ? scored.filter((row) => row.points === lowest) : [];

  return (
    <GameShell depth={7} color={color} wide>
      {!data ? (
        <section className="game-panel">
          {error ? (
            <>
              <p role="alert" className="text-xl">Couldn&apos;t load the results.</p>
              <button type="button" className="pixel-button pixel-button-primary" onClick={() => refetch()}>
                Try again
              </button>
            </>
          ) : (
            <p role="status" className="text-xl">Loading…</p>
          )}
        </section>
      ) : (
        <>
          <DailyLeaderboard groupId={groupId} />
          <section className="game-panel">
            <h2 className="game-heading">Last one standing</h2>
            <p className="text-xl">
              {data.mvp ? (
                <>
                  MVP: <span className="prompt-fill">{data.mvp.username}</span>
                </>
              ) : (
                "Nobody got any votes, so there's no MVP."
              )}
            </p>
          </section>
          {buying.length > 0 && (
            <section className="game-panel">
              <h2 className="game-heading">Who&apos;s buying</h2>
              <p className="text-xl">
                {buying.length === 1 ? (
                  <>
                    <span className="prompt-fill">{buying[0].profile.username}</span>, with{" "}
                    <span className="numeric">{lowest}</span> {lowest === 1 ? "point" : "points"}.
                  </>
                ) : (
                  <>
                    Split the tab:{" "}
                    {buying.map((row, i) => (
                      <span key={row.profile.id}>
                        {i > 0 && (i === buying.length - 1 ? " and " : ", ")}
                        <span className="prompt-fill">{row.profile.username}</span>
                      </span>
                    ))}
                    , with <span className="numeric">{lowest}</span> {lowest === 1 ? "point" : "points"} each.
                  </>
                )}
              </p>
            </section>
          )}
          {data.prompts.map((prompt) => (
            <section key={prompt.roundPromptId} className="game-panel">
              <h2 className="text-2xl">
                <PromptText text={prompt.text} />
              </h2>
              {prompt.answers.length === 0 ? (
                <p className="text-lg">Nobody answered.</p>
              ) : (
                <ul className="result-list">
                  {prompt.answers.map((answer) => (
                    <li key={answer.id} className={answer.isWinner ? "result-winner" : undefined}>
                      <span className="result-text">{answer.text}</span>
                      <span>
                        {answer.author?.username ?? "Someone who left"},{" "}
                        <span className="numeric">{answer.votes}</span>{" "}
                        {answer.votes === 1 ? "vote" : "votes"}
                        {answer.isWinner && ", winner"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </>
      )}
      {newRound}
      <button type="button" className="pixel-button pixel-button-secondary" onClick={onBack}>
        Back to the posse
      </button>
    </GameShell>
  );
}
