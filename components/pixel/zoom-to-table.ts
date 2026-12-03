/** Zooms the dive bar in on one table of friends while the rest fades away. */
import { GROUP_WIDTH, ROW_HEIGHT } from "./bar-art";

const FRAMES = 60;
const DURATION = 2200;

const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

export async function zoomToTable() {
  const bar = document.querySelector<HTMLElement>(".dive-bar");
  // The table appears more than once, and some copies are off screen or hidden
  const fromCenter = (element: Element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return Math.hypot(
      left + width / 2 - window.innerWidth / 2,
      top + height / 2 - window.innerHeight / 2,
    );
  };
  const [table] = [...document.querySelectorAll<HTMLElement>("[data-posse-table]")]
    .filter((element) => element.getClientRects().length > 0)
    .sort((a, b) => fromCenter(a) - fromCenter(b));
  const stillness = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!bar || !table || stillness) return;

  const from = table.getBoundingClientRect();
  const area = bar.getBoundingClientRect();
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  const dx = window.innerWidth / 2 - x;
  const dy = window.innerHeight / 2 - y;
  const px = from.width / GROUP_WIDTH;
  const zoom = Math.max(
    window.innerWidth / (GROUP_WIDTH * px),
    window.innerHeight / (ROW_HEIGHT * px),
  );

  table.style.zIndex = "2"; // above .bar-fade
  bar.style.transformOrigin = `${x - area.left}px ${y - area.top}px`;
  const frames = Array.from({ length: FRAMES + 1 }, (_, i) => {
    const t = easeInOut(i / FRAMES);
    // Multiplying by the same amount each frame looks like a constant speed
    return { transform: `translate(${dx * t}px, ${dy * t}px) scale(${zoom ** t})` };
  });

  // Everything but the table fades out, then the table does too. The home page
  // fades in from the same color.
  const options = { duration: DURATION, fill: "forwards" } as const;
  bar.querySelector(".bar-fade")?.animate(
    [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }],
    options,
  );
  table.animate([{ opacity: 1 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], options);
  await bar.animate(frames, options).finished;
}
