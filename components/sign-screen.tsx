import Link from "next/link";
import { brickDataUri } from "@/components/pixel/bar-art";
import { NeonMug, WallSign } from "@/components/pixel/neon-sign";

const BRICK = brickDataUri();

/** A brick wall of neon beer signs, with the way back to the table. */
export default function SignScreen({ children }: { children: React.ReactNode }) {
  return (
    <main className="sign-screen" style={{ backgroundImage: BRICK }}>
      <Link href="/" className="corner-button pixel-button pixel-button-secondary">
        Back to the table
      </Link>
      <div className="sign-scene">
        <div aria-hidden="true">
          <WallSign name="beer" className="wall-sign wall-sign-1" />
          <WallSign name="cocktail" className="wall-sign wall-sign-2" />
          <WallSign name="pool8" className="wall-sign wall-sign-3 neon-flicker" />
          <WallSign name="open" className="wall-sign wall-sign-4" />
        </div>
        {children}
      </div>
    </main>
  );
}

/** A page's name as its main sign. */
export function TitleSign({ children }: { children: React.ReactNode }) {
  return (
    <div className="neon-sign">
      <NeonMug className="sign-mug" />
      <h1 className="neon-text">{children}</h1>
    </div>
  );
}
