/**
 * The daily game's backdrop: a pint you sink into, one drink at a time. The
 * camera follows --depth (0 to 7), set on .game-screen.
 */
import { BEERS, ditherDataUri, foamDataUri } from "@/components/pixel/pint-art";
import { brickDataUri } from "@/components/pixel/bar-art";
import { WallSign } from "@/components/pixel/neon-sign";
import { STAGES } from "./stages";

const BRICK = brickDataUri();
const FOAM = foamDataUri();
const DITHER = BEERS.map(ditherDataUri);

const BUBBLES = [4, 11, 19, 26, 33, 41, 48, 57, 63, 72, 79, 86, 93, 97];

export default function Pint() {
  return (
    <div className="pint" aria-hidden="true">
      <div className="pint-world">
        <div className="pint-wall" style={{ backgroundImage: BRICK }}>
          <WallSign name="beer" className="pint-sign pint-sign-left" />
          <WallSign name="cocktail" className="pint-sign pint-sign-right" />
        </div>
        <div className="pint-foam" style={{ backgroundImage: FOAM }} />
        {BEERS.map((color, i) => (
          <div key={color} className="pint-beer" style={{ backgroundColor: color }}>
            {i > 0 && <div className="pint-dither" style={{ backgroundImage: DITHER[i - 1] }} />}
          </div>
        ))}
        {STAGES.slice(1).map(({ milestone }, i) => (
          <p
            key={milestone}
            className={`pint-milestone ${i % 2 ? "pint-milestone-right" : ""}`}
            style={{ "--at": i + 1 } as React.CSSProperties}
          >
            {milestone}
          </p>
        ))}
      </div>
      <div className="pint-bubbles">
        {BUBBLES.map((x, i) => (
          <i key={x} style={{ left: `${x}%`, "--i": i } as React.CSSProperties} />
        ))}
      </div>
      <div className="pint-scanlines" />
    </div>
  );
}
