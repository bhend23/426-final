"use client";

import { api } from "@/utils/trpc/api";
import { GameShell, PromptText } from ".";

/** Who wrote what, the winners, and the MVP. */
export default function Results({ roundId, color, onBack }: { roundId: string; color: string; onBack: () => void }) {
  const { data, error, refetch } = api.rounds.getResults.useQuery({ roundId });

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
          <section className="game-panel">
            <h1 className="game-heading">The morning after</h1>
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
                        {answer.author?.username ?? "Someone who left"}, {answer.votes}{" "}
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
      <button type="button" className="pixel-button pixel-button-secondary" onClick={onBack}>
        Back to the posse
      </button>
    </GameShell>
  );
}
