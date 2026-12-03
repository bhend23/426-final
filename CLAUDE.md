@AGENTS.md

# POSSE

A daily fill-in-the-blank game played in private friend groups. See README.md for structure.

## Design direction: pixel art

All UI is pixel art, like a retro game title screen at night. Friend groups are the heart of the game, so show people.

- Setting: a dive bar at night seen from above (`components/pixel/dive-bar.tsx`, drawings in `bar-art.ts`): neon beer signs, people on stools at the bar, pool, poker, and groups talking over drinks, plus darts, arm wrestling, a brawl, an argument, spills and litter. It should feel crowded and a bit rowdy. Only the bar is a straight line. Groups are scattered at hand-placed, irregular spots with varied sizes and poses; never line them up or use them as a border.
- Home (`app/page.tsx`): logging in zooms into one table (`zoom.ts`), then cuts to a close-up of those friends and more around the table, from your seat, with a blurred wall and no crowd behind (`posse-table.tsx`, drawings in `table-art.ts`). Buttons are things on the table (a beer, a cluster of bottles, a pile of cards) that grow and shake on hover.
- Find, create and your posses (`app/find`, `app/create`, `app/posses`): home zooms into one of the wall's signs, then a brick wall of neon beer signs (`sign-screen.tsx`, `neon-sign.tsx`). Each posse's name glows in its own color. When creating one, its sign lights up as you type.
- The daily game (`app/posses/[id]`, `components/game`): inspired by Krillion's descent, but you sink into a giant pint. Each of the 7 questions is a drink: the beer darkens, the drinker and the prompt text get drunker, and the prompts get filthier. Controls stay still.
- Color tokens live in `styles/globals.css`: dark wood background, white logo with a Carolina blue `#4B9CD3` glow, marigold for the primary action. Use the tokens, not raw hex values.
- Type: Pixelify Sans everywhere (`app/layout.tsx`). The POSSE logo is a bitmap in `components/pixel/logo.tsx`. Only the logo has a soft glow; neon signs get a hard pixel halo instead.
- Art is drawn in code as character grids and rendered by `components/pixel/pixel-art.ts` as crisp SVG. No blurry scaling (except home's out-of-focus backdrop), gradients, or rounded corners; corners are notched.
- Characters come from `components/pixel/people.ts`. Vary skin, hair, clothes, age and accessories; place them in clusters of friends and avoid repeating a face nearby.
- Motion moves in steps, never smooth easing, except the zoom and fade between pages (`zoom.ts`) and sinking into the pint, which the owner wants smooth. Keep idle motion sparse, and respect `prefers-reduced-motion`.
- Keep contrast AA, focus visible, form text at least 16px, and layouts working at 320px wide.

The owner is building slowly, one page at a time. Don't add pages that weren't asked for.
