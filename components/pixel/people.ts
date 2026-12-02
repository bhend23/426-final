/** Pixel people. Each is a 16x24 grid: a shared body plus hair, clothes, extras. */
import type { Grid } from "./pixel-art";

export const PERSON_WIDTH = 16;
export const PERSON_HEIGHT = 24;

export type Facing = "front" | "back";

/** Id of the SVG symbol for one member of POSSES. */
export const spriteId = (posse: number, member: number, facing: Facing) =>
  `person-${posse}-${member}-${facing}`;

type Hair =
  | "short" | "long" | "bun" | "afro" | "spiky" | "bob" | "ponytail"
  | "bald" | "cap" | "beanie" | "hijab" | "curly";
type Outfit = "tee" | "stripes" | "hoodie" | "overalls" | "dress" | "jersey";
type Extra = "glasses" | "beard" | "headphones" | "wave" | "shades";

export type Person = {
  skin: string;
  hair: Hair;
  hairColor: string;
  outfit: Outfit;
  top: string;
  bottom: string;
  accent?: string;
  extras?: Extra[];
};

// o outline, s skin, e eye, m mouth, t top, p bottom, b shoes
const BODY = [
  "................",
  "................",
  "................",
  "....oooooooo....",
  "...osssssssso...",
  "..osssssssssso..",
  "..osssssssssso..",
  "..osssssssssso..",
  "..ossessssesso..",
  "..ossessssesso..",
  "..osssssssssso..",
  "...osssmmssso...",
  "....oossssoo....",
  "...otttttttto...",
  "..otttttttttto..",
  "..otottttttoto..",
  "..otottttttoto..",
  "..osottttttoso..",
  "...oottttttoo...",
  "....oppppppo....",
  "....oppppppo....",
  "....oppooppo....",
  "....oppooppo....",
  "....obboobbo....",
];

export function drawPerson(
  { hair, outfit, extras = [] }: Person,
  facing: Facing = "front",
): Grid {
  const grid = BODY.map((row) => [...row]);
  const fill = (x: number, y: number, w: number, h: number, key: string) => {
    for (let j = y; j < y + h; j += 1)
      for (let i = x; i < x + w; i += 1) grid[j][i] = key;
  };
  /** Same shape on both sides. */
  const both = (x: number, y: number, w: number, h: number, key: string) => {
    fill(x, y, w, h, key);
    fill(PERSON_WIDTH - x - w, y, w, h, key);
  };

  // Clothes. a = accent color
  if (outfit === "stripes") {
    fill(5, 14, 6, 1, "a");
    fill(5, 16, 6, 1, "a");
  }
  if (outfit === "hoodie") {
    fill(5, 13, 6, 1, "a");
    fill(7, 14, 1, 2, "a");
    fill(9, 14, 1, 2, "a");
  }
  if (outfit === "overalls") {
    both(5, 13, 1, 3, "p");
    fill(5, 16, 6, 3, "p");
    both(6, 16, 1, 1, "a");
  }
  if (outfit === "dress") {
    fill(5, 17, 6, 1, "a");
    fill(4, 18, 8, 3, "t");
    both(3, 18, 1, 3, "o");
    fill(4, 21, 8, 1, "o");
    both(5, 21, 2, 2, "s");
  }
  if (outfit === "jersey") {
    both(2, 14, 1, 1, "o");
    fill(7, 14, 2, 4, "a");
  }

  // Hair
  if (hair !== "bald") {
    fill(4, 2, 8, 1, "o");
    fill(4, 3, 8, 2, "h");
    both(3, 4, 1, 3, "h");
    fill(3, 5, 10, 1, "h");
  }
  if (hair === "short") fill(8, 6, 5, 1, "h");
  if (hair === "spiky") {
    for (const x of [4, 7, 10]) {
      fill(x, 1, 2, 2, "h");
    }
    both(4, 6, 1, 1, "h");
  }
  if (hair === "long" || hair === "bob") {
    const length = hair === "long" ? 9 : 6;
    both(2, 5, 2, length, "h");
    both(1, 5, 1, length, "o");
    fill(4, 6, 3, 1, "h");
  }
  if (hair === "bun") {
    fill(6, 0, 4, 3, "h");
    both(5, 0, 1, 2, "o");
    both(3, 6, 1, 2, "h");
  }
  if (hair === "ponytail") {
    fill(13, 4, 2, 7, "h");
    fill(15, 5, 1, 5, "o");
    fill(3, 6, 5, 1, "h");
  }
  if (hair === "afro") {
    fill(3, 0, 10, 6, "h");
    both(1, 2, 2, 7, "h");
    both(2, 1, 1, 1, "h");
    both(0, 3, 1, 5, "o");
  }
  if (hair === "curly") {
    for (const x of [3, 6, 9, 12]) fill(x, 1, 2, 2, "h");
    both(1, 4, 2, 2, "h");
    both(2, 7, 1, 2, "h");
    for (const x of [4, 7, 10]) fill(x, 6, 2, 1, "h");
  }
  if (hair === "cap" || hair === "beanie") {
    fill(4, 1, 8, 1, "o");
    fill(4, 2, 8, 1, "a");
    fill(3, 3, 10, 3, "a");
    both(2, 6, 1, 2, "h");
    if (hair === "cap") fill(8, 6, 7, 1, "a");
    else {
      fill(2, 5, 12, 1, "w");
      fill(7, 0, 2, 2, "w");
    }
  }
  if (hair === "hijab") {
    both(2, 4, 2, 9, "h");
    both(1, 6, 1, 7, "o");
    fill(4, 11, 8, 3, "h");
    fill(5, 11, 6, 1, "s");
    fill(7, 11, 2, 1, "m");
  }

  // From behind there is no face, just hair (or a bald head)
  if (facing === "back") {
    const head = hair === "bald" ? "s" : "h";
    fill(4, 6, 8, 5, head);
    both(3, 6, 1, 4, head);
    fill(5, 11, 6, 1, head);
    if (hair === "hijab") fill(4, 11, 8, 3, "h");
    if (hair === "long") fill(4, 11, 8, 3, "h");
    if (hair === "cap") fill(13, 6, 2, 1, ".");
    if (extras.includes("headphones")) both(1, 6, 2, 4, "a");
    return grid;
  }

  // Extras
  if (extras.includes("glasses")) {
    both(4, 7, 3, 1, "o");
    both(4, 10, 3, 1, "o");
    both(4, 8, 1, 2, "w");
    both(6, 8, 1, 2, "w");
    fill(7, 8, 2, 1, "o");
  }
  if (extras.includes("shades")) {
    fill(3, 8, 10, 1, "o");
    both(4, 9, 3, 1, "o");
  }
  if (extras.includes("beard")) {
    fill(4, 10, 8, 2, "h");
    both(3, 9, 1, 2, "h");
    fill(6, 11, 4, 1, "m");
  }
  if (extras.includes("headphones")) {
    fill(4, 1, 8, 1, "a");
    both(3, 2, 1, 2, "a");
    both(1, 6, 2, 4, "a");
  }
  if (extras.includes("wave")) {
    fill(12, 14, 2, 4, ".");
    fill(12, 13, 2, 1, "t");
    fill(13, 11, 2, 2, "t");
    fill(13, 9, 2, 2, "s");
  }
  return grid;
}

export function personColors(person: Person): Record<string, string> {
  return {
    o: "#070b1a",
    s: person.skin,
    e: "#070b1a",
    m: "#8f3b3b",
    h: person.hairColor,
    t: person.top,
    p: person.bottom,
    a: person.accent ?? "#ffffff",
    b: "#e8e4da",
    w: "#ffffff",
  };
}

const SKIN = ["#ffd9b8", "#f0b98d", "#d1935f", "#a86a3d", "#7a4526", "#55301c"];
const INK = "#3a2a4d", BROWN = "#70421f", BLOND = "#e8c15a", RED = "#c4502e",
  GRAY = "#c9cfdb", PINK = "#f27fb2", TEAL = "#3fb8a6", VIOLET = "#8d6fe0",
  GREEN = "#5fae4f", CORAL = "#ef6f5c", SUN = "#f5b841", SKY = "#4b9cd3",
  DENIM = "#3d5a94", KHAKI = "#b59a6a", PLUM = "#6b3f7d", WHITE = "#f4f6fb";

/** Friend groups, each a cluster of three with something in common. */
export const POSSES: Person[][] = [
  // Roommates
  [
    { skin: SKIN[1], hair: "spiky", hairColor: BROWN, outfit: "hoodie", top: CORAL, bottom: DENIM, extras: ["wave"] },
    { skin: SKIN[4], hair: "afro", hairColor: INK, outfit: "tee", top: SUN, bottom: DENIM },
    { skin: SKIN[2], hair: "long", hairColor: INK, outfit: "overalls", top: WHITE, bottom: DENIM, accent: SUN },
  ],
  // The band
  [
    { skin: SKIN[0], hair: "bob", hairColor: PINK, outfit: "stripes", top: INK, bottom: PLUM, accent: WHITE },
    { skin: SKIN[3], hair: "curly", hairColor: BROWN, outfit: "tee", top: VIOLET, bottom: INK, extras: ["shades"] },
    { skin: SKIN[5], hair: "short", hairColor: INK, outfit: "hoodie", top: TEAL, bottom: INK, accent: CORAL, extras: ["headphones"] },
  ],
  // Family
  [
    { skin: SKIN[2], hair: "bun", hairColor: GRAY, outfit: "dress", top: PLUM, bottom: PLUM, accent: PINK, extras: ["glasses"] },
    { skin: SKIN[2], hair: "bald", hairColor: GRAY, outfit: "stripes", top: GREEN, bottom: KHAKI, accent: WHITE, extras: ["beard"] },
    { skin: SKIN[3], hair: "ponytail", hairColor: BROWN, outfit: "tee", top: PINK, bottom: DENIM, extras: [] },
  ],
  // Teammates
  [
    { skin: SKIN[5], hair: "cap", hairColor: INK, outfit: "jersey", top: SKY, bottom: WHITE, accent: WHITE },
    { skin: SKIN[0], hair: "ponytail", hairColor: BLOND, outfit: "jersey", top: SKY, bottom: WHITE, accent: WHITE, extras: ["wave"] },
    { skin: SKIN[2], hair: "short", hairColor: INK, outfit: "jersey", top: SKY, bottom: WHITE, accent: WHITE },
  ],
  // Study group
  [
    { skin: SKIN[1], hair: "hijab", hairColor: TEAL, outfit: "dress", top: DENIM, bottom: DENIM, accent: SUN },
    { skin: SKIN[0], hair: "short", hairColor: RED, outfit: "hoodie", top: GREEN, bottom: KHAKI, extras: ["glasses"] },
    { skin: SKIN[4], hair: "bun", hairColor: INK, outfit: "stripes", top: SUN, bottom: PLUM, accent: CORAL },
  ],
  // Bartenders
  [
    { skin: SKIN[0], hair: "short", hairColor: BROWN, outfit: "overalls", top: WHITE, bottom: INK, accent: SUN, extras: ["beard"] },
    { skin: SKIN[4], hair: "ponytail", hairColor: INK, outfit: "overalls", top: CORAL, bottom: INK, accent: WHITE },
    { skin: SKIN[2], hair: "bun", hairColor: PINK, outfit: "overalls", top: TEAL, bottom: INK, accent: WHITE, extras: ["glasses"] },
  ],
  // Friends from home
  [
    { skin: SKIN[3], hair: "beanie", hairColor: INK, outfit: "hoodie", top: VIOLET, bottom: DENIM, accent: CORAL, extras: ["beard"] },
    { skin: SKIN[1], hair: "long", hairColor: RED, outfit: "dress", top: TEAL, bottom: TEAL, accent: WHITE },
    { skin: SKIN[4], hair: "curly", hairColor: INK, outfit: "overalls", top: CORAL, bottom: DENIM, accent: SUN, extras: ["wave"] },
  ],
  // Coworkers
  [
    { skin: SKIN[3], hair: "bald", hairColor: INK, outfit: "stripes", top: DENIM, bottom: KHAKI, accent: SKY, extras: ["glasses"] },
    { skin: SKIN[0], hair: "long", hairColor: BLOND, outfit: "tee", top: PLUM, bottom: INK },
    { skin: SKIN[5], hair: "bob", hairColor: INK, outfit: "dress", top: SUN, bottom: SUN, accent: CORAL },
  ],
  // Regulars
  [
    { skin: SKIN[1], hair: "cap", hairColor: GRAY, outfit: "overalls", top: CORAL, bottom: DENIM, accent: GREEN, extras: ["beard"] },
    { skin: SKIN[4], hair: "long", hairColor: BROWN, outfit: "hoodie", top: PINK, bottom: PLUM },
    { skin: SKIN[0], hair: "beanie", hairColor: BROWN, outfit: "tee", top: GREEN, bottom: INK, accent: TEAL, extras: ["shades"] },
  ],
  // Out-of-towners
  [
    { skin: SKIN[2], hair: "curly", hairColor: RED, outfit: "stripes", top: WHITE, bottom: DENIM, accent: CORAL },
    { skin: SKIN[5], hair: "spiky", hairColor: BLOND, outfit: "jersey", top: CORAL, bottom: INK, accent: SUN },
    { skin: SKIN[1], hair: "afro", hairColor: BROWN, outfit: "dress", top: VIOLET, bottom: VIOLET, accent: PINK, extras: ["glasses"] },
  ],
];
