"use client";

import { useState } from "react";
import ErrorText from "@/components/error-text";
import { api } from "@/utils/trpc/api";
import { GameShell, Panel } from ".";
import AllTimeBoard from "./all-time-board";
import Answering from "./answering";
import Results from "./results";
import Voting from "./voting";
import Waiting from "./waiting";

/** How often to check whether the round has moved on. */
const PLAYING_POLL = 4_000;
const IDLE_POLL = 15_000;

/**
 * A posse's game: a start screen, then whatever phase the round is in. A
 * member starts a round; it moves on once everyone has answered, then voted.
 */
export default function PosseGame({ groupId }: { groupId: string }) {
  const [screen, setScreen] = useState<"start" | "play">("start");
  // The results being shown, kept so a new round starting doesn't swap them out
  const [resultsId, setResultsId] = useState<string | null>(null);
  const utils = api.useUtils();
  const group = api.groups.getGroup.useQuery({ groupId });
  const current = api.rounds.getCurrentRound.useQuery(
    { groupId },
    {
      refetchInterval: ({ state: { data } }) =>
        data && data.phase !== "revealed" ? PLAYING_POLL : IDLE_POLL,
    },
  );
  const past = api.rounds.getPastRounds.useQuery({ groupId });
  const start = api.rounds.startRound.useMutation({
    onSuccess: async () => {
      await utils.rounds.getCurrentRound.invalidate({ groupId });
      utils.rounds.getPastRounds.invalidate({ groupId });
      setResultsId(null);
      setScreen("play");
    },
  });

  const color = group.data?.neonColor ?? "yellow";
  const error = group.error ?? current.error;
  const round = current.data;

  if (!group.data || round === undefined) {
    const missing = group.error?.data?.code === "NOT_FOUND" || group.error?.data?.code === "BAD_REQUEST";
    return (
      <GameShell depth={0} color={color}>
        <Panel id="loading">
          {error ? (
            <>
              <p role="alert" className="text-xl">
                {missing ? "You're not in this posse." : "Couldn't load the game."}
              </p>
              {!missing && (
                <button
                  type="button"
                  className="pixel-button pixel-button-primary"
                  onClick={() => {
                    group.refetch();
                    current.refetch();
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

  // The round just played if it's over, otherwise the last one that finished
  const lastRoundId = round?.phase === "revealed" ? round.id : past.data?.[0]?.id;
  const canStart = !round || round.phase === "revealed";
  const startButton = (label: string) => (
    <>
      <button
        type="button"
        className="pixel-button pixel-button-primary"
        disabled={start.isPending}
        onClick={() => start.mutate({ groupId })}
      >
        {label}
      </button>
      <ErrorText message={start.error?.message} />
    </>
  );
  const results = (roundId: string) => (
    <Results
      roundId={roundId}
      groupId={groupId}
      color={color}
      newRound={canStart ? startButton("Start a new round") : null}
      onBack={() => {
        setResultsId(null);
        setScreen("start");
      }}
    />
  );

  // Everyone finished while you were playing: straight to the results
  if (screen === "play" && round?.phase === "revealed") {
    setResultsId(round.id);
    setScreen("start");
    return results(round.id);
  }
  if (resultsId) return results(resultsId);
  if (screen === "play" && round?.phase === "answering") {
    return <Answering key={round.id} round={round} color={color} />;
  }
  if (screen === "play" && round?.phase === "voting") {
    return <Voting key={round.id} round={round} color={color} />;
  }

  const answered = round?.prompts.filter((p) => p.myAnswer !== null).length ?? 0;
  const voted = round?.prompts.some((p) => p.myVoteAnswerId !== null);
  const drinkingDepth = Math.min(7, answered);
  return (
    <GameShell depth={drinkingDepth} color={color}>
      <Panel id="start">
        <h1 className="game-heading neon-text">{group.data.name}</h1>
        {round?.phase === "answering" && (
          <>
            <p className="text-xl">
              {answered === round.prompts.length
                ? <>You&apos;ve had all <span className="numeric">7</span> drinks.</>
                : <><span className="numeric">7</span> questions, <span className="numeric">7</span> drinks. They get filthier as you go.</>}
            </p>
            <Waiting round={round} />
            <button type="button" className="pixel-button pixel-button-primary" onClick={() => setScreen("play")}>
              {answered === 0 ? "Start drinking" : answered < round.prompts.length ? "Keep drinking" : "See where you ended up"}
            </button>
          </>
        )}
        {round?.phase === "voting" && (
          <>
            <p className="text-xl">Answers are in. Nobody knows who wrote what.</p>
            <Waiting round={round} />
            <button type="button" className="pixel-button pixel-button-primary" onClick={() => setScreen("play")}>
              {voted ? "Keep voting" : "Vote"}
            </button>
          </>
        )}
        {!round && (
          <>
            <p className="text-xl">
              Nobody&apos;s started a round yet. <span className="numeric">7</span> questions,{" "}
              <span className="numeric">7</span> drinks, and the posse votes on the best answers.
            </p>
            {startButton("Start a round")}
          </>
        )}
        {round?.phase === "revealed" && (
          <>
            <p className="text-xl">This round is over.</p>
            {startButton("Start a new round")}
          </>
        )}
        {lastRoundId && (
          <button
            type="button"
            className="pixel-button pixel-button-secondary"
            onClick={() => setResultsId(lastRoundId)}
          >
            {round?.phase === "revealed" ? "See tonight's tab" : "See the last round"}
          </button>
        )}
        {group.data.joinCode && (
          <p className="text-lg">
            Join code: <span className="select-all">{group.data.joinCode}</span>
          </p>
        )}
      </Panel>
      <AllTimeBoard groupId={groupId} />
    </GameShell>
  );
}
