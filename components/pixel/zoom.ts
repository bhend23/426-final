/** Camera moves between pages: zoom in on one thing while the rest fades away. */

const FRAMES = 60;
const DURATION = 2200;
const TIMING = { duration: DURATION, fill: "forwards" } as const;

const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const isShown = (element: Element) => element.getClientRects().length > 0;
const prefersStillness = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The next page fades in from the same color, so the last frame is empty. */
const fadeOutLast = (element: Element) =>
  element.animate([{ opacity: 1 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], TIMING);

/** Hides everything on the stage that isn't above its .cover. */
const fadeInCover = (stage: Element) =>
  stage
    .querySelector(".cover")
    ?.animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }],
      TIMING,
    );

/** Moves the camera until `target` fills the screen. Resolves when it's done. */
function zoomIn(stage: HTMLElement, target: Element) {
  const from = target.getBoundingClientRect();
  const area = stage.getBoundingClientRect();
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  const dx = window.innerWidth / 2 - x;
  const dy = window.innerHeight / 2 - y;
  const zoom = Math.max(window.innerWidth / from.width, window.innerHeight / from.height);

  stage.style.transformOrigin = `${x - area.left}px ${y - area.top}px`;
  const frames = Array.from({ length: FRAMES + 1 }, (_, i) => {
    const t = easeInOut(i / FRAMES);
    // Multiplying by the same amount each frame looks like a constant speed
    return { transform: `translate(${dx * t}px, ${dy * t}px) scale(${zoom ** t})` };
  });
  return stage.animate(frames, TIMING).finished;
}

/** Login to home: the dive bar, in on one table of friends. */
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
    .filter(isShown)
    .sort((a, b) => fromCenter(a) - fromCenter(b));
  if (!bar || !table || prefersStillness()) return;

  table.style.zIndex = "2"; // above the cover
  fadeInCover(bar);
  fadeOutLast(table);
  await zoomIn(bar, table);
}

/** Home to another page: from your seat, in on one of the signs on the wall. */
export async function zoomToSign(name: string) {
  const scene = document.querySelector<HTMLElement>(".table-scene");
  // Phones only have room for the OPEN sign
  const signs = [name, "open"].map((n) =>
    document.querySelector<HTMLElement>(`[data-sign="${n}"]`),
  );
  const sign = signs.find((element) => {
    if (!element) return false;
    const { left, right } = element.getBoundingClientRect();
    return left >= 0 && right <= window.innerWidth;
  });
  if (!scene || !sign || prefersStillness()) return;

  sign.style.zIndex = "2"; // above the cover
  fadeInCover(scene);
  document.querySelector(".back-to-login")?.animate([{}, { opacity: 0, offset: 0.3 }, { opacity: 0 }], TIMING);
  // Pulls the sign into focus
  sign.animate([{}, { filter: "blur(0)", offset: 0.4 }, { filter: "blur(0)" }], TIMING);
  fadeOutLast(sign);
  await zoomIn(scene, sign);
}

/** Home to the tab: pull the wallet off the table. */
export async function zoomToWallet() {
  const scene = document.querySelector<HTMLElement>(".table-scene");
  const wallet = document.querySelector<HTMLElement>("[data-wallet]");
  if (!scene || !wallet || prefersStillness()) return;

  wallet.style.zIndex = "2";
  fadeInCover(scene);
  document.querySelector(".back-to-login")?.animate([{}, { opacity: 0, offset: 0.3 }, { opacity: 0 }], TIMING);
  fadeOutLast(wallet);
  await zoomIn(scene, wallet);
}
