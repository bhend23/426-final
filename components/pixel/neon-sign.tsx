/** Beer signs for the Create a posse page. */
import { ART, BAR_COLORS, BAY_WIDTH, neonGrid, SIGN_HEIGHT, type ArtName } from "./bar-art";
import { gridToPaths } from "./pixel-art";

const MUG_WIDTH = 24;
const MUG_HEIGHT = 25;
// A pint with foam spilling over. y tube, w foam, g foam outline
const MUG = gridToPaths(
  neonGrid(MUG_WIDTH, MUG_HEIGHT, 3, 3, [
    "...www..www.......",
    ".wwwwwwwwwwww.....",
    "wwwwwwwwwwwwww....",
    "wwwwwwwwwwwwww....",
    ".wwwwwwwwwwww.....",
    ".ww........ww.....",
    ".y..y..y..y.yyyy..",
    ".y..y..y..y.y..yy.",
    ".y..y..y..y.y...y.",
    ".y..y..y..y.y...y.",
    ".y..y..y..y.y...y.",
    ".y..y..y..y.y...y.",
    ".y..y..y..y.y..yy.",
    ".y..y..y..y.yyyy..",
    ".y..........y.....",
    ".y..........y.....",
    ".yyyyyyyyyyyy.....",
    ".yyyyyyyyyyyy.....",
  ]),
);

/** A neon pint. */
export function NeonMug({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${MUG_WIDTH} ${MUG_HEIGHT}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {MUG.map(({ key, d }) => (
        <path key={key} d={d} fill={BAR_COLORS[key]} />
      ))}
    </svg>
  );
}

/** One of the dive bar's signs. */
export function WallSign({ name, className }: { name: ArtName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${BAY_WIDTH} ${SIGN_HEIGHT}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {ART[name].map(({ key, d }) => (
        <path key={key} d={d} fill={BAR_COLORS[key]} />
      ))}
    </svg>
  );
}
