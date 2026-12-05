"use client";

import AvatarEditor from "@/components/avatar-editor";
import ErrorText from "@/components/error-text";
import Avatar from "@/components/pixel/avatar";
import { api, type RouterOutputs } from "@/utils/trpc/api";

/** Matches PAGE_SIZE in the profiles router. */
const PAGE_SIZE = 25;

type HistoryRound = RouterOutputs["profiles"]["getHistory"][number];

/** Your profile and stats, then a receipt of every round you've played. */
export default function ProfileTab() {
  const profile = api.profiles.getAuthedUserProfile.useQuery();

  if (!profile.data) {
    return profile.error ? (
      <Retry message="Couldn't load your profile." onRetry={() => profile.refetch()} />
    ) : (
      <p role="status" className="sign-form text-center text-xl">Loading…</p>
    );
  }
  const { id } = profile.data;
  return (
    <div className="tab-layout">
      <IdCard profile={profile.data} />
      <AvatarEditor profileId={id} hasAvatar={profile.data.avatarUrl !== null} />
      <BestAnswer profileId={id} />
      <History profileId={id} />
    </div>
  );
}

function Retry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="sign-form text-center">
      <p role="alert" className="text-xl">{message}</p>
      <button type="button" className="pixel-button pixel-button-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

function IdCard({ profile }: { profile: RouterOutputs["profiles"]["getAuthedUserProfile"] }) {
  const stats = api.profiles.getStats.useQuery({ profileId: profile.id });
  const memberNumber = profile.id.replaceAll("-", "").slice(0, 8).toUpperCase();
  return (
    <section className="tab-panel id-card" aria-labelledby="id-card-name">
      <header className="id-card-header">
        <span>POSSE</span>
        <span>PLAYER ID</span>
      </header>
      <div className="id-photo">
        <Avatar id={profile.id} avatarUrl={profile.avatarUrl} className="id-avatar" />
      </div>
      <div className="id-details">
        <h2 id="id-card-name" className="id-name">{profile.username}</h2>
        <p className="id-member-number">MEMBER <span className="numeric">{memberNumber}</span></p>
        {stats.data ? (
          <dl className="id-stats">
            <Stat label="Points" value={stats.data.points} />
            <Stat label="Prompt wins" value={stats.data.promptWins} />
            <Stat label="Day streak" value={stats.data.streak} />
          </dl>
        ) : stats.error ? (
          <ErrorText message="Couldn't load your stats." />
        ) : (
          <p role="status" className="text-lg">Counting…</p>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="id-stat">
      <dt>{label}</dt>
      <dd className="id-stat-value numeric">{value}</dd>
    </div>
  );
}

function BestAnswer({ profileId }: { profileId: string }) {
  const { data } = api.profiles.getStats.useQuery({ profileId });
  if (!data) return null;
  const best = data.bestAnswer;
  return (
    <section className="tab-panel best-answer" aria-labelledby="best-answer">
      <h2 id="best-answer" className="tab-heading">Your best answer</h2>
      {best ? (
        <>
          <p className="text-lg">{best.prompt}</p>
          <p className="best-answer-text">{best.text}</p>
          <p className="text-lg">{votes(best.votes)}</p>
        </>
      ) : (
        <p className="text-lg">No votes yet. Make your friends laugh.</p>
      )}
    </section>
  );
}

const DAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Renders the day and year in the clearer numeric face without shifting dates. */
function FormattedDay({ day }: { day: string }) {
  const parts = DAY_FORMATTER.formatToParts(new Date(`${day}T12:00:00Z`));
  return parts.map((part, i) => (
    <span key={`${part.type}-${i}`} className={part.type === "day" || part.type === "year" ? "numeric" : undefined}>
      {part.value}
    </span>
  ));
}

const votes = (n: number) => (
  <>
    <span className="numeric">{n}</span> {n === 1 ? "vote" : "votes"}
  </>
);

function History({ profileId }: { profileId: string }) {
  const history = api.profiles.getHistory.useInfiniteQuery(
    { profileId },
    {
      getNextPageParam: (last, pages) =>
        last.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
    },
  );
  const rounds = history.data?.pages.flat();

  return (
    <section className="receipt" aria-labelledby="history">
      <h2 id="history" className="receipt-heading">Past rounds</h2>
      {!rounds ? (
        history.error ? (
          <div className="receipt-status">
            <p role="alert">Couldn&apos;t load your rounds.</p>
            <button type="button" className="tab-text-button" onClick={() => history.refetch()}>
              Try again
            </button>
          </div>
        ) : (
          <p role="status" className="receipt-status">Loading…</p>
        )
      ) : rounds.length === 0 ? (
        <p className="receipt-status">
          Nothing on your tab yet. Answer today&apos;s prompts, and your rounds show up here
          once the votes are in at midnight.
        </p>
      ) : (
        <ol className="receipt-rounds">
          {rounds.map((round) => (
            <ReceiptRound key={round.id} round={round} />
          ))}
        </ol>
      )}
      {history.hasNextPage && (
        <button
          type="button"
          disabled={history.isFetchingNextPage}
          className="pixel-button pixel-button-secondary tab-small-button receipt-more"
          onClick={() => history.fetchNextPage()}
        >
          {history.isFetchingNextPage ? "Loading…" : "Older rounds"}
        </button>
      )}
      {history.isFetchNextPageError && (
        <p role="alert" className="receipt-status">Couldn&apos;t load more. Try again.</p>
      )}
    </section>
  );
}

function ReceiptRound({ round }: { round: HistoryRound }) {
  const total = round.answers.reduce((sum, answer) => sum + answer.votes, 0);
  return (
    <li className="receipt-round">
      <h3 className="receipt-round-title">
        <span className="receipt-posse">{round.groupName}</span>
        <time dateTime={round.roundDate}>
          <FormattedDay day={round.roundDate} />
        </time>
      </h3>
      <ul className="receipt-lines">
        {round.answers.map((answer) => (
          <li key={answer.id} className="receipt-line">
            <span className="receipt-answer">
              <span className="receipt-prompt">{answer.prompt}</span>
              <span className="receipt-text">{answer.text}</span>
            </span>
            <span className="receipt-votes">{votes(answer.votes)}</span>
          </li>
        ))}
      </ul>
      <p className="receipt-total">
        <span>Total</span>
        <span>{votes(total)}</span>
      </p>
    </li>
  );
}
