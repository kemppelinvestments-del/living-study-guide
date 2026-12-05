# Carter Kemppel app design system (v1, Dec 4 2026)

Shared by every public mission app, the portfolio (carter-kemppel.vercel.app) and the resume site.
Files: `/workspace/handshake_missions/design-system/` → `ds.css` (tokens + components), `theme.js` (dark/light),
`fonts/` (Inter Variable + JetBrains Mono Variable, self-hosted from the `@fontsource-variable/*` npm packages),
`icons.mjs` (generates an inline lucide icon helper: `node icons.mjs check clock ... > public/icons.js`).

## What I took from the references
- **Linear**: near-monochrome UI, one saturated accent, dense but calm type (Inter, tight negative tracking on headings), 1px hairline borders instead of heavy fills, keyboard-crisp focus rings.
- **Vercel dashboard**: zinc/neutral greys, white cards on a #fafafa canvas, status shown as small dot + label chips, sticky translucent top bar, generous whitespace, mono for numbers/IDs.
- **Stripe**: hierarchy through weight and grey levels rather than color; soft layered shadows; tabular numbers for money; polished empty states.
- **Raycast**: dark mode as a first-class citizen (not inverted), subtle inner highlight on primary buttons, rounded 10–14px radii.
- **Notion Calendar**: soft pastel status tints with a matching border, small 22px chips, quiet motion (150–240 ms ease-out).

## Direction: "calm precision"
Neutral surfaces, one accent per app, status colors only for state, motion only to explain what changed.

### Type (Inter Variable; JetBrains Mono for code, IDs, timings)
| token | px | use |
|---|---|---|
| --t-xs | 12 | chips, eyebrows (600, uppercase, +0.06em) |
| --t-sm | 13 | secondary text, labels |
| --t-base | 14 | body/UI default |
| --t-md | 16 | lead text, mobile inputs |
| --t-lg | 20 | section titles |
| --t-xl | 24 | page titles (app) |
| --t-2xl | 32 | stat values |
| --t-3xl | clamp(32–44) | hero h1, -0.032em tracking |
Headings 600 weight, -0.018em. Numbers: `font-variant-numeric: tabular-nums`.

### Spacing: 8px grid
4 (inline only) · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 (`--s-1`…`--s-9`). Card padding 24 (16 on ≤480px). Page gutters 16 mobile / 32 desktop. Max width 1200.

### Color
- Neutrals (zinc): bg #fafafa, surface #fff, surface-2 #f4f4f5, border #e4e4e7, text #09090b, muted #52525b (7.7:1), faint #63636b (≥4.5:1 on surface-2).
- Dark: bg #09090b, surface #111113, border #232327, text #fafafa, muted #a1a1aa.
- **One accent per app** (override only the `--accent*` vars). Default indigo #4f46e5 / dark #818cf8. Front Desk uses emerald (campground ops). Study app uses violet. Portfolio/resume use the default indigo.
- Status (never decorative): ok green, warn amber, bad red, info blue — each has `-soft` fill + `-border`.
- All text pairs must pass WCAG AA (4.5:1 body, 3:1 large). Check with Lighthouse.

### Shape & depth
Radii: 6 controls-small · 10 buttons/inputs · 14 cards · 20 hero panels · 999 chips. Borders 1px `--border`. Shadows soft and layered (`--shadow-xs/sm/md/lg`); never a hard dark shadow.

### Components (classes in ds.css)
`.topbar` (sticky, blurred, 56px) · `.brand` + `.brand-mark` · `.card` / `.card-head` / `.card-pad` · `.btn` + `-primary/-secondary/-ghost/-sm/-lg/-icon` · `.chip` + `-accent/-ok/-warn/-bad/-info` with `.dot` · `.input/.textarea/.select/.label` · `.switch` · `.seg` (segmented control, `aria-pressed`) · `.stat-label/.stat-value` · `.empty` (+ `.empty-icon`) · `.skel` skeleton · `.fade-in`.
Icons: lucide only, 16px (20px for empty states), stroke 1.75, `currentColor`.

### Motion
150 ms (hover/press), 240 ms (state change), 420 ms (enter). Easing `cubic-bezier(.2,.8,.2,1)`. Pipeline/diagram steps: pending (dashed, faint) → running (accent ring + pulse + spinner) → done (check, solid) / amber (recovered) / red (failed). Respect `prefers-reduced-motion`.

### Layout rules
- Mobile first at 390px: single column, no horizontal scroll, tap targets ≥ 36px, inputs 16px font on mobile (no iOS zoom).
- Desktop 1440: content max 1200, two-column where it helps (input left, output right).
- Every app header: brand mark + name, one-line value statement, honest disclosure chip(s) (e.g. "Sample data", "Plain code, not an AI model"), theme toggle, GitHub link.
- Keep every honest disclosure from the original app; style them as a quiet info callout, never hide them.
- Every list has an empty state and a loading state (skeleton or spinner).

### QA checklist before deploy
1. Screenshots at 390×844 and 1440×900 (light; plus one dark) with headless Chrome — review critically, iterate ≥2×.
2. Lighthouse accessibility ≥ 95; no contrast failures.
3. Same Vercel URL returns 200 after deploy; push to the same repo.
4. Cover image 3:2, ≥1200px wide, in deliverables/<slug>/cover.png.
