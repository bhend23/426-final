"use client";

/**
 * The one drinking: you, drawn exactly like your avatar on your profile, and
 * worse with every drink. Coordinates are on the avatar's 16x24 grid: eyes at
 * x 5 and 10 on rows 8-9, mouth at x 7-8 on row 11.
 */
import Avatar, { avatarFor, AVATAR_VIEW_BOX } from "@/components/pixel/avatar";
import { closeUpColors } from "@/components/pixel/table-art";
import { api } from "@/utils/trpc/api";

export default function Drinker({ depth }: { depth: number }) {
  const me = api.profiles.getAuthedUserProfile.useQuery();
  // Holds the space while loading, so nobody else's face flashes up
  if (!me.data) return <div className="drinker drinker-loading" aria-hidden="true" />;

  const sway = { rotate: `${depth % 2 ? depth * 1.5 : -depth * 1.5}deg` };
  // A painted avatar sways too, but the drunk face below only fits a pixel person
  if (me.data.avatarUrl) {
    return (
      <div className="drinker" style={sway}>
        <Avatar id={me.data.id} avatarUrl={me.data.avatarUrl} className="w-full" />
      </div>
    );
  }

  const { person, colors, paths } = avatarFor(me.data.id);
  const shade = closeUpColors(person);
  const extras = person.extras ?? [];
  const eyesShowing = !extras.includes("shades"); // shades hide them anyway
  return (
    <svg
      className="drinker"
      viewBox={AVATAR_VIEW_BOX}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={sway}
    >
      {paths.map(({ key, d }) => (
        <path key={key} d={d} fill={colors[key]} />
      ))}
      {/* Flushed cheeks */}
      {depth >= 2 && <path d="M3 10h2v1h-2zM11 10h2v1h-2z" fill="var(--color-neon-red)" />}
      {/* Heavy eyelids, then eyes shut to a line, then X eyes */}
      {eyesShowing && depth >= 3 && depth < 7 && (
        <path d="M5 8h1v1h-1zM10 8h1v1h-1z" fill={shade.S} />
      )}
      {eyesShowing && depth >= 5 && depth < 7 && (
        <path d="M4 9h3v1h-3zM9 9h3v1h-3z" fill={colors.e} />
      )}
      {depth >= 7 && (
        <>
          <path d="M4 7h3v3h-3zM9 7h3v3h-3z" fill={colors.s} />
          <path
            d="M4 7h1v1h-1zM6 7h1v1h-1zM5 8h1v1h-1zM4 9h1v1h-1zM6 9h1v1h-1zM9 7h1v1h-1zM11 7h1v1h-1zM10 8h1v1h-1zM9 9h1v1h-1zM11 9h1v1h-1z"
            fill={colors.e}
          />
        </>
      )}
      {/* Mouth hanging open */}
      {depth >= 4 && (
        <>
          <path d="M6 11h4v1h-4z" fill={shade.M} />
          <path d="M7 12h2v1h-2z" fill={shade.m} />
        </>
      )}
    </svg>
  );
}
