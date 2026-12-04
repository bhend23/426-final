"use client";

import ErrorText from "@/components/error-text";
import { api, type RouterOutputs } from "@/utils/trpc/api";

type Round = NonNullable<RouterOutputs["rounds"]["getCurrentRound"]>;

const SHOWN = 5;

/** Who the round is waiting on, and the starter's button to move on without them. */
export default function Waiting({ round }: { round: Round }) {
  const utils = api.useUtils();
  const skip = api.rounds.skipAhead.useMutation({
    onSettled: () => utils.rounds.getCurrentRound.invalidate({ groupId: round.groupId }),
  });
  const from = round.phase;
  if (from === "revealed") return null;

  const names = round.waitingOn.map((p) => p.username);
  const shown = names.length > SHOWN ? [...names.slice(0, SHOWN - 1), `${names.length - SHOWN + 1} more`] : names;
  const next = from === "answering" ? "Voting opens" : "Results show";

  return (
    <>
      <p className="text-lg" role="status">
        {shown.length === 0 ? (
          <>{next} any second now.</>
        ) : (
          <>
            {next} once{" "}
            {shown.map((name, i) => (
              <span key={name}>
                {i > 0 && (i === shown.length - 1 ? " and " : ", ")}
                <span className="prompt-fill">{name}</span>
              </span>
            ))}{" "}
            {shown.length === 1 && names.length === 1 ? "finishes" : "finish"}.
          </>
        )}
      </p>
      {round.canSkip && shown.length > 0 && (
        <>
          <button
            type="button"
            className="pixel-button pixel-button-secondary"
            disabled={skip.isPending}
            onClick={() => skip.mutate({ roundId: round.id, from })}
          >
            Move on without them
          </button>
          <ErrorText message={skip.error?.message} />
        </>
      )}
    </>
  );
}
