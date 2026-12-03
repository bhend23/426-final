/** Drawings for the daily game's pint: foam, and the edges between beers. */
import { BAR_COLORS, blank, disc, tile } from "./bar-art";
import type { Grid } from "./pixel-art";

/** From the first sip to the bottom of the glass. */
export const BEERS = [
  "#f7d774", "#f0a53c", "#d98a2b", "#b06a1f", "#7f4617", "#553016", "#341d14", "#1b1114", "#080e22",
];

/** Foam on top of the beer, bumpy along its upper edge. 32x16. */
export function foamDataUri() {
  const grid = blank(32, 16);
  for (const [x, y, r] of [[4, 8, 6], [13, 6, 6], [22, 9, 6], [30, 7, 5], [-2, 7, 5]]) disc(grid, x, y, r, r, "w");
  for (let y = 8; y < 16; y += 1) grid[y].fill("w");
  for (const [x, y] of [[6, 11], [17, 9], [25, 13], [11, 14]]) grid[y][x] = "q";
  return tile(grid, { ...BAR_COLORS, q: "#e6d8b8" });
}

/** Dithers one beer into the next. 8x8, see-through where the old one shows. */
export function ditherDataUri(color: string) {
  const grid: Grid = Array.from({ length: 8 }, (_, y) =>
    Array.from({ length: 8 }, (_, x) => {
      const period = y < 3 ? 4 : 2;
      return (x + y * (y < 3 ? 2 : 1)) % period === 0 || y > 6 ? "x" : ".";
    }),
  );
  return tile(grid, { x: color });
}
