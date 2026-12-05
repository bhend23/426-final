/** A player's face: their painted avatar, or else a pixel person picked from their id. */
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { getAvatarUrl } from "@/utils/supabase/storage";
import { drawPerson, personColors, POSSES } from "./people";
import { gridToPaths } from "./pixel-art";

const PEOPLE = POSSES.flat();
const DRAWN = PEOPLE.map((person) => ({
  person,
  colors: personColors(person),
  paths: gridToPaths(drawPerson(person)),
}));

function indexFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return hash % PEOPLE.length;
}

/** A player's pixel person and its drawing. The same id always gets the same person. */
export const avatarFor = (id: string) => DRAWN[indexFor(id)];

/** The part of the 16x24 person an avatar shows: head and shoulders. */
export const AVATAR_VIEW_BOX = "0 1 16 16";

type Props = { id: string; avatarUrl?: string | null; className?: string };

export default function Avatar({ id, avatarUrl, className }: Props) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- a 16px image needs no optimizing
      <img
        src={getAvatarUrl(createSupabaseComponentClient(), avatarUrl)}
        alt=""
        className={`avatar ${className ?? ""}`}
      />
    );
  }
  const { colors, paths } = avatarFor(id);
  return (
    <svg
      aria-hidden="true"
      className={`avatar avatar-person ${className ?? ""}`}
      viewBox={AVATAR_VIEW_BOX}
      shapeRendering="crispEdges"
    >
      {paths.map(({ key, d }) => (
        <path key={key} d={d} fill={colors[key]} />
      ))}
    </svg>
  );
}
