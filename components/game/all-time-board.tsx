"use client";

import ErrorText from "@/components/error-text";
import Avatar from "@/components/pixel/avatar";
import { api } from "@/utils/trpc/api";

const points = (n: number) => (
  <>
    <span className="numeric">{n}</span> {n === 1 ? "pt" : "pts"}
  </>
);

/**
 * The posse's all-time standings: the top 3 on a podium, and whoever has the
 * fewest points pinned up on the wall of shame. Only people who've played a
 * finished round count, so nobody's shamed for never showing up.
 */
export default function AllTimeBoard({ groupId }: { groupId: string }) {
  const board = api.groups.getLeaderboard.useQuery({ groupId, period: "all-time" });
  const me = api.profiles.getAuthedUserProfile.useQuery();

  if (!board.data) {
    return (
      <section className="game-panel" aria-labelledby="hall-of-fame">
        <h2 id="hall-of-fame" className="game-heading">Hall of fame</h2>
        {board.error ? (
          <ErrorText message="Couldn't load the all-time standings." />
        ) : (
          <p role="status" className="text-lg">Loading…</p>
        )}
      </section>
    );
  }

  // Already sorted by points, then name
  const players = board.data.filter((row) => row.roundsPlayed > 0);
  const top = players.slice(0, 3);
  const lowest = players.at(-1)?.points ?? 0;
  const shamed = players.length > 1 ? players.filter((row) => row.points === lowest) : [];
  const myRank = players.findIndex((row) => row.profile.id === me.data?.id);

  return (
    <>
      <section className="game-panel" aria-labelledby="hall-of-fame">
        <h2 id="hall-of-fame" className="game-heading">Hall of fame</h2>
        {top.length === 0 ? (
          <p className="text-xl">Nobody&apos;s on the wall yet. Finish a round to get up here.</p>
        ) : (
          <>
            <ol className="podium" aria-label="All-time top 3">
              {top.map((row, i) => (
                <li key={row.profile.id} className="podium-place">
                  <span className="sr-only">Number {i + 1}: </span>
                  <Avatar id={row.profile.id} avatarUrl={row.profile.avatarUrl} className="podium-avatar" />
                  <p className="podium-name">{row.profile.username}</p>
                  <p className="podium-points">{points(row.points)}</p>
                  <div className="podium-step" aria-hidden="true">
                    {i + 1}
                  </div>
                </li>
              ))}
            </ol>
            {myRank >= 3 && (
              <p className="text-lg text-center">
                You&apos;re <span className="numeric">#{myRank + 1}</span> with {points(players[myRank].points)}.
              </p>
            )}
          </>
        )}
      </section>
      {shamed.length > 0 && (
        <section className="game-panel shame" aria-labelledby="wall-of-shame">
          <h2 id="wall-of-shame" className="game-heading">Wall of shame</h2>
          <ul className="shame-photos">
            {shamed.map((row) => (
              <li key={row.profile.id} className="shame-photo">
                <Avatar id={row.profile.id} avatarUrl={row.profile.avatarUrl} className="shame-avatar" />
                <p className="podium-name">{row.profile.username}</p>
                <p className="podium-points">{points(row.points)}</p>
              </li>
            ))}
          </ul>
          <p className="text-lg text-center">
            Fewest points of all time. {shamed.length === 1 ? "Owes" : "Owe"} the posse a round.
          </p>
        </section>
      )}
    </>
  );
}
