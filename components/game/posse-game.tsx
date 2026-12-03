"use client";

import { useState } from "react";
import { api } from "@/utils/trpc/api";
import { GameShell, Panel } from ".";
import Answering from "./answering";
import Countdown from "./countdown";
import Results from "./results";
import Voting from "./voting";

const POLL = 60_000;

/** A posse's daily game: a start screen, then whatever phase the day is in. */
export default function PosseGame({ groupId }: { groupId: string }) {
  const [screen, setScreen] = useState<"start" | "play" | "results">("start");
  const group = api.groups.getGroup.useQuery({ groupId });
  const today = api.rounds.getTodaysRound.useQuery(
    { groupId },
    {
      // Checks in every minute, and right as the next phase starts
      refetchInterval: ({ state: { data } }) => {
        if (!data) return POLL;
        const next = data.phase === "answering" ? data.answerDeadline : data.votingDeadline;
        const wait = next.getTime() - Date.now() + 1000;
        return wait > 1000 ? Math.min(POLL, wait) : POLL;
      },
    },
  );
  const past = api.rounds.getPastRounds.useQuery({ groupId });

  const color = group.data?.neonColor ?? "yellow";
  const error = group.error ?? today.error;
  const round = today.data;

  if (!group.data || today.data === undefined) {
    const missing = group.error?.data?.code === "NOT_FOUND" || group.error?.data?.code === "BAD_REQUEST";
    return (
      <GameShell depth={0} color={color}>
        <Panel id="loading">
          {error ? (
            <>
              <p role="alert" className="text-xl">
                {missing ? "You're not in this posse." : "Couldn't load today's game."}
              </p>
              {!missing && (
                <button
                  type="button"
                  className="pixel-button pixel-button-primary"
                  onClick={() => {
                    group.refetch();
                    today.refetch();
                  }}
                >
                  Try again
                </button>
              )}
            </>
          ) : (
            <p role="status" className="text-xl">Loading…</p>
          )}
        </Panel>
      </GameShell>
    );
  }

  // Today's results once voting is over, otherwise the last day played
  const lastRoundId = round?.phase === "revealed" ? round.id : past.data?.[0]?.id;
  const clockOffset = round ? round.serverNow.getTime() - today.dataUpdatedAt : 0;

  if (screen === "results" && lastRoundId) {
    return <Results roundId={lastRoundId} color={color} onBack={() => setScreen("start")} />;
  }
  if (screen === "play" && round?.phase === "answering") {
    return <Answering key={round.id} round={round} color={color} clockOffset={clockOffset} />;
  }
  if (screen === "play" && round?.phase === "voting") {
    return <Voting key={round.id} round={round} color={color} clockOffset={clockOffset} />;
  }

  const answered = round?.prompts.filter((p) => p.myAnswer !== null).length ?? 0;
  const voted = round?.prompts.some((p) => p.myVoteAnswerId !== null);
  return (
    <GameShell depth={0} color={color}>
      <Panel id="start">
        <h1 className="game-heading neon-text">{group.data.name}</h1>
        {round?.phase === "answering" && (
          <>
            <p className="text-xl">
              {answered === round.prompts.length
                ? "You've had all 7 drinks today."
                : "7 questions, 7 drinks. They get filthier as you go."}
            </p>
            <p className="text-lg">
              <Countdown to={round.answerDeadline} offset={clockOffset} label="Voting opens" />
            </p>
            <button type="button" className="pixel-button pixel-button-primary" onClick={() => setScreen("play")}>
              {answered === 0 ? "Start drinking" : answered < round.prompts.length ? "Keep drinking" : "See where you ended up"}
            </button>
          </>
        )}
        {round?.phase === "voting" && (
          <>
            <p className="text-xl">Answers are in. Nobody knows who wrote what.</p>
            <p className="text-lg">
              <Countdown to={round.votingDeadline} offset={clockOffset} label="Voting closes" />
            </p>
            <button type="button" className="pixel-button pixel-button-primary" onClick={() => setScreen("play")}>
              {voted ? "Keep voting" : "Vote"}
            </button>
          </>
        )}
        {!round && (
          <p className="text-xl">
            Nobody opened today&apos;s game before 6 PM Eastern. A new one starts at midnight.
          </p>
        )}
        {round?.phase === "revealed" && <p className="text-xl">Today&apos;s game is over.</p>}
        {lastRoundId && (
          <button
            type="button"
            className="pixel-button pixel-button-secondary"
            onClick={() => setScreen("results")}
          >
            {round?.phase === "revealed" ? "See today's results" : "See the last results"}
          </button>
        )}
        {group.data.joinCode && (
          <p className="text-lg">
            Join code: <span className="select-all">{group.data.joinCode}</span>
          </p>
        )}
      </Panel>
    </GameShell>
  );
}
