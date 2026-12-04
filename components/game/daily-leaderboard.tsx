"use client";

import Avatar from "@/components/pixel/avatar";
import ErrorText from "@/components/error-text";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { getAvatarUrl } from "@/utils/supabase/storage";
import { api } from "@/utils/trpc/api";

function pyramid<T>(players: T[]) {
  const rows: T[][] = [];
  for (let start = 0, width = 1; start < players.length; width += 1) {
    rows.push(players.slice(start, start + width));
    start += width;
  }
  return rows;
}

export default function DailyLeaderboard({ groupId }: { groupId: string }) {
  const leaderboard = api.groups.getLeaderboard.useQuery({ groupId, period: "latest" });
  const supabase = createSupabaseComponentClient();

  if (!leaderboard.data) {
    return (
      <section className="game-panel pong-leaderboard" aria-labelledby="daily-leaderboard-title">
        <h1 id="daily-leaderboard-title" className="game-heading">Tonight&apos;s tab</h1>
        {leaderboard.error ? (
          <>
            <ErrorText message="Couldn't load the daily leaderboard." />
            <button type="button" className="pixel-button pixel-button-primary" onClick={() => leaderboard.refetch()}>
              Try again
            </button>
          </>
        ) : (
          <p role="status" className="text-xl">Setting up the cups…</p>
        )}
      </section>
    );
  }

  const ranked = leaderboard.data.map((player, index) => ({ ...player, rank: index + 1 }));
  const rows = pyramid(ranked);

  return (
    <section className="game-panel pong-leaderboard" aria-labelledby="daily-leaderboard-title">
      <header className="pong-heading">
        <h1 id="daily-leaderboard-title" className="game-heading">Tonight&apos;s tab</h1>
      </header>
      {rows.length === 0 ? (
        <p className="text-xl">No standings yet. Get the posse playing.</p>
      ) : (
        <div
          className="pong-pyramid-scroll"
          role="region"
          aria-label="Tonight's tab rankings"
          tabIndex={0}
        >
          <div className="pong-pyramid">
            {rows.map((row, rowIndex) => (
              <div className="pong-cup-row" role="list" aria-label={`Ranked row ${rowIndex + 1}`} key={rowIndex}>
                {row.map((player) => {
                  const delay = `${(ranked.length - player.rank) * 80}ms`;
                  const avatarUrl = player.profile.avatarUrl
                    ? getAvatarUrl(supabase, player.profile.avatarUrl)
                    : null;
                  return (
                    <article
                      className="pong-cup"
                      role="listitem"
                      aria-label={`Rank ${player.rank}: ${player.profile.username}, ${player.points} points`}
                      key={player.profile.id}
                      style={{ "--reveal-delay": delay } as React.CSSProperties}
                    >
                      <div className="pong-cup-art">
                        <svg className="pong-cup-drawing" viewBox="0 0 64 68" aria-hidden="true">
                          <path className="pong-cup-outline" d="M5 8h54v10h-3v8h-2v8h-2v8h-2v8h-2v8h-3v8H19v-8h-3v-8h-2v-8h-2v-8h-2v-8h-2v-8H5z" />
                          <path className="pong-cup-body" d="M8 16h48v5h-2v7h-2v7h-2v7h-2v7h-2v7h-2v6h-5v3H25v-3h-5v-6h-2v-7h-2v-7h-2v-7h-2v-7h-2v-7H8z" />
                          <path className="pong-cup-shade" d="M45 16h11v5h-2v7h-2v7h-2v7h-2v7h-2v7h-2v6h-5v3h-5v-3h5v-6h2v-7h2v-7h2v-7h2v-7h2v-7h2v-5h-6z" />
                          <path className="pong-cup-rim" d="M5 8h54v8H5z" />
                        </svg>
                        <Avatar id={player.profile.id} src={avatarUrl} className="pong-avatar" />
                        <span className="pong-ball" aria-hidden="true" />
                      </div>
                      <div className="pong-cup-info">
                        <p className="pong-rank">
                          {player.rank === 1 ? "CHAMP" : <>#{player.rank}</>}
                        </p>
                        <p className="pong-player-name">{player.profile.username}</p>
                        <p className="pong-player-score">
                          <span className="numeric">{player.points}</span> pts
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
