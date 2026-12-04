/** Close-up drawings for the home page: friends, the table, what's on it. */
import { BAR_COLORS, blank, disc, fill, stamp } from "./bar-art";
import { personColors, type Person } from "./people";
import { gridToPaths, type Grid } from "./pixel-art";

export const FRIEND_WIDTH = 48;
export const FRIEND_HEIGHT = 112; // long enough to reach behind the table at its sides

/** Adds a dark outline around whatever has been drawn. */
function outline(grid: Grid): Grid {
  return grid.map((row, y) =>
    row.map((key, x) => {
      if (key !== ".") return key;
      const near = [grid[y - 1]?.[x], grid[y + 1]?.[x], row[x - 1], row[x + 1]];
      return near.some((k) => k && k !== ".") ? "o" : ".";
    }),
  );
}

function darken(hex: string, amount = 0.78) {
  const channels = hex.match(/[0-9a-f]{2}/gi) ?? [];
  return `#${channels.map((c) => Math.round(parseInt(c, 16) * amount).toString(16).padStart(2, "0")).join("")}`;
}

/** The small sprites' colors, plus shadows for skin, hair and clothes. */
export function closeUpColors(person: Person): Record<string, string> {
  const colors = personColors(person);
  return {
    ...colors,
    S: darken(colors.s),
    H: darken(colors.h, 0.7),
    T: darken(colors.t),
    A: darken(colors.a),
    M: "#4a1722",
    q: "#c9cfdb",
  };
}

/** Someone from people.ts, close up. Covers the hair and clothes used so far. */
export function drawFriend({ hair, outfit, extras = [] }: Person): Grid {
  const grid = blank(FRIEND_WIDTH, FRIEND_HEIGHT);
  const both = (x: number, y: number, w: number, h: number, key: string) => {
    fill(grid, x, y, w, h, key);
    fill(grid, FRIEND_WIDTH - x - w, y, w, h, key);
  };
  const inHead = (x: number, y: number) =>
    ((x + 0.5 - 24) / 13) ** 2 + ((y + 0.5 - 23) / 14) ** 2 <= 1;
  const paintHead = (key: string, test: (x: number, y: number) => boolean) => {
    for (let y = 0; y < 40; y += 1)
      for (let x = 0; x < FRIEND_WIDTH; x += 1) if (inHead(x, y) && test(x, y)) grid[y][x] = key;
  };

  // Hair that falls behind the shoulders
  if (hair === "long") {
    disc(grid, 24, 21, 17, 18, "h");
    both(7, 21, 8, 25, "h");
    both(9, 44, 4, 4, "h");
    both(13, 30, 2, 15, "H");
  }
  if (hair === "curly") {
    for (const [x, y] of [[9, 15], [15, 8], [24, 6], [33, 8], [39, 15], [8, 23], [40, 23]])
      disc(grid, x, y, 6, 6, "H");
    for (const [x, y] of [[9, 14], [15, 7], [24, 5], [33, 7], [39, 14]]) disc(grid, x, y, 5, 5, "h");
  }

  if (hair === "ponytail") {
    disc(grid, 39, 21, 6, 14, "h");
    disc(grid, 38, 33, 4, 8, "H");
    fill(grid, 35, 11, 3, 4, "a");
  }

  // Shoulders, neck, head
  disc(grid, 24, 56, 19, 17, "t");
  fill(grid, 5, 56, 38, 30, "t");
  fill(grid, 6, 86, 36, 26, "p");
  both(5, 49, 3, 37, "T");
  both(12, 46, 1, 32, "T");
  fill(grid, 20, 34, 8, 7, "S");
  both(9, 22, 3, 6, "S");
  paintHead("s", () => true);
  paintHead("S", (x, y) => y > 33 || x > 34);

  // Clothes
  if (outfit === "hoodie") {
    both(15, 38, 5, 4, "a");
    fill(grid, 18, 41, 12, 3, "a");
    both(20, 44, 1, 8, "a");
  }
  if (outfit === "overalls") {
    both(14, 41, 4, 9, "p");
    fill(grid, 14, 48, 20, 38, "p");
    both(15, 47, 2, 2, "a");
  }
  if (outfit === "dress") {
    disc(grid, 24, 39, 8, 4, "s");
    fill(grid, 11, 53, 26, 2, "a");
  }
  if (outfit === "stripes") for (let y = 43; y < 84; y += 6) fill(grid, 13, y, 22, 2, "a");
  if (outfit === "jersey") {
    both(16, 39, 4, 2, "a");
    fill(grid, 18, 41, 12, 2, "a");
    stamp(grid, 20, 47, ["aaaaaaaa", "aaaaaaaa", ".....aaa", "....aaa.", "...aaa..", "..aaa...", "..aaa..."]);
  }

  // Face
  both(16, 22, 3, 4, "e");
  fill(grid, 16, 22, 1, 2, "w");
  fill(grid, 29, 22, 1, 2, "w");
  both(15, 19, 5, 1, "H");
  fill(grid, 23, 26, 2, 2, "S");
  if (extras.includes("beard")) {
    paintHead("h", (x, y) => y >= 27 + (Math.abs(x - 23.5) < 8 ? 1 : -3) && (y < 40));
    fill(grid, 18, 29, 12, 1, "H");
  }
  fill(grid, 20, 31, 8, 1, "m");
  both(19, 30, 1, 1, "m");

  // Hair and hats in front
  if (hair === "long") {
    paintHead("h", (x, y) => y < 18 - Math.abs(x - 19) / 3.5 + (x < 14 || x > 33 ? 6 : 0));
  }
  if (hair === "curly") {
    paintHead("h", (_, y) => y < 14);
    for (const x of [14, 20, 27, 34]) disc(grid, x, 14, 3.5, 3, "h");
    for (const [x, y] of [[12, 10], [22, 5], [32, 8], [25, 12]]) stamp(grid, x, y, [".HHH", "H..."]);
  }
  if (hair === "beanie") {
    disc(grid, 24, 3.5, 4, 3.5, "w");
    for (let y = 4; y < 14; y += 1)
      for (let x = 0; x < FRIEND_WIDTH; x += 1)
        if (((x + 0.5 - 24) / 15) ** 2 + ((y + 0.5 - 15) / 11) ** 2 <= 1) grid[y][x] = "a";
    for (const x of [15, 20, 25, 30]) fill(grid, x, 6, 1, 8, "A");
    fill(grid, 9, 14, 30, 5, "w");
    for (let x = 11; x < 38; x += 4) fill(grid, x, 14, 1, 5, "q");
  }
  if (hair === "ponytail") {
    paintHead("h", (x, y) => y < 15 + Math.abs(x - 30) / 4 - 2 || (y < 22 && (x < 13 || x > 34)));
    stamp(grid, 22, 11, ["....HH", "..HH..", "HH...."]);
  }
  if (hair === "spiky") {
    paintHead("h", (x, y) => y < 14 + (x % 5 < 3 ? 2 : 0));
    for (let y = 7; y < 14; y += 1) fill(grid, 12, y, 24, 1, "h");
    for (const x of [12, 18, 24, 30])
      stamp(grid, x, 3, ["..hh..", "..hh..", ".hhhh.", ".hhhh.", "hhhhhh", "hhhhhh", "hhhhhh"]);
    both(11, 14, 3, 7, "h");
  }
  if (hair === "hijab") {
    // Cloth everywhere around the face, gathered under the chin
    for (let y = 5; y < 50; y += 1)
      for (let x = 5; x < 43; x += 1) {
        const face = ((x + 0.5 - 24) / 10.5) ** 2 + ((y + 0.5 - 24) / 11.5) ** 2 <= 1;
        const hood = ((x + 0.5 - 24) / 16) ** 2 + ((y + 0.5 - 23) / 18) ** 2 <= 1;
        const drape = ((x + 0.5 - 24) / 15) ** 2 + ((y + 0.5 - 41) / 9) ** 2 <= 1;
        if ((hood || drape) && !face) grid[y][x] = "h";
      }
    stamp(grid, 14, 38, ["HH..................", "..HHH...............", ".....HHHH......HHHH.", ".........HHHHHH....."]);
    both(10, 18, 1, 14, "H");
  }
  if (extras.includes("glasses")) {
    both(13, 20, 9, 8, "o");
    both(14, 21, 7, 6, "w");
    both(16, 22, 3, 4, "e");
    fill(grid, 22, 22, 4, 1, "o");
  }
  return outline(grid);
}

/** Drawn over the face while someone talks. */
export function drawTalking(): Grid {
  const grid = blank(FRIEND_WIDTH, FRIEND_HEIGHT);
  fill(grid, 20, 30, 8, 4, "M");
  fill(grid, 21, 30, 6, 1, "w");
  fill(grid, 22, 33, 4, 1, "m");
  return grid;
}

// The table -------------------------------------------------------------------

export const TABLE_WIDTH = 300;
export const TABLE_HEIGHT = 210;

function drawTable(): Grid {
  const grid = blank(TABLE_WIDTH, TABLE_HEIGHT);
  disc(grid, 150, 105, 149, 105, "o");
  disc(grid, 150, 105, 147, 103, "7");
  disc(grid, 150, 106, 146, 102, "6");
  disc(grid, 150, 107, 141, 98, "4");
  disc(grid, 150, 108, 140, 97, "5");
  // Grain, kept to the tabletop
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 73) % 250 + 20;
    const y = (i * 41) % 180 + 16;
    for (let j = 0; j < 6 + (i % 4) * 5; j += 1)
      if (grid[y][x + j] === "5") grid[y][x + j] = i % 3 ? "4" : "6";
  }
  // Rings left by wet glasses
  for (const [x, y] of [[88, 60], [214, 46], [150, 150]]) {
    disc(grid, x, y, 9, 6, "6");
    disc(grid, x, y, 8, 5, "5");
  }
  // Peanuts and a bottle cap
  for (const [x, y] of [[104, 34], [110, 37], [101, 39], [192, 66], [84, 92], [226, 88]])
    stamp(grid, x, y, [".77.", "7777", ".66."]);
  stamp(grid, 222, 64, [".ss.", "sRRs", "sRRs", ".ss."]);
  return grid;
}

// Things on it ----------------------------------------------------------------

/** The Find a posse button. */
export const BEER_WIDTH = 34;
export const BEER_HEIGHT = 44;
function drawBeer(): Grid {
  const grid = blank(BEER_WIDTH, BEER_HEIGHT);
  // Handle
  fill(grid, 24, 15, 8, 20, "s");
  fill(grid, 25, 14, 5, 22, "s");
  fill(grid, 24, 19, 4, 12, ".");
  fill(grid, 29, 17, 1, 14, "w");
  // Glass and beer
  fill(grid, 3, 12, 22, 28, "s");
  fill(grid, 4, 38, 20, 4, "s");
  fill(grid, 5, 12, 18, 26, "a");
  fill(grid, 18, 12, 5, 26, "A");
  fill(grid, 5, 36, 18, 2, "A");
  for (const x of [10, 16]) fill(grid, x, 18, 1, 18, "A");
  fill(grid, 6, 17, 2, 18, "y");
  for (const [x, y] of [[12, 32], [14, 27], [12, 22], [19, 30], [20, 24]]) fill(grid, x, y, 1, 1, "w");
  // Foam, running over on one side
  for (const [x, y, r] of [[6, 9, 4], [13, 7, 5], [20, 8, 5]]) disc(grid, x, y, r, r, "w");
  fill(grid, 3, 9, 22, 6, "w");
  fill(grid, 3, 14, 4, 6, "w");
  fill(grid, 13, 14, 4, 3, "w");
  fill(grid, 5, 13, 1, 5, "q");
  fill(grid, 18, 12, 6, 2, "q");
  fill(grid, 9, 10, 4, 1, "q");
  return outline(grid);
}

/** The Create a posse button: bottles huddled together like a group. */
export const BOTTLES_WIDTH = 44;
export const BOTTLES_HEIGHT = 44;
type Glass = { body: string; shade: string; label: string; stripe: string; cap: string };
const BROWN: Glass = { body: "A", shade: "4", label: "w", stripe: "r", cap: "y" };
const GREEN: Glass = { body: "e", shade: "G", label: "y", stripe: "o", cap: "r" };
const BLUE: Glass = { body: "b", shade: "C", label: "w", stripe: "p", cap: "s" };
function drawBottles(): Grid {
  const grid = blank(BOTTLES_WIDTH, BOTTLES_HEIGHT);
  const bottle = (x: number, y: number, { body, shade, label, stripe, cap }: Glass) => {
    const one = blank(13, 34);
    fill(one, 4, 1, 5, 2, cap);
    fill(one, 5, 3, 3, 8, body);
    fill(one, 4, 11, 5, 1, body);
    fill(one, 3, 12, 7, 1, body);
    fill(one, 2, 13, 9, 19, body);
    fill(one, 3, 32, 7, 1, shade);
    fill(one, 9, 13, 2, 19, shade);
    fill(one, 7, 3, 1, 9, shade);
    fill(one, 2, 18, 9, 8, label);
    fill(one, 3, 21, 7, 2, stripe);
    fill(one, 3, 14, 1, 3, "w");
    fill(one, 5, 5, 1, 4, "w");
    stamp(grid, x, y, outline(one).map((row) => row.join("")));
  };
  // Back to front
  bottle(9, 0, GREEN);
  bottle(22, 2, BROWN);
  bottle(1, 6, BLUE);
  bottle(30, 7, GREEN);
  bottle(15, 10, BROWN);
  return grid;
}

/** The Your posses button. */
export const CARDS_WIDTH = 48;
export const CARDS_HEIGHT = 44;
function drawCards(): Grid {
  const grid = blank(CARDS_WIDTH, CARDS_HEIGHT);
  const card = (x: number, y: number, face: string) => {
    fill(grid, x, y, 20, 26, "o");
    fill(grid, x + 1, y + 1, 18, 24, "w");
    if (face === "back") {
      fill(grid, x + 3, y + 3, 14, 20, "b");
      for (let j = 0; j < 18; j += 1)
        for (let i = 0; i < 12; i += 1)
          if ((i + j) % 4 === 0 || (i + 18 - j) % 4 === 0) grid[y + 4 + j][x + 4 + i] = "c";
    }
  };
  const suit = (x: number, y: number, rows: string[]) => stamp(grid, x, y, rows);
  const HEART = [".rr.rr.", "rrrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."];
  // Fallen loose around the deck
  card(26, 3, "face");
  suit(33, 13, HEART);
  suit(28, 6, ["rrr", "r.r", "rrr", "r.r"]);
  card(2, 4, "back");
  // The deck: many cards thick, not quite squared up
  for (let i = 0; i < 7; i += 1) {
    const x = 13 + [0, 1, 1, 0, -1, 0, 1][i];
    fill(grid, x, 35 + i, 20, 2, "o");
    fill(grid, x + 1, 35 + i, 18, 1, i % 2 ? "s" : "w");
  }
  card(13, 10, "face");
  suit(19, 19, ["...o...", "..ooo..", ".ooooo.", "ooooooo", "oo.o.oo", "...o...", "..ooo.."]);
  suit(15, 13, [".o.", "o.o", "ooo", "o.o"]);
  suit(28, 29, ["o.o", "ooo", "o.o", ".o."]);
  return grid;
}

/** The Your tab button: your wallet, with your ID and some cash poking out. */
export const WALLET_WIDTH = 46;
export const WALLET_HEIGHT = 40;
function drawWallet(): Grid {
  const grid = blank(WALLET_WIDTH, WALLET_HEIGHT);
  // A folded bill, sticking out the top
  fill(grid, 6, 4, 22, 12, "e");
  fill(grid, 7, 5, 20, 1, "g");
  fill(grid, 14, 7, 6, 6, "G");
  fill(grid, 16, 8, 2, 4, "g");
  // Your ID, at a tilt
  for (let j = 0; j < 16; j += 1) fill(grid, 22 + Math.floor(j / 5), 1 + j, 18, 1, "w");
  fill(grid, 24, 4, 6, 7, "b");
  fill(grid, 26, 5, 2, 2, "n");
  fill(grid, 25, 8, 4, 3, "C");
  fill(grid, 32, 5, 6, 1, "S");
  fill(grid, 32, 8, 5, 1, "S");
  fill(grid, 32, 11, 6, 1, "S");
  // The wallet
  fill(grid, 2, 14, 42, 24, "5");
  fill(grid, 2, 14, 42, 3, "6");
  fill(grid, 2, 34, 42, 4, "4");
  fill(grid, 40, 14, 4, 24, "4");
  for (let x = 5; x < 39; x += 3) {
    fill(grid, x, 18, 2, 1, "7");
    fill(grid, x, 32, 2, 1, "7");
  }
  for (let y = 20; y < 31; y += 3) {
    fill(grid, 5, y, 1, 2, "7");
    fill(grid, 37, y, 1, 2, "7");
  }
  // The clasp
  fill(grid, 30, 22, 10, 6, "4");
  fill(grid, 31, 23, 8, 4, "3");
  fill(grid, 36, 24, 2, 2, "s");
  fill(grid, 4, 15, 8, 1, "7");
  return outline(grid);
}

export const BUBBLE_WIDTH = 24;
export const BUBBLE_HEIGHT = 17;
function drawBubble(kind: "dots" | "laugh"): Grid {
  const grid = blank(BUBBLE_WIDTH, BUBBLE_HEIGHT);
  fill(grid, 2, 1, 20, 11, "w");
  fill(grid, 1, 2, 22, 9, "w");
  fill(grid, 5, 12, 4, 2, "w");
  fill(grid, 5, 14, 2, 1, "w");
  if (kind === "dots") for (const x of [5, 11, 17]) fill(grid, x, 6, 2, 2, "o");
  else for (const x of [4, 13]) stamp(grid, x, 4, ["r.r..r.", "r.r.r.r", "rrr.rrr", "r.r.r.r", "r.r.r.r"]);
  return outline(grid);
}

export const TABLE_COLORS: Record<string, string> = { ...BAR_COLORS, q: "#ded8e6" };

export const TABLE_ART = {
  table: gridToPaths(drawTable()),
  beer: gridToPaths(drawBeer()),
  bottles: gridToPaths(drawBottles()),
  cards: gridToPaths(drawCards()),
  wallet: gridToPaths(drawWallet()),
  dots: gridToPaths(drawBubble("dots")),
  laugh: gridToPaths(drawBubble("laugh")),
};
