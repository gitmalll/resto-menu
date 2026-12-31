# AGENTS.md — Maison Nocturne Tasting Menu

Handoff context for AI coding agents working in this repository.

## Project

Private birthday dinner menu deck built with Astro, Tailwind CSS v4, and TypeScript.

- Working directory: `C:\resto-menu`
- Node requirement: `>=22.23.4` (`.nvmrc` pins `22.23.4`)
- Package manager: npm (`package-lock.json`)
- Build command: `npm run build` (`astro check && astro build`)
- Other scripts: `npm run dev`, `npm run preview`, `npm run check`
- No e2e test suite. Verify changes with `npm run build` only unless asked otherwise.
- `README.md` is older Indonesian documentation and may lag behind the current implementation; treat this file and `src/` as source of truth.

## Non-negotiable design constraints

Preserve these when editing:

- Palette: ink `#0f0e0c`, ivory `#f0e9dc`, brass `#c9a45c`. Supporting tokens in `src/styles/global.css`: surface `#171512`, muted `#b9ae9c`, line tokens.
- Fonts: `Cormorant Garamond` for display/serif and `Jost` for body/UI, loaded locally via `@fontsource` in `src/layouts/BaseLayout.astro`.
- Existing deck navigation and accessibility: keyboard arrows, swipe, progress bar, `aria-disabled` edge controls, `aria-pressed` choice toggles, live regions, native dialogs, visible focus, 44px touch targets, reduced-motion support.
- Existing local photos in `public/images/` stay valid and intact.
- Brand: `Maison Nocturne`, subtitle `Private Tasting · Table 01`.

## Current structure

```text
public/images/
  cake.png              # used by Course III (Celebration Cake)
  icecream.jpg          # currently unused
  nasi.png              # used by House Fried Rice
  onion-rings.jpg       # used by Course I (Golden Trio)
  pasta.jpg             # currently unused
  placeholder-dish.svg  # fallback placeholder
  steak.png             # used by Course II (Black Pepper Beef)
  velvet-red.jpg        # used by Closing (House Pours & Pairings)
src/
  components/
    ClosingCard.astro
    CourseCard.astro
    DeckOverview.astro
    Footer.astro
    Header.astro        # brand, subtitle, Photobooth trigger
    MenuDeck.astro      # deck shell, progress, controls, mounts scripts
    OpeningCard.astro
    Photobooth.astro    # modal markup for photobooth
  data/menu.json
  layouts/BaseLayout.astro
  pages/index.astro
  scripts/
    course-choice.ts    # toggles Course II options
    deck.ts             # deck navigation, swipe, transitions, overview dialog
    photobooth.ts       # camera, countdown, canvas composition, PNG export
  styles/global.css     # Tailwind theme, deck styles, photobooth styles, reduced motion
  types/menu.ts
```

## Menu data

All deck content is in `src/data/menu.json`, typed by `src/types/menu.ts`:

- `opening`: `eyebrow`, `title`, `subtitle`. Current title: `Maison Nocturne`; subtitle: `Private Tasting · Table 01`.
- `courses[]`: each has `id`, `course` (Roman numeral), `role`, `name`, `description`, `photo`, `photoAlt`, optional `allergen`, `finishNote`, `choicePrompt`, `options[]`.
- `options[]`: `label`, `name`, `description`, `allergen`, `photo`, `photoAlt`. Course-level `name`, `description`, `allergen`, `photo`, `photoAlt` should mirror the first option.
- `closing`: `eyebrow`, `title`, `note`, optional `photo`, `photoAlt` (currently `/images/velvet-red.jpg`).

Current menu:

1. Course I — Appetizer & Sides: **Golden Trio** (onion rings, shoestring fries, cocktail sausages, house dip). Photo: `/images/onion-rings.jpg`.
2. Course II — Main Course: choice prompt `Would you prefer savory or comfort?`
   - Savory: **Black Pepper Beef** (`/images/steak.png`)
   - Comfort: **House Fried Rice** (`/images/nasi.png`)
3. Course III — Dessert: **Celebration Cake** (`/images/cake.png`).
4. Closing — House Pours & Pairings: Velvet Red mocktail, chilled sweet iced tea, still mineral water.

Deck card count is computed as `courses.length + 2`; adding/removing courses updates progress and the "View all" list automatically. Update hard-coded copy (meta title/description, README claims) manually if course count changes.

## Deck behavior

`src/scripts/deck.ts`:

- Previous/Next and ArrowLeft/ArrowRight navigate slides; edge buttons use `aria-disabled="true"` and remain focusable.
- Pointer/swipe threshold 48px; vertical gestures scroll the page.
- Animates height/crossfade with Web Animations API unless `prefers-reduced-motion: reduce`.
- `View all` opens a native `<dialog>`; arrow keys are ignored while any `dialog[open]` exists.
- `Back to start` returns to slide 0.

`src/scripts/course-choice.ts`:

- Toggles between Course II options using `aria-pressed` buttons.
- Crossfades panels and photos, updates slide `aria-label`, overview text, and live-region status.
- Without JS, the first option (`Savory` / Black Pepper Beef) is rendered.

## Photobooth

Client-side only; no backend upload. Implemented in `src/components/Photobooth.astro`, `src/scripts/photobooth.ts`, and styles in `src/styles/global.css`.

- Trigger: `[data-photobooth-open]` in `Header.astro`.
- Modal: native `<dialog data-photobooth>` labeled by `#photobooth-title`.
- Layouts (`[data-photobooth-layout]`): `4` 2x2 grid (default), `5` 4-photo vertical strip, `1` single, `2` vertical stack, `3` vertical strip.
- Canvas dimensions: grid `1080x1420`, strip4 `900x2800`, single `1080x1500`, stack `1080x1900`, strip3 `900x2400`; shared `CELL_GAP = 24`, `CELL_RADIUS = 6`.
- Footer band uses 23-25% of canvas height: left-aligned serif title + italic subtitle + compact metadata line, with reserved right ornament space.
- Empty preview slots show local sample framing from `public/images/`; exports still require all slots captured or uploaded.
- Frames (`[data-photobooth-frame]`): rendered with editorial caption area, botanical/line ornaments, and generous bottom spacing.
  - `noir` — "Noir Gold": `#0f0e0c` background, `#c9a45c` photo borders/accents, `#f0e9dc` text, layered rose-and-leaf corner/right-edge ornaments.
  - `ivory` — "Ivory Editorial": `#f2ede2` background, `#0f0e0c` text, subtle botanical accent.
  - `film` — "Film Minimal": dark matte `#141210`, subtle line marks and per-cell frame numbers.
- Caption inputs: `[data-photobooth-title]` (default/fallback `Maison Nocturne`), `[data-photobooth-subtitle]` (default `& Celebration`), and optional `[data-photobooth-footer-line]` (prefilled with `TABLE 01 · DD.MM.YYYY · PRIVATE TASTING`; omitted from export when cleared). Changing any redraws the preview; exports use current values.
- Flow:
  - Opening asks for `getUserMedia` (video only) and shows mirrored live preview.
  - Capture sequence runs a 3-second countdown per slot, grabs a frame to an offscreen canvas, and stores a JPEG data URL.
  - Each slot has Retake/Capture and a per-slot `Upload` file input fallback (also shown when camera permission is denied).
  - Reset clears all slot captures.
  - Download PNG composites layout + frame on an HTML5 canvas and triggers a one-click PNG download named `maison-nocturne-photobooth-{layoutSlug}-{frame}.png`.
  - Camera tracks are stopped on dialog close and `pagehide`.
- Accessibility: native dialog focus handling, live status region, labeled 44px controls, CSS transitions disabled under reduced motion (countdown remains functional).
- Canvas fonts use `"Cormorant Garamond"` / `"Jost"` already loaded by the page.

## Change guidelines

- Use specialized file tools, not shell redirection, for file edits.
- Keep code comment-free unless comments are explicitly requested; existing code has minimal comments.
- Use existing CSS custom properties / `@theme` tokens instead of introducing new palette colors.
- After edits, run `npm run build` and report results. Do not run e2e suites unless requested.
- Do not commit unless explicitly asked.
