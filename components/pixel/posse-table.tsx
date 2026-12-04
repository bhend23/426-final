/**
 * The home page scene: your seat at the table the login screen zooms in on.
 * Same friends and a few more, drawn close up, with the bar out of focus.
 */
import { BAY_WIDTH, brickDataUri, SIGN_HEIGHT, type ArtName } from "./bar-art";
import { POSSES } from "./people";
import { gridToPaths } from "./pixel-art";
import { Art, Scene, SpriteSheet, type Who } from "./sprites";
import {
  BEER_HEIGHT,
  BEER_WIDTH,
  BOTTLES_HEIGHT,
  BOTTLES_WIDTH,
  BUBBLE_HEIGHT,
  BUBBLE_WIDTH,
  CARDS_HEIGHT,
  CARDS_WIDTH,
  closeUpColors,
  drawFriend,
  drawTalking,
  FRIEND_HEIGHT,
  FRIEND_WIDTH,
  TABLE_ART,
  TABLE_COLORS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  WALLET_HEIGHT,
  WALLET_WIDTH,
} from "./table-art";

const BRICK = brickDataUri();
const TALKING = gridToPaths(drawTalking());

/** x: art pixels from the middle of the screen. y: from the table's far edge. */
type Spot = { x: number; y: number };

/**
 * x is the middle of each friend here. The ones nearer you come later, so they
 * overlap the ones further away.
 */
const FRIENDS: (Spot & { who: Who })[] = [
  // The "pitcher" table in dive-bar.tsx
  { who: [6, 1], x: 1, y: -53 },
  { who: [6, 0], x: -41, y: -48 },
  { who: [6, 2], x: 43, y: -46 },
  // Friends who pulled up a chair
  { who: [4, 0], x: -82, y: -35 },
  { who: [3, 1], x: 87, y: -31 },
  { who: [7, 0], x: -121, y: -5 },
  { who: [9, 1], x: 127, y: -10 },
];
// Whose turn it is to talk, so neighbors don't all talk at once
const TURNS = [0, 3, 5, 1, 2, 4, 6];

// On the wall behind them
type Sign = Spot & { name: ArtName; flicker?: boolean };
// Leaving home zooms in on one of these (see zoom.ts)
const SIGNS: Sign[] = [
  { name: "open", x: -32, y: -77, flicker: true },
  { name: "beer", x: -112, y: -76 },
  { name: "cocktail", x: 72, y: -76 },
  { name: "pool8", x: 152, y: -78 },
];
const at = ({ x, y }: Spot) => ({ "--x": x, "--y": y }) as React.CSSProperties;

function Drawing({ name, width, height }: { name: keyof typeof TABLE_ART; width: number; height: number }) {
  return (
    <Scene width={width} height={height}>
      {TABLE_ART[name].map(({ key, d }) => (
        <path key={key} d={d} fill={TABLE_COLORS[key]} />
      ))}
    </Scene>
  );
}

function WallSign({ name, flicker, ...spot }: Sign) {
  return (
    <div className="prop sign" data-sign={name} style={at(spot)}>
      <Scene width={BAY_WIDTH} height={SIGN_HEIGHT}>
        <Art name={name} className={flicker ? "neon-flicker" : undefined} />
      </Scene>
    </div>
  );
}

function Friend({ who: [p, m] }: { who: Who }) {
  const person = POSSES[p][m];
  const colors = closeUpColors(person);
  return (
    <Scene width={FRIEND_WIDTH} height={FRIEND_HEIGHT}>
      {gridToPaths(drawFriend(person)).map(({ key, d }) => (
        <path key={key} d={d} fill={colors[key]} />
      ))}
      <g className="talking">
        {TALKING.map(({ key, d }) => (
          <path key={key} d={d} fill={colors[key]} />
        ))}
      </g>
    </Scene>
  );
}

export function Beer() {
  return <Drawing name="beer" width={BEER_WIDTH} height={BEER_HEIGHT} />;
}

export function Bottles() {
  return <Drawing name="bottles" width={BOTTLES_WIDTH} height={BOTTLES_HEIGHT} />;
}

export function Cards() {
  return <Drawing name="cards" width={CARDS_WIDTH} height={CARDS_HEIGHT} />;
}

export function Wallet() {
  return <Drawing name="wallet" width={WALLET_WIDTH} height={WALLET_HEIGHT} />;
}

export default function PosseTable() {
  return (
    <div aria-hidden="true">
      <SpriteSheet people={false} />
      <div className="backdrop">
        <div className="brick" style={{ backgroundImage: BRICK }} />
      </div>
      {SIGNS.map((sign) => (
        <WallSign key={sign.name} {...sign} />
      ))}
      {FRIENDS.map(({ who, x, y }, i) => (
        <div
          key={x}
          className="prop friend"
          style={{ ...at({ x, y }), "--turn": TURNS[i] } as React.CSSProperties}
        >
          <Friend who={who} />
        </div>
      ))}
      <div className="prop" style={at({ x: -TABLE_WIDTH / 2, y: 0 })}>
        <Drawing name="table" width={TABLE_WIDTH} height={TABLE_HEIGHT} />
      </div>
      <div className="prop bubble" style={at({ x: -62, y: -63 })}>
        <Drawing name="dots" width={BUBBLE_WIDTH} height={BUBBLE_HEIGHT} />
      </div>
      <div className="prop bubble bubble-late" style={at({ x: 42, y: -62 })}>
        <Drawing name="laugh" width={BUBBLE_WIDTH} height={BUBBLE_HEIGHT} />
      </div>
      <div className="cover" />
    </div>
  );
}
