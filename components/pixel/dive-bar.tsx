/**
 * The scene behind the title screen: a dive bar at night. Groups are placed by
 * hand at irregular spots, measured outward from the form, so they never cover
 * it. Whatever lands past the edge of the screen is cropped.
 */
import {
  ART,
  BAR_COLORS,
  BAY_HEIGHT,
  BAY_WIDTH,
  floorDataUri,
  FLOOR_SIZE,
  GAME_WIDTH,
  GROUP_WIDTH,
  ROW_HEIGHT,
  type ArtName,
  type Paths,
} from "./bar-art";
import {
  drawPerson,
  PERSON_HEIGHT,
  PERSON_WIDTH,
  personColors,
  POSSES,
  spriteId,
  type Facing,
} from "./people";
import { gridToPaths } from "./pixel-art";

const BARTENDERS = 5; // index in POSSES
const FACINGS: Facing[] = ["front", "back"];
const FLOOR = floorDataUri();

const SPRITES = POSSES.flatMap((posse, p) =>
  posse.flatMap((person, m) =>
    FACINGS.map((facing) => ({
      id: spriteId(p, m, facing),
      colors: personColors(person),
      paths: gridToPaths(drawPerson(person, facing)),
    })),
  ),
);

/** Defines every drawing once, so scenes can reuse them with <use>. */
function SpriteSheet() {
  const paths = (list: Paths, colors: Record<string, string>) =>
    list.map(({ key, d }) => <path key={key} d={d} fill={colors[key]} />);
  return (
    <svg width="0" height="0" className="absolute">
      {SPRITES.map(({ id, colors, paths: list }) => (
        <symbol key={id} id={id} viewBox={`0 0 ${PERSON_WIDTH} ${PERSON_HEIGHT}`}>
          {paths(list, colors)}
        </symbol>
      ))}
      <defs>
        {Object.entries(ART).map(([name, list]) => (
          <g key={name} id={`art-${name}`}>
            {paths(list, BAR_COLORS)}
          </g>
        ))}
      </defs>
    </svg>
  );
}

type At = { x?: number; y?: number; className?: string };

function Art({ name, ...at }: { name: ArtName } & At) {
  return <use href={`#art-${name}`} {...at} />;
}

type Who = [posse: number, member: number];

function Guest({ who: [p, m], facing = "front", x, y }: { who: Who; facing?: Facing; x: number; y: number }) {
  return (
    <use
      className="person"
      href={`#${spriteId(p, m, facing)}`}
      x={x}
      y={y}
      width={PERSON_WIDTH}
      height={PERSON_HEIGHT}
    />
  );
}

/** Someone on a stool, seen from behind. */
function Seated({ who, x, y }: { who: Who; x: number; y: number }) {
  return (
    <>
      <Guest who={who} facing="back" x={x} y={y} />
      <Art name="stool" x={x} y={y + 18} />
    </>
  );
}

function Scene({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  return (
    <svg
      className="scene"
      viewBox={`0 0 ${width} ${height}`}
      style={{ "--w": width, "--h": height } as React.CSSProperties}
      shapeRendering="crispEdges"
    >
      {children}
    </svg>
  );
}

// The bar -------------------------------------------------------------------

type Bay = { neon?: ArtName; flicker?: boolean; bartender?: number; bubble?: ArtName; patrons: [Who, number][] };

const BAYS: Bay[] = [
  // The fourth bay sits in the middle of the screen
  { neon: "pool8", bubble: "dots", patrons: [[[2, 1], 4], [[8, 0], 19], [[7, 2], 46]] },
  { bartender: 0, bubble: "ha", patrons: [[[4, 0], 1], [[4, 1], 17], [[9, 0], 47]] },
  { neon: "beer", patrons: [[[0, 0], 1], [[8, 1], 30], [[0, 1], 47]] },
  { bartender: 1, bubble: "dots", patrons: [[[1, 0], 1], [[1, 1], 17], [[7, 0], 45]] },
  { neon: "open", flicker: true, bubble: "shout", patrons: [[[3, 0], 1], [[3, 1], 17], [[3, 2], 34]] },
  { bartender: 2, bubble: "angry", patrons: [[[9, 1], 3], [[6, 1], 19], [[9, 2], 45]] },
  { neon: "cocktail", bubble: "heart", patrons: [[[8, 2], 2], [[1, 2], 24], [[0, 2], 41]] },
];
const BAY_COUNT = BAYS.length * 3; // wide enough for very large screens

function BarBay({ neon, flicker, bartender, bubble, patrons }: Bay) {
  return (
    <Scene width={BAY_WIDTH} height={BAY_HEIGHT}>
      <Art name="wall" />
      {neon ? (
        <Art name={neon} className={flicker ? "neon-flicker" : undefined} />
      ) : (
        <Art name="shelves" />
      )}
      {bartender !== undefined && <Guest who={[BARTENDERS, bartender]} x={13} y={9} />}
      <Art name="counter" />
      {patrons.map(([who, x]) => (
        <Seated key={x} who={who} x={x} y={31} />
      ))}
      {bubble && <Art name={bubble} x={patrons[1][1] + 8} y={23} className="bubble" />}
    </Scene>
  );
}

// Groups --------------------------------------------------------------------

function PoolGame() {
  return (
    <Scene width={GAME_WIDTH} height={ROW_HEIGHT}>
      <Guest who={[3, 1]} x={21} y={1} />
      <Guest who={[1, 1]} x={58} y={0} />
      <Art name="pool" />
      <Guest who={[0, 0]} x={0} y={24} />
      <Guest who={[7, 2]} x={76} y={19} />
      <Guest who={[9, 2]} facing="back" x={47} y={40} />
      <Art name="shout" x={72} y={2} className="bubble" />
    </Scene>
  );
}

function PokerGame() {
  return (
    <Scene width={GAME_WIDTH} height={ROW_HEIGHT}>
      <Guest who={[4, 1]} x={20} y={2} />
      <Guest who={[1, 2]} x={48} y={0} />
      <Guest who={[8, 0]} x={3} y={19} />
      <Guest who={[3, 0]} x={73} y={15} />
      <Art name="poker" />
      <Seated who={[7, 1]} x={21} y={37} />
      <Seated who={[0, 1]} x={51} y={39} />
      <Art name="dots" x={62} y={2} className="bubble" />
    </Scene>
  );
}

function Jukebox() {
  return (
    <Scene width={GROUP_WIDTH} height={ROW_HEIGHT}>
      <Art name="jukebox" />
      <Guest who={[1, 0]} facing="back" x={9} y={30} />
      <Guest who={[6, 2]} x={38} y={38} />
      <Art name="note" x={44} y={6} className="bubble" />
      <Art name="note" x={6} y={12} className="bubble" />
    </Scene>
  );
}

function Darts() {
  return (
    <Scene width={GROUP_WIDTH} height={ROW_HEIGHT}>
      <Art name="dartboard" />
      <Guest who={[9, 1]} x={42} y={12} />
      <Guest who={[6, 1]} x={30} y={36} />
      <Art name="dart" x={35} y={20} className="dart" />
    </Scene>
  );
}

function Brawl() {
  return (
    <Scene width={GROUP_WIDTH} height={ROW_HEIGHT}>
      <Art name="dust" />
      <g className="scuffle">
        <Guest who={[3, 2]} x={6} y={19} />
        <Guest who={[1, 1]} x={35} y={21} />
        <Art name="punch" />
      </g>
    </Scene>
  );
}

function ArmWrestling() {
  return (
    <Scene width={GROUP_WIDTH} height={ROW_HEIGHT}>
      <Guest who={[2, 2]} x={22} y={5} />
      <Guest who={[8, 2]} x={3} y={15} />
      <Guest who={[9, 2]} x={42} y={15} />
      <Art name="armwrestle" />
      <Art name="shout" x={38} y={3} className="bubble" />
    </Scene>
  );
}

/** Someone who should have gone home, asleep on the floor. */
function PassedOut() {
  return (
    <Scene width={GROUP_WIDTH} height={ROW_HEIGHT}>
      <Art name="puddle" x={34} y={42} />
      <g transform="translate(42 22) rotate(90)">
        <Guest who={[0, 0]} x={0} y={0} />
      </g>
      <Art name="broken" x={4} y={41} />
      <Art name="sleepy" x={42} y={16} className="bubble" />
    </Scene>
  );
}

type Place = { who: Who; x: number; y: number; back?: boolean };
type TableProps = {
  art: "snacks" | "pitcher" | "cards";
  behind: Place[];
  front: Place[];
  bubble?: ArtName;
  bubbleAt?: [number, number];
};

function Table({ art, behind, front, bubble, bubbleAt = [46, 7] }: TableProps) {
  return (
    <Scene width={GROUP_WIDTH} height={ROW_HEIGHT}>
      {behind.map(({ who, x, y }) => (
        <Guest key={x} who={who} x={x} y={y} />
      ))}
      <Art name={art} />
      {front.map(({ who, x, y }) => (
        <Seated key={x} who={who} x={x} y={y} />
      ))}
      {bubble && <Art name={bubble} x={bubbleAt[0]} y={bubbleAt[1]} className="bubble" />}
    </Scene>
  );
}

/** People on their feet, with a drink if `mug` is set. */
function Standing({ people, mugs = [], bubble, bubbleAt = [0, 0] }: { people: Place[]; mugs?: [number, number][]; bubble?: ArtName; bubbleAt?: [number, number] }) {
  return (
    <Scene width={GROUP_WIDTH} height={ROW_HEIGHT}>
      {people.map(({ who, x, y, back }) => (
        <Guest key={x} who={who} x={x} y={y} facing={back ? "back" : "front"} />
      ))}
      {mugs.map(([x, y]) => (
        <Art key={x} name="mug" x={x} y={y} />
      ))}
      {bubble && <Art name={bubble} x={bubbleAt[0]} y={bubbleAt[1]} className="bubble" />}
    </Scene>
  );
}

const GROUPS = {
  pool: <PoolGame />,
  poker: <PokerGame />,
  jukebox: <Jukebox />,
  // A full table, one friend mid-joke
  jokers: (
    <Table art="snacks" bubble="ha" behind={[{ who: [4, 0], x: 11, y: 11 }, { who: [4, 1], x: 33, y: 8 }]} front={[{ who: [4, 2], x: 8, y: 34 }, { who: [3, 2], x: 35, y: 38 }]} />
  ),
  // Three sharing a pitcher, all squeezed to one side
  pitcher: (
    <Table art="pitcher" bubble="dots" bubbleAt={[1, 6]} behind={[{ who: [6, 0], x: 13, y: 9 }, { who: [6, 1], x: 28, y: 7 }]} front={[{ who: [6, 2], x: 38, y: 35 }]} />
  ),
  // A date
  date: (
    <Table art="cards" bubble="heart" bubbleAt={[30, 4]} behind={[{ who: [0, 2], x: 18, y: 8 }]} front={[{ who: [9, 1], x: 32, y: 37 }]} />
  ),
  // Family out together
  family: (
    <Table art="pitcher" bubble="ha" bubbleAt={[47, 10]} behind={[{ who: [2, 0], x: 8, y: 12 }, { who: [2, 2], x: 24, y: 7 }, { who: [2, 1], x: 39, y: 13 }]} front={[]} />
  ),
  // Someone waiting on friends
  waiting: <Table art="snacks" behind={[{ who: [8, 2], x: 30, y: 9 }]} front={[]} />,
  // Catching up, standing in a loose huddle
  huddle: (
    <Standing people={[{ who: [7, 0], x: 6, y: 12 }, { who: [7, 2], x: 25, y: 8 }, { who: [7, 1], x: 17, y: 30, back: true }]} mugs={[[38, 22]]} bubble="dots" bubbleAt={[39, 6]} />
  ),
  // Two talking
  chat: (
    <Standing people={[{ who: [9, 0], x: 14, y: 16 }, { who: [9, 2], x: 33, y: 20 }]} mugs={[[27, 31], [46, 34]]} bubble="shout" bubbleAt={[46, 13]} />
  ),
  // About to become the other fight
  argument: (
    <Standing people={[{ who: [7, 1], x: 8, y: 18 }, { who: [4, 2], x: 34, y: 16 }]} bubble="angry" bubbleAt={[22, 8]} />
  ),
  // Watching the fight
  crowd: (
    <Standing people={[{ who: [1, 2], x: 4, y: 10 }, { who: [6, 2], x: 22, y: 8 }, { who: [0, 2], x: 40, y: 14 }]} mugs={[[19, 24]]} bubble="shout" bubbleAt={[46, 2]} />
  ),
  darts: <Darts />,
  brawl: <Brawl />,
  armwrestling: <ArmWrestling />,
  passedout: <PassedOut />,
  // Wandering over with a drink
  loner: <Standing people={[{ who: [8, 0], x: 22, y: 20 }]} mugs={[[35, 34]]} />,
  walker: <Standing people={[{ who: [8, 1], x: 18, y: 18, back: true }]} mugs={[[14, 32]]} />,
  // Dancing
  dancers: (
    <Standing people={[{ who: [9, 1], x: 8, y: 22 }, { who: [4, 1], x: 30, y: 14 }]} bubble="note" bubbleAt={[26, 4]} />
  ),
};

const LITTER: ArtName[] = ["litter0", "litter1", "litter2"];

/** x: art pixels outward from the form. y: art pixels down from the bar. */
type Spot = [group: keyof typeof GROUPS, x: number, y: number];
/** litter is drawn under the groups. */
type Layout = { left: Spot[]; right: Spot[]; litter: [x: number, y: number][] };

const WIDE: Layout = {
  left: [
    ["darts", 32, -2], ["jokers", 80, -5], ["argument", 40, 47],
    ["armwrestling", 98, 50], ["pool", 25, 92], ["huddle", 117, 116],
    ["jukebox", 140, -2], ["dancers", 188, 18], ["date", 152, 60],
    ["pitcher", 204, 82], ["family", 170, 126], ["waiting", 62, 158],
    ["chat", 8, 164], ["passedout", 112, 174], ["crowd", 198, 186],
  ],
  right: [
    ["poker", 40, 6], ["loner", -16, 116], ["pitcher", 24, 88],
    ["brawl", 82, 70], ["crowd", 132, 74], ["family", 74, 120],
    ["waiting", 134, 14], ["passedout", 128, 120], ["walker", 102, 168],
    ["huddle", 26, 160], ["date", 190, -4], ["dancers", 188, 52],
    ["chat", 184, 110], ["jokers", 140, 168], ["armwrestling", 196, 156],
  ],
  litter: [[66, 34], [20, 150], [110, 92], [58, 140], [146, 36], [168, 100], [12, 190], [120, 198], [210, 150], [84, 204]],
};
const MEDIUM: Layout = {
  left: [
    ["jokers", 37, 2], ["darts", 88, -2], ["argument", 40, 58],
    ["armwrestling", 98, 62], ["pitcher", 46, 114], ["chat", 100, 128],
    ["walker", 6, 176], ["pool", 1, 222], ["passedout", -24, 284],
    ["waiting", 48, 296], ["crowd", -70, 306],
  ],
  right: [
    ["huddle", 38, 4], ["jukebox", 94, 2], ["family", 40, 64],
    ["date", 96, 74], ["crowd", 42, 116], ["brawl", 4, 152],
    ["jokers", 92, 144], ["poker", 0, 214], ["loner", 72, 190],
    ["dancers", 34, 284], ["chat", -24, 318],
  ],
  litter: [[30, 46], [44, 100], [4, 206], [70, 250], [-40, 296], [60, 150]],
};
/** Extra groups above the title, for screens tall enough to have room. */
const WIDE_TALL: Layout = {
  left: [["chat", -50, 2]],
  right: [["dancers", -22, 12]],
  litter: [[-40, 22]],
};
const MEDIUM_TALL: Layout = {
  left: [["chat", -42, 4]],
  right: [["dancers", -46, 12]],
  litter: [[-34, 14]],
};
const SMALL: Layout = {
  left: [
    ["walker", -14, -4], ["jokers", -7, 36], ["loner", -20, 100],
    ["argument", -11, 134], ["date", -11, 190], ["waiting", -14, 246],
  ],
  right: [
    ["chat", -5, 2], ["family", -5, 48], ["crowd", -3, 112],
    ["brawl", -3, 152], ["pitcher", -7, 208], ["loner", -19, 262],
  ],
  litter: [[-18, 60], [-16, 150], [-18, 236], [-30, 284]],
};
/** Below the form on small screens. y counts from near the bottom. */
const SMALL_BOTTOM: Layout = {
  left: [["pool", -70, 0]],
  right: [["poker", -62, 13]],
  litter: [[-90, 4]],
};

/** The same spots on both sides, nudged so the two don't mirror each other. */
function Litter({ spots, nudge }: { spots: Layout["litter"]; nudge: number }) {
  return spots.map(([x, y], i) => (
    <div
      key={i}
      className="group"
      style={{ "--x": x + nudge, "--y": y + nudge * 2 } as React.CSSProperties}
    >
      <Scene width={GROUP_WIDTH} height={ROW_HEIGHT}>
        <Art name={LITTER[(i + nudge) % LITTER.length]} />
      </Scene>
    </div>
  ));
}

function Room({ size, layout }: { size: string; layout: Layout }) {
  return (["left", "right"] as const).map((side) => (
    <div key={side} className={`room room-${side} room-${size}`}>
      <Litter spots={layout.litter} nudge={side === "left" ? 0 : 7} />
      {layout[side].map(([group, x, y], i) => (
        <div
          key={i}
          className="group"
          style={{ "--x": x, "--y": y } as React.CSSProperties}
        >
          {GROUPS[group]}
        </div>
      ))}
    </div>
  ));
}

export default function DiveBar() {
  return (
    <div aria-hidden="true">
      <SpriteSheet />
      <div
        className="floor"
        style={{
          backgroundImage: FLOOR,
          backgroundSize: `calc(${FLOOR_SIZE} * var(--px))`,
        }}
      />
      <Room size="wide" layout={WIDE} />
      <Room size="wide room-tall" layout={WIDE_TALL} />
      <Room size="medium" layout={MEDIUM} />
      <Room size="medium room-tall" layout={MEDIUM_TALL} />
      <Room size="small" layout={SMALL} />
      <Room size="small room-bottom" layout={SMALL_BOTTOM} />
      <div className="bar">
        {Array.from({ length: BAY_COUNT }, (_, i) => (
          <BarBay key={i} {...BAYS[i % BAYS.length]} />
        ))}
      </div>
    </div>
  );
}
