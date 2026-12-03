"use client";

import { useState, type FormEvent } from "react";
import ErrorText from "@/components/error-text";
import { DraftAnswer } from "@/server/models/inputs";
import { api, type RouterOutputs } from "@/utils/trpc/api";
import { GameShell, Panel, PromptText } from ".";
import Countdown from "./countdown";

type Round = NonNullable<RouterOutputs["rounds"]["getTodaysRound"]>;

/** Seven prompts. Each one answered (or skipped) is another drink. */
export default function Answering({ round, color, clockOffset }: { round: Round; color: string; clockOffset: number }) {
  const utils = api.useUtils();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = api.rounds.submitAnswer.useMutation({
    onSuccess: (_, { roundPromptId, text: answer }) => {
      utils.rounds.getTodaysRound.setData({ groupId: round.groupId }, (old) =>
        old && {
          ...old,
          prompts: old.prompts.map((p) =>
            p.roundPromptId === roundPromptId ? { ...p, myAnswer: answer } : p,
          ),
        },
      );
      setText("");
    },
    onError: () => utils.rounds.getTodaysRound.invalidate(),
  });

  const total = round.prompts.length;
  const isDone = (p: Round["prompts"][number]) =>
    p.myAnswer !== null || skipped.includes(p.roundPromptId);
  const prompt = round.prompts.find((p) => !isDone(p));
  const depth = Math.min(7, round.prompts.filter(isDone).length);
  const unanswered = round.prompts.filter((p) => p.myAnswer === null).length;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!prompt || submit.isPending) return;
    const parsed = DraftAnswer.safeParse({ roundPromptId: prompt.roundPromptId, text });
    setError(parsed.error?.issues[0].message ?? null);
    if (parsed.success) submit.mutate(parsed.data);
  }

  if (!prompt) {
    return (
      <GameShell depth={7} color={color}>
        <Panel id="done">
          <h1 className="game-heading">
            {unanswered === 0 ? "You drank it all" : unanswered === total ? "You skipped everything" : "Last call"}
          </h1>
          <p className="text-xl">
            <Countdown to={round.answerDeadline} offset={clockOffset} label="Voting opens" />
          </p>
          {unanswered > 0 && (
            <button
              type="button"
              className="pixel-button pixel-button-primary"
              onClick={() => setSkipped([])}
            >
              Answer what you skipped
            </button>
          )}
        </Panel>
      </GameShell>
    );
  }

  return (
    <GameShell depth={depth} color={color}>
      <Panel id={prompt.roundPromptId}>
        <form onSubmit={onSubmit} noValidate className="game-form">
          <p className="text-lg">
            Drink {depth + 1} of {total}
          </p>
          <h1 className="game-prompt">
            <PromptText text={prompt.text} fill={text} />
          </h1>
          <label className="block text-lg">
            Your answer
            <input
              className="pixel-input"
              name="answer"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setError(null);
                if (submit.error) submit.reset();
              }}
              maxLength={200}
              autoComplete="off"
              autoFocus
            />
          </label>
          <ErrorText message={error ?? submit.error?.message} />
          <div className="game-actions">
            <button type="submit" disabled={submit.isPending} className="pixel-button pixel-button-primary">
              Lock it in
            </button>
            <button
              type="button"
              disabled={submit.isPending}
              className="pixel-button pixel-button-secondary"
              onClick={() => {
                setSkipped([...skipped, prompt.roundPromptId]);
                setText("");
                setError(null);
                submit.reset();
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
