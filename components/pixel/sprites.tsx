/** Building blocks shared by the pixel scenes. */
import { ART, BAR_COLORS, type ArtName, type Paths } from "./bar-art";
import {
  drawPerson,
  PERSON_HEIGHT,
  PERSON_WIDTH,
  personColors,
  POSSES,
  spriteId,
  type Facing,
} from "./people";
import { gridToPaths } from "./pixel-art";

const FACINGS: Facing[] = ["front", "back"];
const SPRITES = POSSES.flatMap((posse, p) =>
  posse.flatMap((person, m) =>
    FACINGS.map((facing) => ({
      id: spriteId(p, m, facing),
      colors: personColors(person),
      paths: gridToPaths(drawPerson(person, facing)),
    })),
  ),
);

/** Defines every drawing once, so scenes can reuse them with <use>. */
export function SpriteSheet({ people = true }: { people?: boolean }) {
  const paths = (list: Paths, colors: Record<string, string>) =>
    list.map(({ key, d }) => <path key={key} d={d} fill={colors[key]} />);
  return (
    <svg width="0" height="0" className="absolute">
      {people && SPRITES.map(({ id, colors, paths: list }) => (
        <symbol key={id} id={id} viewBox={`0 0 ${PERSON_WIDTH} ${PERSON_HEIGHT}`}>
          {paths(list, colors)}
        </symbol>
      ))}
      <defs>
        {Object.entries(ART).map(([name, list]) => (
          <g key={name} id={`art-${name}`}>
            {paths(list, BAR_COLORS)}
          </g>
        ))}
      </defs>
    </svg>
  );
}

type At = { x?: number; y?: number; className?: string };

export function Art({ name, ...at }: { name: ArtName } & At) {
  return <use href={`#art-${name}`} {...at} />;
}

export type Who = [posse: number, member: number];

export function Guest({ who: [p, m], facing = "front", x, y }: { who: Who; facing?: Facing; x: number; y: number }) {
  return (
    <use
      className="person"
      href={`#${spriteId(p, m, facing)}`}
      x={x}
      y={y}
      width={PERSON_WIDTH}
      height={PERSON_HEIGHT}
    />
  );
}

/** Someone on a stool, seen from behind. */
export function Seated({ who, x, y }: { who: Who; x: number; y: number }) {
  return (
    <>
      <Guest who={who} facing="back" x={x} y={y} />
      <Art name="stool" x={x} y={y + 18} />
    </>
  );
}

export function Scene({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  return (
    <svg
      className="scene"
      viewBox={`0 0 ${width} ${height}`}
      style={{ "--w": width, "--h": height } as React.CSSProperties}
      shapeRendering="crispEdges"
    >
      {children}
    </svg>
  );
}
