/** The POSSE logo, drawn as a bitmap. */
import { gridToPaths, type Grid } from "./pixel-art";

const LETTERS: Record<string, string[]> = {
  P: ["######.", "#######", "##...##", "##...##", "#######", "######.", "##.....", "##.....", "##....."],
  O: [".#####.", "#######", "##...##", "##...##", "##...##", "##...##", "##...##", "#######", ".#####."],
  S: [".######", "#######", "##.....", "######.", ".######", ".....##", ".....##", "#######", "######."],
  E: ["#######", "#######", "##.....", "######.", "######.", "##.....", "##.....", "#######", "#######"],
};
const WORD = "POSSE";
const WIDTH = WORD.length * 9 + 1;
const HEIGHT = 11;

function drawLogo(): Grid {
  const solid = new Set<string>();
  [...WORD].forEach((letter, i) =>
    LETTERS[letter].forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === "#") solid.add(`${x + 1 + i * 9},${y + 1}`);
      }),
    ),
  );
  return Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (_, x) =>
      solid.has(`${x},${y}`) ? "w" : ".",
    ),
  );
}

const PATHS = gridToPaths(drawLogo());

export default function Logo() {
  return (
    <h1 className="logo">
      <span className="sr-only">POSSE</span>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {PATHS.map(({ key, d }) => (
          <path key={key} d={d} fill="var(--color-white)" />
        ))}
      </svg>
    </h1>
  );
}
