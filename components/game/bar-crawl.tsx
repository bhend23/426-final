/**
 * The game's backdrop: you, working your way down the bar. Each drink slides
 * you one stretch further along, past new regulars, and the floor gets worse.
 * The camera follows --depth (0 to 7), set on .game-screen.
 */
import { BAY_HEIGHT, BAY_WIDTH, floorDataUri, FLOOR_SIZE, type ArtName } from "@/components/pixel/bar-art";
import { Art, Guest, Scene, SpriteSheet, type Who } from "@/components/pixel/sprites";
import { STAGES } from "./stages";

const BARTENDERS = 5; // index in POSSES
const FLOOR = floorDataUri();
const MESS_HEIGHT = 64;

type Bay = {
  neon?: ArtName;
  flicker?: boolean;
  bartender?: number;
  regulars: Who[]; // on the stools either side of yours
  bubbles?: [ArtName, number, number][];
  mess?: ArtName[];
};

// Bays before the first drink, so the screen's edge is never bare
const BEFORE: Bay[] = [
  { neon: "beer", regulars: [[2, 1], [8, 0]], bubbles: [["dots", 52, 23]] },
  { bartender: 0, regulars: [[4, 0], [9, 0]] },
];

// One bay per stage, sober to blackout, matching STAGES
const DRINKS: Bay[] = [
  { neon: "open", regulars: [[3, 0], [7, 2]] },
  // you love this song
  { bartender: 1, regulars: [[1, 0], [0, 1]], bubbles: [["note", 36, 20], ["note", 4, 14]] },
  // you tell the bartender your whole life
  { bartender: 2, regulars: [[8, 1], [4, 1]], bubbles: [["dots", 34, 22]] },
  // you start a chant
  { neon: "pool8", regulars: [[3, 1], [9, 2]], bubbles: [["shout", 34, 22], ["shout", 52, 23]] },
  // you text your ex
  { neon: "cocktail", regulars: [[1, 2], [0, 2]], bubbles: [["heart", 34, 22]], mess: ["litter0"] },
  // you lose a shoe
  { bartender: 0, regulars: [[7, 0], [8, 2]], bubbles: [["ha", 52, 23]], mess: ["litter1"] },
  // you fight the jukebox
  { neon: "beer", flicker: true, regulars: [[9, 1], [2, 2]], bubbles: [["angry", 34, 22]], mess: ["dust", "litter2"] },
  // you remember none of this: everyone else has gone home
  { neon: "open", flicker: true, regulars: [], bubbles: [["sleepy", 34, 22]], mess: ["litter0", "litter1", "litter2"] },
];

// Bays past the last drink, for wide screens
const AFTER: Bay[] = [
  { bartender: 1, regulars: [[4, 2]], mess: ["litter2"] },
  { neon: "cocktail", flicker: true, regulars: [], mess: ["litter1"] },
  { regulars: [], mess: ["litter0"] },
  { neon: "beer", flicker: true, regulars: [] },
  { regulars: [], mess: ["litter2"] },
];

const BAYS = [...BEFORE, ...DRINKS, ...AFTER];

/** A stool and whoever's on it, seen from behind. */
function Stool({ who, x }: { who?: Who; x: number }) {
  return (
    <>
      {who && <Guest who={who} facing="back" x={x} y={31} />}
      <Art name="stool" x={x} y={49} />
    </>
  );
}

function BarBay({ neon, flicker, bartender, regulars, bubbles = [] }: Bay) {
  return (
    <Scene width={BAY_WIDTH} height={BAY_HEIGHT}>
      <Art name="wall" />
      {neon ? <Art name={neon} className={flicker ? "neon-flicker" : undefined} /> : <Art name="shelves" />}
      {bartender !== undefined && <Guest who={[BARTENDERS, bartender]} x={13} y={9} />}
      <Art name="counter" />
      <Stool who={regulars[0]} x={4} />
      <Stool x={24} />
      <Stool who={regulars[1]} x={44} />
      {bubbles.map(([name, x, y]) => (
        <Art key={`${name}${x}`} name={name} x={x} y={y} className="bubble" />
      ))}
    </Scene>
  );
}

function Mess({ mess = [] }: Bay) {
  return (
    <Scene width={BAY_WIDTH} height={MESS_HEIGHT}>
      {mess.map((name) => (
        <Art key={name} name={name} x={2} />
      ))}
    </Scene>
  );
}

export default function BarCrawl({ depth }: { depth: number }) {
  const { milestone } = STAGES[depth];
  return (
    <div
      className="bar-crawl"
      aria-hidden="true"
      style={{ "--bays": BAYS.length, "--before": BEFORE.length } as React.CSSProperties}
    >
      <SpriteSheet />
      <div
        className="bar-crawl-world"
        style={{ backgroundImage: FLOOR, backgroundSize: `calc(${FLOOR_SIZE} * var(--px))` }}
      >
        <div className="bar-crawl-row">
          {BAYS.map((bay, i) => (
            <BarBay key={i} {...bay} />
          ))}
        </div>
        <div className="bar-crawl-row">
          {BAYS.map((bay, i) => (
            <Mess key={i} {...bay} />
          ))}
        </div>
      </div>
      {milestone && (
        <p key={milestone} className="bar-crawl-milestone">
          {milestone}
        </p>
      )}
      <div className="bar-crawl-scanlines" />
    </div>
  );
}
