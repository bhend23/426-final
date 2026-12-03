/** The one drinking. Gets worse with every drink. */
import { POSSES } from "@/components/pixel/people";
import { gridToPaths } from "@/components/pixel/pixel-art";
import { closeUpColors, drawFriend } from "@/components/pixel/table-art";

const PERSON = POSSES[6][1];
const COLORS = closeUpColors(PERSON);
const PATHS = gridToPaths(drawFriend(PERSON).slice(0, 56));

export default function Drinker({ depth }: { depth: number }) {
  return (
    <svg
      className="drinker"
      viewBox="0 0 48 56"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ rotate: `${depth % 2 ? depth * 1.5 : -depth * 1.5}deg` }}
    >
      {PATHS.map(({ key, d }) => (
        <path key={key} d={d} fill={COLORS[key]} />
      ))}
      {depth >= 2 && (
        <path d="M13 27h5v2h-5zM30 27h5v2h-5z" fill="var(--color-neon-red)" />
      )}
      {/* Heavy eyelids, then X eyes */}
      {depth >= 3 && depth < 7 && (
        <path d={depth < 5 ? "M15 21h5v2h-5zM28 21h5v2h-5z" : "M15 21h5v3h-5zM28 21h5v3h-5z"} fill={COLORS.S} />
      )}
      {depth >= 7 && (
        <>
          <path d="M14 21h6v6h-6zM28 21h6v6h-6z" fill={COLORS.s} />
          <path
            d="M15 22h1v1h-1zM19 22h1v1h-1zM16 23h1v1h-1zM18 23h1v1h-1zM17 24h1v1h-1zM16 25h1v1h-1zM18 25h1v1h-1zM15 26h1v1h-1zM19 26h1v1h-1zM28 22h1v1h-1zM32 22h1v1h-1zM29 23h1v1h-1zM31 23h1v1h-1zM30 24h1v1h-1zM29 25h1v1h-1zM31 25h1v1h-1zM28 26h1v1h-1zM32 26h1v1h-1z"
            fill={COLORS.e}
          />
        </>
      )}
      {depth >= 4 && (
        <>
          <path d="M20 30h8v4h-8z" fill={COLORS.M} />
          <path d="M22 32h4v3h-4z" fill={COLORS.m} />
        </>
      )}
    </svg>
  );
}
