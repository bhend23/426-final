/** Turns grids of characters into compact SVG path data, one path per color. */
export type Grid = string[][];

export function gridToPaths(grid: Grid): { key: string; d: string }[] {
  const paths = new Map<string, string>();
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const key = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === key) end += 1;
      if (key !== ".") {
        const run = `M${x} ${y}h${end - x}v1h-${end - x}z`;
        paths.set(key, (paths.get(key) ?? "") + run);
      }
      x = end;
    }
  });
  return [...paths].map(([key, d]) => ({ key, d }));
}
