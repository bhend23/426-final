"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type ChangeEvent } from "react";
import ErrorText from "@/components/error-text";
import Avatar from "@/components/pixel/avatar";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { getAvatarUrl, uploadAvatar } from "@/utils/supabase/storage";
import { api, type RouterOutputs } from "@/utils/trpc/api";

/** Matches PAGE_SIZE in the profiles router. */
const PAGE_SIZE = 25;
/** Photos are shrunk to this many pixels square, then drawn big and blocky. */
const AVATAR_SIZE = 48;
const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];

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

/** Center-crops and shrinks a photo to a small PNG. */
async function shrinkPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  );
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Couldn't read that photo");
  return new File([blob], "avatar.png", { type: "image/png" });
}

function IdCard({ profile }: { profile: RouterOutputs["profiles"]["getAuthedUserProfile"] }) {
  const supabase = createSupabaseComponentClient();
  const queryClient = useQueryClient();
  const stats = api.profiles.getStats.useQuery({ profileId: profile.id });
  const updateAvatar = api.profiles.updateAvatar.useMutation();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveAvatar(path: string | null) {
    const old = profile.avatarUrl;
    await updateAvatar.mutateAsync({ avatarPath: path });
    // Everywhere your face shows up should get the new one
    await queryClient.invalidateQueries();
    // Tidy up the old photo. Not worth an error if it fails.
    if (old) await supabase.storage.from("avatars").remove([old]);
  }

  async function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so picking the same file again still works
    if (!file) return;
    setError(null);
    if (!PHOTO_TYPES.includes(file.type)) {
      setError("Pick a PNG, JPEG or WebP photo.");
      return;
    }
    setPending(true);
    try {
      const photo = await shrinkPhoto(file);
      const path = await uploadAvatar(supabase, { id: profile.id }, photo);
      await saveAvatar(path);
    } catch {
      setError("Couldn't change your photo. Try again.");
    }
    setPending(false);
  }

  async function onRemove() {
    setError(null);
    setPending(true);
    try {
      await saveAvatar(null);
    } catch {
      setError("Couldn't remove your photo. Try again.");
    }
    setPending(false);
  }

  const src = profile.avatarUrl ? getAvatarUrl(supabase, profile.avatarUrl) : null;
  const memberNumber = profile.id.replaceAll("-", "").slice(0, 8).toUpperCase();
  return (
    <section className="tab-panel id-card" aria-labelledby="id-card-name">
      <header className="id-card-header">
        <span>POSSE</span>
        <span>PLAYER ID</span>
      </header>
      <div className="id-photo">
        <Avatar id={profile.id} src={src} className="id-avatar" />
        <input
          ref={input}
          type="file"
          accept={PHOTO_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={onPick}
        />
        <button
          type="button"
          disabled={pending}
          className="pixel-button pixel-button-secondary tab-small-button"
          onClick={() => input.current?.click()}
        >
          {pending ? "Saving…" : src ? "Change photo" : "Add a photo"}
        </button>
        {src && !pending && (
          <button type="button" className="tab-text-button" onClick={onRemove}>
            Remove photo
          </button>
        )}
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
        <ErrorText message={error} />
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
