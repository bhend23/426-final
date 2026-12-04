import Link from "next/link";
import Drinker from "./drinker";
import BarCrawl from "./bar-crawl";
import { DRINKS, STAGES } from "./stages";

/** The bar, the gauge, and a panel in front of them. */
export default function GameShell({
  depth,
  color,
  children,
  wide = false,
}: {
  depth: number;
  color: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <main
      className="game-screen"
      data-neon={color}
      style={{ "--depth": depth } as React.CSSProperties}
    >
      <BarCrawl depth={depth} />
      <Link href="/posses" className="corner-button pixel-button pixel-button-secondary">
        Your posses
      </Link>
      <div className="drunk-gauge">
        <p role="status">{STAGES[depth].name}</p>
        <div aria-hidden="true" className="drunk-glasses">
          {Array.from({ length: DRINKS }, (_, i) => (
            <i key={i} className={i < depth ? "empty-glass" : undefined} />
          ))}
        </div>
      </div>
      <div className={wide ? "game-content game-content-wide" : "game-content"}>
        {!wide && <Drinker depth={depth} />}
        {children}
      </div>
    </main>
  );
}

/** Replays its entrance whenever `id` changes, after the camera has moved. */
export function Panel({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section key={id} className="game-panel">
      {children}
    </section>
  );
}

/** A prompt, with the blank filled in by whatever's been typed so far. */
export function PromptText({ text, fill }: { text: string; fill?: string }) {
  const [before, ...after] = text.split(/_{2,}/);
  const answer = fill?.trim();
  // Punctuation touching a blank stays on its line
  const opening = before.match(/\S*$/)?.[0] ?? "";
  return (
    <span className="prompt-text">
      {after.length ? before.slice(0, before.length - opening.length) : before}
      {after.map((part, i) => {
        const closing = part.match(/^\S*/)?.[0] ?? "";
        return (
          <span key={i}>
            <span className={answer ? undefined : "prompt-joined"}>
              {i === 0 && opening}
              {answer ? (
                <span className="prompt-fill">{answer}</span>
              ) : (
                <span className="prompt-blank">
                  <span className="sr-only">blank</span>
                </span>
              )}
              {closing}
            </span>
            {part.slice(closing.length)}
          </span>
        );
      })}
    </span>
  );
}
