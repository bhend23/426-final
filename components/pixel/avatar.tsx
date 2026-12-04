/** A player's face: their photo, shown in big blocky pixels, or a pixel person. */
import { drawPerson, personColors, POSSES } from "./people";
import { gridToPaths } from "./pixel-art";

const PEOPLE = POSSES.flat();
const DRAWN = PEOPLE.map((person) => ({
  colors: personColors(person),
  paths: gridToPaths(drawPerson(person)),
}));

/** The same id always gets the same person. */
function personFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return DRAWN[hash % DRAWN.length];
}

export default function Avatar({
  id,
  src,
  className,
}: {
  id: string;
  src: string | null;
  className?: string;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- tiny pixel art; next/image would smooth it
    return <img src={src} alt="" className={`avatar ${className ?? ""}`} />;
  }
  const { colors, paths } = personFor(id);
  return (
    <svg
      aria-hidden="true"
      className={`avatar avatar-person ${className ?? ""}`}
      viewBox="0 1 16 16"
      shapeRendering="crispEdges"
    >
      {paths.map(({ key, d }) => (
        <path key={key} d={d} fill={colors[key]} />
      ))}
    </svg>
  );
}
