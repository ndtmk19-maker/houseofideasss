# House of Ideas — website remake

A complete rebuild of [houseofideas.club](https://www.houseofideas.club/) for the House of Ideas scientific club of
the University of Algiers 3. Its only creative and technical references are **Micro Club** (microclub.info,
`MicroClub-USTHB/mc-website`) and **VIC ENP** (vic-enp.com, `puIad/vic-enp`). Content, branding and functionality come
from the original project (`hoiunivalger3-rgb/House-of-Ideas-Club`).

> **Usage rights — must be resolved before publishing.** Neither reference repository carries an open-source
> licence. VIC ENP's README states that its code is all rights reserved; Micro Club's repository has no licence file.
> This remake adapts their *code* (no logos, photos, fonts or copy of either club were copied). Get written
> permission from both clubs, or replace the adapted modules listed below, before distributing or deploying.

## Run it

```sh
pnpm install
pnpm dev        # Vite dev server
pnpm build      # production build in dist/
```

Optional environment variables (Vite exposes `VITE_*` to the browser; the anon/publishable key is public by design):

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | The club's Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Its anon / publishable key |

Without them the site renders from `src/content/snapshot.ts` and every form reports that it is not connected yet
instead of failing silently. With them, content refreshes live from the same tables and the forms insert into them.

Debug switches: `?tier=0|1|2` forces a device tier (0 = no WebGL, the still page).

## What was preserved from the original project

| Original | Now |
|---|---|
| Supabase tables `events`, `workshops`, `formations`, `reviews`, `tutors`, `guests`, `sponsors`, `event_guest`, `event_sponsors` | Same queries and joins, `src/lib/data.ts` (live) with an authentic snapshot fallback |
| Event and workshop registration (`validateform-action.ts`, zod) | Same fields, same rules, same tables (`eventapplicants`, `applicants`), `src/lib/forms.ts` |
| Newsletter opt-in on registration | Works now (the original never sent its checkbox value) → `newsletter` table |
| Newsletter form (`news-letter.tsx`) | `newsletter` table |
| Review form (`review-form.tsx`) | `reviews` table; shows once the club sets `isaccepted` |
| Email check route (`api/validate-email`) | Its disposable-domain list runs client-side; the MX lookup needs a server and is not ported (see limitations) |
| Pages `/`, `/Events`, `/Events/:id`, `/Workshops` | `/`, `/events`, `/events/:id`, `/workshops` (matching is case-insensitive, so the old URLs still resolve) |
| Logo (`NewHiIcon` SVG), favicon, contact, socials, departments and their services, welcome text, tagline | Unchanged, `public/brand/hoi-logo.svg`, `src/config.ts`, `src/content/departments.ts` |

The snapshot was read from the club's public REST API (the same key the live site ships). It contains no applicant or
newsletter rows, only accepted reviews, and drops the sponsor test row `asdasd` and a duplicate.

## The 3D logo

`club_logo_3d.blend` (Blender 5, zstd-compressed) was converted without Blender by a small SDNA reader
(`docs/research/blend-*.py`): five meshes (`SM_Logo_Brain_Core`, `_BranchTop`, `_BranchBottom` in
`MAT_Logo_GoldBrain`; `SM_Logo_Shield_Hands`, `SM_Logo_Base_Diamond` in `MAT_Logo_PurpleShield`), object locations
applied, Z-up turned to Y-up, written to `public/models/hoi-logo.glb` (343 KB). The file's four lights
(`LGT_Key_Main`, `LGT_Fill_Soft`, `LGT_Rim_Back`, `LGT_Rim_Gold`) are re-created in `src/world/World.tsx`; the
`TXT_Word_HOUSE/OF/IDEAS` text objects become the DOM wordmark under the logo in the close.

## Architecture

Vite + React 19 + TypeScript + Tailwind v4 (VIC's stack), with Lenis + GSAP ScrollTrigger (VIC), React Three Fiber +
drei + three 0.186 (VIC), Motion (Micro Club), react-router.

**Two layers** (VIC `docs/architecture.md`): the content layer is plain DOM and complete on its own; the world layer
is one lazy canvas fixed behind it (`src/world/World.tsx`, its own 300 KB gzip chunk), requested on the frame after
first paint, wrapped in an error boundary, dropped on context loss. Tier 0 (no WebGL, reduced motion, save-data, ≤2 GB
memory) renders still compositions: the static logo, the departments as a list.

```
scroll (Lenis) → act ranges ([data-act], [data-pin]) → world store {act, progress, hero, pointer}
                                                          ↓
                                      score.ts → two formations + blend → field shader (useFrame)
```

The journey and what the field holds:

| Act | Section | World |
|---|---|---|
| top | Hero, the club's tagline | points stream in, gather on the 3D logo's surface, the solid logo materialises |
| about | Micro Club's photo spiral of HOI posters, the welcome text typed in | logo breaks into the idea cloud, which turns |
| numbers | Roulette figures from the database | the cloud tightens |
| departments (pinned) | door + six hard cuts + exit, picker | house glyph, then each department's glyph with a flash |
| spotlight (pinned) | latest event | the field resolves into its poster, the photo fades in over its points |
| events | the 21st.dev frosted folder: the event posters filed inside, opened onto the table, each print links its event | horizon floor through the transparent table |
| workshops | light act, Micro Club's hall-of-projects table | covered: render loop idles |
| formations, partners, reviews | sticky wipe gallery, marquees, review reel + form | horizon back to cloud |
| close | newsletter | the cloud regathers into the logo; a subscription sends a ring through it |

## Design system (`src/index.css`)

- **Colour**: night `#0B0812` / `#140F1E`, the logo's gold `#FFD524` and violet `#7F11E0`, lilac `#B58CFF`; one light
  act on paper `#F2EEE6`. Body on night `#ECE7F3`, captions `#A89FB8`.
- **Type**: Plus Jakarta Sans (display: 800 for statements, 200–300 uppercase for section titles) and DM Sans (body)
  — Micro Club's pair, SIL OFL — plus DM Mono for eyebrows and the original site's terminal voice.
  Scale tokens `--t-mega … --t-cap` (VIC's signed scale, re-cut).
- **Space and grid**: `--rail`, `--gut`, `--edge`, `--bar`; 90 rem container; hairlines `--line`.
- **Shape**: square boxes and hairline borders everywhere (Micro Club); no rounded cards, no glass panels.
- **Motion**: `--ease-out-expo`, `--ease-out-quart`, `--ease-in-out-quart` (Micro Club); peel 0.9 s staggered 55 ms
  (VIC); hard cuts with a 0.17 s flash and a three-step chromatic split (VIC); wipes by `clip-path`.
- **Buttons**: square, a fill wiping in from the left on hover; gold for the one call to act per view.
- **Accessibility**: skip link, semantic landmarks, every decorative layer `aria-hidden`, scroll-typed and peeled text
  duplicated for screen readers, `aria-expanded`/`inert` on accordions, the menu and dialog closing on Escape with focus
  managed, `prefers-reduced-motion` honoured live, gold focus ring.

## Provenance: reused and adapted code

### From VIC ENP (`puIad/vic-enp`)

| This project | Source | Change |
|---|---|---|
| `src/world/World.tsx` field shader, `makeField`, frame loop, pointer, PerformanceMonitor ladder | `src/world/World.tsx` | ported; added the arc-in-flight term, the solid logo, HOI keys; removed "your point", worker builds, logo boxes |
| `src/world/formations.ts` (`build`, `place`, `cloud`, `arrive`, `photoGrid`) | `src/world/formations.ts` | ported; new shapes: `logo` (mesh), `glyph`, `horizon`, `photo` to a measured rect |
| `src/world/cloud.ts` | `src/world/cloud.ts` | ported, placement re-tuned |
| `src/world/sample.ts` (`spread`, image loading) | `src/world/logo.ts`, `src/world/sample.ts` | ported; added `sampleMesh`, `sampleGlyph` |
| `src/world/score.ts` | `src/world/score.ts` | architecture kept, choreography rewritten |
| `src/world/store.ts`, `steps.ts`, `tier.ts`, `ripple.ts`, `loop.ts` | same names | ported, trimmed |
| `src/scroll/smooth.ts` | `src/scroll/smooth.ts` | Lenis + GSAP ticker + act measuring kept; "the catch" not ported |
| `src/components/Peel.tsx`, peel/split CSS | `src/components/Peel.tsx`, `src/sections/stages.css` | ported |
| `src/components/Rail.tsx` | `src/components/Rail.tsx` | simplified (no sub-dots, no phone hold sheet) |
| `src/sections/Departments.tsx` | `src/sections/DepartmentsStage.tsx`, `src/sections/stage.ts` | adapted |
| `src/sections/Spotlight.tsx` | `src/sections/ClubLifePeak.tsx` (photo resolve), `src/lib/useScrub.ts` | adapted |
| grain, vignette, two-layer and tier pattern | `src/index.css`, `docs/architecture.md` | ported |
| `src/lib/motion.ts` | `src/lib/motion.ts` | ported |

### From Micro Club (`MicroClub-USTHB/mc-website`)

| This project | Source | Change |
|---|---|---|
| `src/components/RevealText.tsx`, `.rv-char` | `src/components/about/reveal-text.tsx` | ported |
| `src/sections/About.tsx` spiral | `src/components/about/photo-spiral.tsx`, `spiral-scroll.tsx`, `src/sections/about.tsx` | merged into one component, HOI photos |
| `src/components/Roulette.tsx` | `src/components/statistics/roulette-number.tsx` | one drum per digit |
| `src/components/SlantedImage.tsx`, `.slant` | `src/components/featured-events/slanted-image.tsx` | photo counter-skewed inside the frame |
| `src/components/CursorBadge.tsx` | `src/components/featured-events/cursor-badge.tsx` | generalised to any `[data-badge]`, optional image |
| `src/sections/EventsChain.tsx` | `src/components/featured-events/event-chain.tsx` (concept) | horizontal GSAP-pinned track |
| `src/sections/WorkshopsHall.tsx` | `src/sections/featured-projects.tsx`, department-panels accordion | adapted |
| `src/sections/Partners.tsx`, `.marquee` | `src/components/trusted-by/logo-marquee.tsx` | CSS loop |
| `src/components/Chrome.tsx` | `src/components/site-menu/*` (corner pair, wordmark fold, wipe panel) | adapted |
| `src/components/Footer.tsx` | `src/components/layout/site-footer.tsx` | adapted |
| `src/lib/easing.ts`, `--ease-*`, `src/lib/cld.ts` | `src/lib/easing.ts`, `globals.css`, `src/lib/cloudinary.ts` | ported / re-implemented |

### New in this project

3D-logo pipeline (`.blend` → GLB) and the solid/points dissolve; `sampleMesh`; department glyph formations from lucide
geometry (`src/world/glyphs.ts`); the horizon; poster resolve into a measured DOM frame; `Formations` sticky wipe
gallery; the review reel; `Dialog`; forms (`src/components/Forms.tsx`); data layer with live refresh; inner pages;
error boundary and still mode.

## Research method

- All four repositories were cloned and read in full where relevant (world, scroll, sections, components, CSS, docs).
- **REA** (`npx rea-agents`, v7) was run against both live sites through a headless Chromium CDP endpoint:
  `list-browser-targets`, `inspect-web-page`, `analyze-web-bundle --fetch-source-maps` (VIC; evidence
  `ev_32c7d645…`, with REA's limitation that two large scripts hit its 30 s per-script deadline) and
  `capture-web-screenshot` at several scroll depths, cross-referenced with the source: the hero icon formation
  (`formations.ts icon`), the department cuts (`DepartmentsStage` + `score.ts` snaps), the peak photo resolve, the
  rail; Micro Club's corner menu, photo spiral and hall of projects.
- The same CDP harness rendered this site with SwiftShader WebGL at 1440×900 and 390×844 for every act
  (`docs/screenshots/`).

## Testing done

- `tsc --noEmit` clean; `pnpm build` clean (main 283 KB gzip, world chunk 300 KB gzip, lazy).
- Every home act, `/events`, `/events/7`, `/workshops`, a 404 and `?tier=0` rendered and inspected, desktop and mobile.
- Review form: client validation messages, then the not-connected message without keys.
- Fixed during testing: a light's read-only `position` crashing the canvas (now isolated by an error boundary);
  Tailwind reading `text-[var(--t-*)]` as a colour; peeled words' clipped shadows; the poster grid outliving a
  budget step; overlapping chain labels; the phone hero logo crowding the headline.

## Limitations

- Usage rights of the adapted reference code (see the top of this file).
- Forms need `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; Supabase row-level security must allow the same inserts
  the original site made with its anon key.
- The original MX-record check (server route) is not reproduced in this static build.
- Frame rate was measured only in software rendering; check on real phones with `?tier=1`.
- No event is currently open for registration, so the registration forms appear only when the club sets
  `isavailable` on an event or workshop.
