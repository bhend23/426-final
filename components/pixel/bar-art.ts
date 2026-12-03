/** Drawings for the dive bar: wall, neon, furniture. People are separate. */
import { gridToPaths, type Grid } from "./pixel-art";

export const BAR_COLORS: Record<string, string> = {
  o: "#070b1a", w: "#ffffff", k: "#1b1424",
  // Wood, darkest to lightest
  0: "#231318", 1: "#2d1a1c", 2: "#352020", 3: "#422826",
  4: "#5a3322", 5: "#7c4a2a", 6: "#a0673a", 7: "#c98f55",
  // Brick wall
  8: "#1a1531", 9: "#241d42",
  // Felt
  f: "#1f7a5a", F: "#2a9970", v: "#7c2440", V: "#9a3153",
  // Neon tubes and their halos
  p: "#ff6fb5", P: "#6b2a5c", c: "#6cc4ff", C: "#23507f",
  y: "#ffc94a", Y: "#6e4a2a", g: "#6ff0a0", G: "#1f6350",
  r: "#ff6a55", R: "#722c38",
  // Bits and pieces. n and m are skin
  n: "#ffd9b8", m: "#d1935f",
  a: "#f0a53c", A: "#c67a22", s: "#9aa3bd", S: "#5b6480", b: "#4b9cd3", e: "#5fae4f",
};

export type Paths = ReturnType<typeof gridToPaths>;

export function blank(width: number, height: number, key = "."): Grid {
  return Array.from({ length: height }, () => Array<string>(width).fill(key));
}

export function fill(grid: Grid, x: number, y: number, w: number, h: number, key: string) {
  for (let j = y; j < y + h; j += 1)
    for (let i = x; i < x + w; i += 1) if (grid[j]?.[i]) grid[j][i] = key;
}

export function stamp(grid: Grid, x: number, y: number, rows: string[]) {
  rows.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (key !== "." && grid[y + j]?.[x + i]) grid[y + j][x + i] = key;
    }),
  );
}

/** A filled ellipse with an outline. */
export function disc(grid: Grid, cx: number, cy: number, rx: number, ry: number, key: string) {
  for (let y = 0; y < grid.length; y += 1)
    for (let x = 0; x < grid[y].length; x += 1)
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) grid[y][x] = key;
}

/** Small seeded generator, so server renders always match. */
function randomizer(seed: number) {
  let state = seed;
  return (max: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * max);
  };
}

// Floor ---------------------------------------------------------------------

export const FLOOR_SIZE = 96;

/** Wooden planks that repeat seamlessly. */
function drawFloor(): Grid {
  const random = randomizer(426);
  const grid = blank(FLOOR_SIZE, FLOOR_SIZE, "1");
  for (let row = 0; row < FLOOR_SIZE / 8; row += 1) {
    const y = row * 8;
    const seam = (row * 37) % FLOOR_SIZE;
    fill(grid, 0, y, FLOOR_SIZE, 8, row % 3 === 1 ? "2" : "1");
    fill(grid, 0, y + 7, FLOOR_SIZE, 1, "0");
    fill(grid, seam, y, 1, 8, "0");
    for (let i = 0; i < 5; i += 1) {
      fill(grid, random(FLOOR_SIZE - 10), y + 1 + random(5), 3 + random(7), 1, random(3) ? "2" : "3");
    }
  }
  return grid;
}

/** A drawing as a repeating CSS background. */
export function tile(grid: Grid, colors = BAR_COLORS) {
  const paths = gridToPaths(grid)
    .map(({ key, d }) => `<path fill="${colors[key]}" d="${d}"/>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${grid[0].length}" height="${grid.length}" shape-rendering="crispEdges">${paths}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const floorDataUri = () => tile(drawFloor());

/** Brick that repeats every 8x8. */
export const brickDataUri = () =>
  tile([
    "99998999", "99998999", "99998999", "88888888",
    "89999999", "89999999", "89999999", "88888888",
  ].map((row) => [...row]));

// The bar along the top ------------------------------------------------------

export const BAY_WIDTH = 64;
export const BAY_HEIGHT = 58;
export const SIGN_HEIGHT = 24; // how far down the wall signs reach
const COUNTER_Y = 27;

const MUG = [".www...", "owwwoo.", "oaawo.o", "oaAaoo.", "oaAao..", ".ooo..."];
const COCKTAIL = ["ooooooo", "opppppo", ".opppo.", "..opo..", "...o...", "..ooo.."];
const SHOT = ["ooo", "oao", "oao", "ooo"];

/** Brick wall, drawn behind everything in a bay. */
function drawWall(): Grid {
  const grid = blank(BAY_WIDTH, BAY_HEIGHT);
  fill(grid, 0, 0, BAY_WIDTH, COUNTER_Y, "9");
  for (let row = 0; row * 4 < COUNTER_Y; row += 1) {
    fill(grid, 0, row * 4 + 3, BAY_WIDTH, 1, "8");
    for (let x = row % 2 ? 0 : 4; x < BAY_WIDTH; x += 8) fill(grid, x, row * 4, 1, 4, "8");
  }
  fill(grid, 0, 0, BAY_WIDTH, 1, "o");
  return grid;
}

/** Two shelves of bottles. */
function drawShelves(): Grid {
  const random = randomizer(7);
  const grid = blank(BAY_WIDTH, BAY_HEIGHT);
  for (const y of [12, 24]) {
    for (let x = 4; x < BAY_WIDTH - 6; x += 5) {
      const color = "eaprbcgy"[random(8)];
      const tall = 6 + random(3);
      fill(grid, x, y - tall + 3, 4, tall - 3, "o");
      fill(grid, x + 1, y - tall + 3, 2, tall - 3, color);
      fill(grid, x + 1, y - tall, 2, 3, color);
      fill(grid, x + 1, y - 2, 2, 1, "w");
    }
    fill(grid, 2, y, BAY_WIDTH - 4, 1, "6");
    fill(grid, 2, y + 1, BAY_WIDTH - 4, 1, "4");
  }
  return grid;
}

/** The counter, drawn in front of bartenders and behind patrons. */
function drawCounter(): Grid {
  const grid = blank(BAY_WIDTH, BAY_HEIGHT);
  fill(grid, 0, COUNTER_Y, BAY_WIDTH, 1, "o");
  fill(grid, 0, COUNTER_Y + 1, BAY_WIDTH, 1, "7");
  fill(grid, 0, COUNTER_Y + 2, BAY_WIDTH, 4, "6");
  fill(grid, 0, COUNTER_Y + 6, BAY_WIDTH, 1, "5");
  fill(grid, 0, COUNTER_Y + 7, BAY_WIDTH, 13, "4");
  for (let x = 2; x < BAY_WIDTH; x += 16) {
    fill(grid, x, COUNTER_Y + 9, 12, 9, "3");
    fill(grid, x, COUNTER_Y + 9, 12, 1, "0");
  }
  fill(grid, 0, COUNTER_Y + 20, BAY_WIDTH, 1, "o");
  stamp(grid, 5, COUNTER_Y - 2, MUG);
  stamp(grid, 29, COUNTER_Y - 2, COCKTAIL);
  stamp(grid, 43, COUNTER_Y, SHOT);
  stamp(grid, 52, COUNTER_Y - 2, MUG);
  return grid;
}

/** A bar stool, drawn over a seated patron's legs. 16x8. */
const STOOL = [
  "...oooooooooo...",
  "..orrrrrrrrrro..",
  "..oRRRRRRRRRRo..",
  "...oooooooooo...",
  ".......ss.......",
  ".......ss.......",
  ".....osSSso.....",
  "....oooooooo....",
];

// Neon ----------------------------------------------------------------------

const FONT: Record<string, string[]> = {
  B: ["###.", "#..#", "###.", "#..#", "#..#", "###."],
  C: [".###", "#...", "#...", "#...", "#...", ".###"],
  D: ["###.", "#..#", "#..#", "#..#", "#..#", "###."],
  E: ["####", "#...", "###.", "#...", "#...", "####"],
  I: ["#", "#", "#", "#", "#", "#"],
  L: ["#...", "#...", "#...", "#...", "#...", "####"],
  N: ["#..#", "##.#", "#.##", "#..#", "#..#", "#..#"],
  O: [".##.", "#..#", "#..#", "#..#", "#..#", ".##."],
  P: ["###.", "#..#", "#..#", "###.", "#...", "#..."],
  R: ["###.", "#..#", "#..#", "###.", "#.#.", "#..#"],
  V: ["#..#", "#..#", "#..#", "#..#", ".##.", ".##."],
};

function letter(grid: Grid, text: string, x: number, y: number, key: string) {
  for (const c of text) {
    stamp(grid, x, y, FONT[c].map((row) => row.replaceAll("#", key)));
    x += FONT[c][0].length + 2;
  }
}

/** Adds a dim halo: solid next to the tube, dithered one pixel further out. */
function withHalo(grid: Grid): Grid {
  const result = grid.map((row) => [...row]);
  const tubes = "pcygr";
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[y].length; x += 1) {
      if (grid[y][x] !== ".") continue;
      for (const distance of [1, 2]) {
        if (distance === 2 && (x + y) % 2) break;
        const near = [];
        for (let j = -distance; j <= distance; j += 1)
          for (let i = -distance; i <= distance; i += 1) near.push(grid[y + j]?.[x + i]);
        const tube = near.find((key) => key && tubes.includes(key));
        if (tube) {
          result[y][x] = tube.toUpperCase();
          break;
        }
      }
    }
  }
  return result;
}

function frame(grid: Grid, x: number, y: number, w: number, h: number, key: string) {
  fill(grid, x + 1, y, w - 2, 1, key);
  fill(grid, x + 1, y + h - 1, w - 2, 1, key);
  fill(grid, x, y + 1, 1, h - 2, key);
  fill(grid, x + w - 1, y + 1, 1, h - 2, key);
}

/** A sign of one drawing, with room around it for the halo. */
export function neonGrid(width: number, height: number, x: number, y: number, rows: string[]): Grid {
  const grid = blank(width, height);
  stamp(grid, x, y, rows);
  return withHalo(grid);
}

function drawNeon(kind: "beer" | "open" | "pool" | "cocktail"): Grid {
  const grid = blank(BAY_WIDTH, COUNTER_Y);
  if (kind === "beer") {
    stamp(grid, 9, 4, [
      ".www.www....", "wwwwwwwww...", "yyyyyyyyy...", "y.y.y.y.yyy.", "y.y.y.y.y..y",
      "y.y.y.y.y..y", "y.y.y.y.y..y", "y.y.y.y.yyy.", "y.y.y.y.y...", "yyyyyyyyy...",
    ]);
    letter(grid, "COLD", 27, 3, "r");
    letter(grid, "BEER", 27, 12, "y");
  }
  if (kind === "open") {
    frame(grid, 13, 3, 38, 16, "c");
    letter(grid, "OPEN", 21, 8, "p");
  }
  if (kind === "pool") {
    stamp(grid, 6, 4, [
      "...cccccc...", ".cc......cc.", ".c..pppp..c.", "c..p....p..c", "c..p....p..c", "c...pppp...c",
      "c..p....p..c", "c..p....p..c", ".c..pppp..c.", ".cc......cc.", "...cccccc...",
    ]);
    letter(grid, "POOL", 27, 6, "g");
    fill(grid, 27, 15, 28, 1, "y");
  }
  if (kind === "cocktail") {
    stamp(grid, 7, 3, [
      "............r", "...........r.", "g.........g..", "ggggggggggg..", ".g..pp...g...", "..g.pp..g....",
      "...g...g.....", "....g.g......", ".....g.......", ".....g.......", ".....g.......", "..ggggggg....",
    ]);
    letter(grid, "COLD", 29, 3, "c");
    letter(grid, "ONE", 31, 12, "p");
  }
  return withHalo(grid);
}

// Furniture on the floor ------------------------------------------------------

export const GAME_WIDTH = 92;
export const GROUP_WIDTH = 60;
export const ROW_HEIGHT = 64;

function drawPool(): Grid {
  const grid = blank(GAME_WIDTH, ROW_HEIGHT);
  // Legs, rails, felt, pockets
  for (const x of [16, 70]) fill(grid, x, 50, 6, 7, "o");
  fill(grid, 11, 18, 70, 34, "o");
  fill(grid, 12, 19, 68, 28, "5");
  fill(grid, 12, 19, 68, 1, "7");
  fill(grid, 12, 47, 68, 4, "4");
  fill(grid, 15, 22, 62, 22, "f");
  fill(grid, 15, 22, 62, 2, "F");
  for (const x of [14, 44, 75]) for (const y of [21, 42]) fill(grid, x, y, 3, 3, "o");
  // Racked balls, a cue ball, and strays
  const ball = (x: number, y: number, key: string) => {
    fill(grid, x, y, 3, 3, key);
    fill(grid, x, y, 1, 1, "w");
    fill(grid, x, y + 3, 3, 1, "G");
  };
  ball(56, 32, "y");
  ball(60, 30, "r"); ball(60, 34, "b");
  ball(64, 28, "p"); ball(64, 32, "o"); ball(64, 36, "e");
  ball(30, 32, "w"); ball(47, 26, "a"); ball(39, 38, "r");
  // A cue lining up the shot
  fill(grid, 4, 33, 24, 1, "7");
  fill(grid, 4, 34, 9, 1, "4");
  return grid;
}

function drawPoker(): Grid {
  const grid = blank(GAME_WIDTH, ROW_HEIGHT);
  fill(grid, 41, 48, 10, 8, "o");
  disc(grid, 46, 35, 34, 18, "o");
  disc(grid, 46, 34, 33, 16.5, "4");
  disc(grid, 46, 33, 33, 15.5, "5");
  disc(grid, 46, 33, 29, 12.5, "v");
  disc(grid, 46, 32, 27, 10.5, "V");
  // Five cards on the table
  ["r", "o", "r", "r", "o"].forEach((suit, i) => {
    const x = 31 + i * 6;
    fill(grid, x, 29, 5, 7, "w");
    fill(grid, x + 2, 31, 1, 3, suit);
    fill(grid, x + 1, 32, 3, 1, suit);
  });
  // Chips, and everyone's hidden cards
  const chips = (x: number, y: number, key: string) => {
    fill(grid, x, y, 4, 5, "o");
    for (let i = 0; i < 4; i += 1) fill(grid, x, y + i, 4, 1, i % 2 ? "w" : key);
  };
  chips(23, 28, "b"); chips(27, 30, "r"); chips(64, 28, "e"); chips(44, 38, "y"); chips(49, 38, "b");
  for (const [x, y] of [[30, 23], [56, 23], [20, 35], [66, 35], [33, 39], [58, 39]]) {
    fill(grid, x, y, 5, 3, "b");
    fill(grid, x + 1, y + 1, 3, 1, "w");
  }
  stamp(grid, 43, 20, MUG);
  return grid;
}

/** Round tables, each left in a different state by the people at it. */
function drawTable(kind: "snacks" | "pitcher" | "cards" | "bare"): Grid {
  const grid = blank(GROUP_WIDTH, ROW_HEIGHT);
  fill(grid, 27, 44, 6, 8, "o");
  fill(grid, 22, 51, 16, 2, "o");
  disc(grid, 30, 38, 20, 11, "o");
  disc(grid, 30, 37, 19, 9.5, "4");
  disc(grid, 30, 36, 19, 8.5, "6");
  disc(grid, 30, 35.5, 17, 7, "5");
  if (kind === "snacks") {
    stamp(grid, 17, 32, MUG);
    stamp(grid, 38, 29, MUG);
    stamp(grid, 26, 34, [".oooooo.", "oyyaYyyo", "oooooooo", ".oRRRRo.", "..oooo.."]);
  }
  if (kind === "pitcher") {
    stamp(grid, 25, 27, [".wwwwww..", "owwwwwwoo", "oaaaaao.o", "oaAaaao.o", "oaAaaaoo.", "oaAaaao..", "oaAaaao..", ".ooooo..."]);
    stamp(grid, 15, 35, SHOT);
    stamp(grid, 36, 34, MUG);
    stamp(grid, 43, 33, SHOT);
  }
  if (kind === "cards") {
    stamp(grid, 40, 31, COCKTAIL);
    stamp(grid, 16, 30, MUG);
    for (const [x, y, suit] of [[24, 33, "r"], [30, 31, "o"], [33, 36, "r"]] as const) {
      fill(grid, x, y, 5, 6, "w");
      fill(grid, x + 2, y + 2, 1, 2, suit);
    }
  }
  return grid;
}

/** A jukebox with two people listening to it. */
function drawJukebox(): Grid {
  const grid = blank(GROUP_WIDTH, ROW_HEIGHT);
  stamp(grid, 19, 8, [
    ".....oooooooooooo.....",
    "...ooppppppppppppoo...",
    "..oppyyyyyyyyyyyyppo..",
    ".oppyycccccccccccyppo.",
    ".opyccccccccccccccypo.",
    "oppycckkkkkkkkkkccyppo",
    "oppyckkwwkkkkwwkkcyppo",
    "oppyckwkkwkkwkkwkcyppo",
    "oppyckkwwkkkkwwkkcyppo",
    "oppycckkkkkkkkkkccyppo",
    "oppyyyyyyyyyyyyyyyyppo",
    "opp5555555555555555ppo",
    "opp5ogorobogorobo55ppo",
    "opp5555555555555555ppo",
    "oppk4k4k4k4k4k4k4kkppo",
    "oppkk4k4k4k4k4k4k4kppo",
    "oppk4k4k4k4k4k4k4kkppo",
    "oppkk4k4k4k4k4k4k4kppo",
    "oppk4k4k4k4k4k4k4kkppo",
    "oppkkkkkkkkkkkkkkkkppo",
    "oyyyyyyyyyyyyyyyyyyyyo",
    "oooooooooooooooooooooo",
    "..ooo............ooo..",
  ]);
  return grid;
}

/** A dartboard on a freestanding wooden panel. */
function drawDartboard(): Grid {
  const grid = blank(GROUP_WIDTH, ROW_HEIGHT);
  fill(grid, 5, 4, 26, 34, "o");
  fill(grid, 6, 5, 24, 30, "4");
  fill(grid, 6, 5, 24, 1, "6");
  for (const x of [13, 21]) fill(grid, x, 6, 1, 29, "3");
  for (const x of [7, 26]) fill(grid, x, 36, 3, 5, "o");
  const rings: [number, string][] = [[10.5, "o"], [9.5, "r"], [8, "w"], [6.5, "k"], [4.5, "e"], [3, "w"], [1.5, "r"]];
  for (const [r, key] of rings) disc(grid, 18, 18, r, r, key);
  // Darts already thrown, one badly
  for (const [x, y] of [[19, 15], [14, 21], [26, 30]]) {
    fill(grid, x, y, 3, 1, "s");
    fill(grid, x + 3, y - 1, 2, 3, "b");
  }
  return grid;
}

const DART = [".....b", "ssssbb", ".....b"];

/** Dust kicked up around two fighters, drawn behind them. */
function drawDust(): Grid {
  const grid = blank(GROUP_WIDTH, ROW_HEIGHT);
  const puffs: [number, number, number][] = [[7, 49, 3], [13, 50, 4], [29, 51, 3], [34, 50, 4], [49, 50, 4], [55, 49, 3]];
  for (const [x, y, r] of puffs) disc(grid, x, y, r, r - 1, "S");
  for (const [x, y, r] of puffs) disc(grid, x, y - 1, r - 2, r - 3, "s");
  return grid;
}

/** The punch itself, drawn in front of the fighters. */
function drawPunch(): Grid {
  const grid = blank(GROUP_WIDTH, ROW_HEIGHT);
  // Impact
  stamp(grid, 30, 21, [
    "......y......",
    "y.....yy....y",
    ".yy..yyy..yy.",
    "..yyyYYYyyy..",
    "...yYYwYYy...",
    "yyyyYwwwYyyyy",
    "..yyYYwYYyy..",
    "...yyYYYyy...",
    "..yy.yyy.yy..",
    ".y....y....y.",
    "......y......",
  ]);
  // Arm and fist
  stamp(grid, 18, 26, [
    "............oooo",
    "...........onnno",
    "........ooonnnno",
    ".....ooobbonnno.",
    "..ooobbbbbboo...",
    "obbbbbbboo......",
    "obbbboo.........",
    ".oooo...........",
  ]);
  stamp(grid, 5, 8, ["..y..", "..y..", "yyyyy", ".yyy.", ".y.y."]);
  stamp(grid, 52, 5, ["..y..", "..y..", "yyyyy", ".yyy.", ".y.y."]);
  return grid;
}

/** Two arms locked across a table. */
function drawArmWrestle(): Grid {
  const grid = drawTable("bare");
  stamp(grid, 16, 24, [
    "............oooo............",
    "...........onnmmo...........",
    "...........onnmmo...........",
    "..........onnnmmmo..........",
    ".......ooonnnoommmooo.......",
    "oooooooeennno..ommmppooooooo",
    "oeeeeeeeeooo....oooppppppppo",
    ".ooooooooo........ooooooooo.",
  ]);
  stamp(grid, 12, 36, SHOT);
  return grid;
}

const CAN = [".ooooo.", "obbwbbo", "obbwbbs", ".ooooo."];
const BROKEN = ["ooo......", "oeeoo....", "oeeeeoo..", ".ooeeeeoe", "..oeeo...", "e..oo..e."];
const NAPKIN = [".ww..", "wwsw.", ".wwww", "..ws."];
const CUP = ["..ooo..", ".orrwo.", "orrrwo.", ".orrwo.", "..ooo.."];
const BUTT = ["wwa"];
const SHELLS = ["7..6.", "..7..", ".6..7", "7...."];
const PUDDLE = ["....AAAAAA.....", "..AAaaaaaAAA...", ".AaaaaYaaaaaAA.", "AAaaaaaaaaaaaA.", "..AAaaaaaAAA.AA", ".....AAA......."];
const PIZZA_BOX = ["ooooooooooooo", "o77777777777o", "o7rrr7777yy7o", "o77r77777y77o", "o77777777777o", "o77777777777o", "ooooooooooooo"];
const CHIP_BAG = [".ooooo.", "oyyyyyo", "oyrryyo", "oyyrryo", "oyyyyyo", ".oo.oo."];

/** Patches of mess on the floor. */
function drawLitter(kind: 0 | 1 | 2): Grid {
  const grid = blank(GROUP_WIDTH, ROW_HEIGHT);
  const mess: [number, number, string[]][][] = [
    [[4, 8, CAN], [24, 3, NAPKIN], [42, 14, SHELLS], [10, 30, BUTT], [30, 34, BROKEN], [50, 44, BUTT], [6, 52, SHELLS], [36, 56, CUP]],
    [[8, 4, SHELLS], [34, 8, PUDDLE], [28, 12, CUP], [4, 28, CHIP_BAG], [46, 30, NAPKIN], [20, 44, CAN], [50, 54, SHELLS], [9, 58, BUTT]],
    [[6, 10, PIZZA_BOX], [34, 6, BUTT], [48, 18, CAN], [26, 30, SHELLS], [4, 42, NAPKIN], [40, 42, CHIP_BAG], [20, 56, BUTT], [50, 58, NAPKIN]],
  ];
  for (const [x, y, rows] of mess[kind]) stamp(grid, x, y, rows);
  return grid;
}

const BUBBLE = [
  ".ooooooooo.",
  "owwwwwwwwwo",
  "owwwwwwwwwo",
  "owowwowwowo",
  "owwwwwwwwwo",
  ".oowwoooooo",
  "..owo......",
  "..oo.......",
];
/** The same bubble, saying something else. */
const bubble = (marks: string[]) =>
  BUBBLE.map((row, y) =>
    [...row].map((key, x) => (marks[y - 1]?.[x - 1] === "#" ? "r" : y > 0 && y < 5 && x > 0 && x < 10 ? "w" : key)).join(""),
  );
const HEART = bubble(["..##.##..", "..#####..", "...###...", "....#...."]);
const SHOUT = bubble(["....#....", "....#....", ".........", "....#...."]);
const ANGRY = bubble(["#.#...##.", "###..#...", "#.#...#..", "###..##.#"]);
const SLEEPY = bubble(["###......", "..#.###..", ".#...#...", "###.###.."]);
const HA = bubble([".#.#.###.", ".###.#.#.", ".#.#.###.", ".#.#.#.#."]);

const NOTE = [
  "...yyyyyy",
  "...yyyyyy",
  "...y....y",
  "...y....y",
  "...y....y",
  ".yyy.yyyy",
  ".yyy.yyyy",
];

const art = (rows: string[]) => gridToPaths(rows.map((row) => [...row]));

export const ART = {
  wall: gridToPaths(drawWall()),
  shelves: gridToPaths(drawShelves()),
  counter: gridToPaths(drawCounter()),
  beer: gridToPaths(drawNeon("beer")),
  open: gridToPaths(drawNeon("open")),
  pool8: gridToPaths(drawNeon("pool")),
  cocktail: gridToPaths(drawNeon("cocktail")),
  stool: art(STOOL),
  pool: gridToPaths(drawPool()),
  poker: gridToPaths(drawPoker()),
  snacks: gridToPaths(drawTable("snacks")),
  pitcher: gridToPaths(drawTable("pitcher")),
  cards: gridToPaths(drawTable("cards")),
  jukebox: gridToPaths(drawJukebox()),
  dots: art(BUBBLE),
  heart: art(HEART),
  shout: art(SHOUT),
  ha: art(HA),
  angry: art(ANGRY),
  sleepy: art(SLEEPY),
  dartboard: gridToPaths(drawDartboard()),
  dart: art(DART),
  dust: gridToPaths(drawDust()),
  punch: gridToPaths(drawPunch()),
  armwrestle: gridToPaths(drawArmWrestle()),
  puddle: art(PUDDLE),
  broken: art(BROKEN),
  litter0: gridToPaths(drawLitter(0)),
  litter1: gridToPaths(drawLitter(1)),
  litter2: gridToPaths(drawLitter(2)),
  note: art(NOTE),
  mug: art(MUG),
};
export type ArtName = keyof typeof ART;
