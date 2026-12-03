"use client";

import { useState, type FormEvent } from "react";
import ErrorText from "@/components/error-text";
import { api, type RouterOutputs } from "@/utils/trpc/api";
import { GameShell, Panel, PromptText } from ".";
import Countdown from "./countdown";

type Round = NonNullable<RouterOutputs["rounds"]["getTodaysRound"]>;

/** One vote per prompt, among everyone else's anonymous answers. */
export default function Voting({ round, color, clockOffset }: { round: Round; color: string; clockOffset: number }) {
  const utils = api.useUtils();
  const ballot = api.rounds.getBallot.useQuery({ roundId: round.id });
  const [skipped, setSkipped] = useState<string[]>([]);
  const [choice, setChoice] = useState<string | null>(null);
  const vote = api.rounds.submitVote.useMutation({
    onSuccess: (_, { roundPromptId, answerId }) => {
      utils.rounds.getTodaysRound.setData({ groupId: round.groupId }, (old) =>
        old && {
          ...old,
          prompts: old.prompts.map((p) =>
            p.roundPromptId === roundPromptId ? { ...p, myVoteAnswerId: answerId } : p,
          ),
        },
      );
      setChoice(null);
    },
    onError: () => utils.rounds.getTodaysRound.invalidate(),
  });

  if (!ballot.data) {
    return (
      <GameShell depth={0} color={color}>
        <Panel id="loading">
          {ballot.error ? (
            <>
              <p role="alert" className="text-xl">Couldn&apos;t load the answers.</p>
              <button type="button" className="pixel-button pixel-button-primary" onClick={() => ballot.refetch()}>
                Try again
              </button>
            </>
          ) : (
            <p role="status" className="text-xl">Loading…</p>
          )}
        </Panel>
      </GameShell>
    );
  }

  // Prompts where somebody else answered
  const prompts = round.prompts
    .map((p) => ({
      ...p,
      options: ballot.data.filter((a) => a.roundPromptId === p.roundPromptId && !a.isMine),
    }))
    .filter((p) => p.options.length > 0);
  const isDone = (p: Round["prompts"][number]) =>
    p.myVoteAnswerId !== null || skipped.includes(p.roundPromptId);
  const prompt = prompts.find((p) => !isDone(p));
  const done = prompts.filter(isDone).length;
  const unvoted = prompts.filter((p) => p.myVoteAnswerId === null).length;
  const depth = prompt ? Math.floor((done / prompts.length) * 7) : 7;

  if (!prompt) {
    return (
      <GameShell depth={depth} color={color}>
        <Panel id="done">
          <h1 className="game-heading">
            {prompts.length === 0 ? "Nobody else answered today" : "Your votes are in"}
          </h1>
          <p className="text-xl">
            <Countdown to={round.votingDeadline} offset={clockOffset} label="Results" />
          </p>
          {unvoted > 0 && (
            <button type="button" className="pixel-button pixel-button-primary" onClick={() => setSkipped([])}>
              Vote on what you skipped
            </button>
          )}
        </Panel>
      </GameShell>
    );
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!prompt || !choice || vote.isPending) return;
    vote.mutate({ roundPromptId: prompt.roundPromptId, answerId: choice });
  }

  return (
    <GameShell depth={depth} color={color}>
      <Panel id={prompt.roundPromptId}>
        <form onSubmit={onSubmit} className="game-form">
          <p className="text-lg">
            Vote {done + 1} of {prompts.length}
          </p>
          <h1 className="game-prompt">
            <PromptText text={prompt.text} />
          </h1>
          <fieldset>
            <legend className="text-lg">Pick the best answer</legend>
            <div className="ballot">
              {prompt.options.map((option) => (
                <label key={option.answerId} className="neon-option">
                  <input
                    type="radio"
                    name="answer"
                    className="sr-only"
                    checked={choice === option.answerId}
                    onChange={() => setChoice(option.answerId)}
                  />
                  <span className="text-xl">{option.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <ErrorText message={vote.error?.message} />
          <div className="game-actions">
            <button type="submit" disabled={!choice || vote.isPending} className="pixel-button pixel-button-primary">
              Vote
            </button>
            <button
              type="button"
              disabled={vote.isPending}
              className="pixel-button pixel-button-secondary"
              onClick={() => {
                setSkipped([...skipped, prompt.roundPromptId]);
                setChoice(null);
                vote.reset();
              }}
            >
              Skip
            </button>
          </div>
        </form>
      </Panel>
    </GameShell>
  );
}
