"use client";

/** The one drinking: you, as your avatar. Gets worse with every drink. */
import { useMemo } from "react";
import { personFor } from "@/components/pixel/avatar";
import type { Person } from "@/components/pixel/people";
import { gridToPaths } from "@/components/pixel/pixel-art";
import { closeUpColors, drawFriend } from "@/components/pixel/table-art";
import { api } from "@/utils/trpc/api";

export default function Drinker({ depth }: { depth: number }) {
  const me = api.profiles.getAuthedUserProfile.useQuery();
  const tilt = { rotate: `${depth % 2 ? depth * 1.5 : -depth * 1.5}deg` };

  // Holds the space while loading, so nobody else's face flashes up
  if (!me.data) return <div className="drinker drinker-loading" aria-hidden="true" />;
  return <PixelDrinker person={personFor(me.data.id)} depth={depth} tilt={tilt} />;
}

type Props = { depth: number; tilt: React.CSSProperties };

/** Your pixel person up close: red cheeks, heavy eyelids, then X eyes. */
function PixelDrinker({ person, depth, tilt }: Props & { person: Person }) {
  const { colors, paths } = useMemo(
    () => ({ colors: closeUpColors(person), paths: gridToPaths(drawFriend(person).slice(0, 56)) }),
    [person],
  );
  return (
    <svg
      className="drinker"
      viewBox="0 0 48 56"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={tilt}
    >
      {paths.map(({ key, d }) => (
        <path key={key} d={d} fill={colors[key]} />
      ))}
      {depth >= 2 && (
        <path d="M13 27h5v2h-5zM30 27h5v2h-5z" fill="var(--color-neon-red)" />
      )}
      {/* Heavy eyelids, then X eyes */}
      {depth >= 3 && depth < 7 && (
        <path d={depth < 5 ? "M15 21h5v2h-5zM28 21h5v2h-5z" : "M15 21h5v3h-5zM28 21h5v3h-5z"} fill={colors.S} />
      )}
      {depth >= 7 && (
        <>
          <path d="M14 21h6v6h-6zM28 21h6v6h-6z" fill={colors.s} />
          <path
            d="M15 22h1v1h-1zM19 22h1v1h-1zM16 23h1v1h-1zM18 23h1v1h-1zM17 24h1v1h-1zM16 25h1v1h-1zM18 25h1v1h-1zM15 26h1v1h-1zM19 26h1v1h-1zM28 22h1v1h-1zM32 22h1v1h-1zM29 23h1v1h-1zM31 23h1v1h-1zM30 24h1v1h-1zM29 25h1v1h-1zM31 25h1v1h-1zM28 26h1v1h-1zM32 26h1v1h-1z"
            fill={colors.e}
          />
        </>
      )}
      {depth >= 4 && (
        <>
          <path d="M20 30h8v4h-8z" fill={colors.M} />
          <path d="M22 32h4v3h-4z" fill={colors.m} />
        </>
      )}
    </svg>
  );
}
