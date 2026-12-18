<div align="center">

<img src="public/brand/hoi-logo.svg" alt="House of Ideas Logo" width="84" />

# House of Ideas

**Turning students' ideas into projects — Official Website for the Scientific Club of the [University of Algiers 3](https://www.univ-alger3.dz/en/)**

[![Live Site](https://img.shields.io/badge/Live-houseofideas.club-7f11e0?style=for-the-badge)](https://www.houseofideas.club/)
[![React 19](https://img.shields.io/badge/React-19-140f1e?style=for-the-badge&logo=react&logoColor=61dafb)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-140f1e?style=for-the-badge&logo=typescript&logoColor=3178c6)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-140f1e?style=for-the-badge&logo=threedotjs&logoColor=ffd524)](https://threejs.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-140f1e?style=for-the-badge&logo=vite&logoColor=ffd524)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-140f1e?style=for-the-badge&logo=tailwindcss&logoColor=38bdf8)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-140f1e?style=for-the-badge&logo=supabase&logoColor=3ecf8e)](https://supabase.com/)

<br />

<img src="docs/readme/hero.png" alt="House of Ideas Hero — 3D Logo & Particle Cloud" width="100%" />

</div>

---

## Overview

The **House of Ideas** platform combines a real-time 3D WebGL particle universe with an editorial club showcase, interactive lookbooks, and live event/workshop registrations.

Its architecture separates a fixed, lazy-loaded Three.js background world from a complete DOM content layer so every route stays fast, accessible, and responsive across desktop browsers, iPhones, and Android phones.

---

## Visual Showcase

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/readme/departments.png" alt="Pinned 6-Department Stage with Particle Glyphs" />
      <br />
      <strong>Departments Stage</strong> — Pinned cuts with full-screen ambient particles, department-tinted WebGL backgrounds, and morphing 3D glyphs
    </td>
    <td width="50%" align="center">
      <img src="docs/readme/events-folder-closed.png" alt="Interactive Frosted Folder Events Lookbook" />
      <br />
      <strong>Events Archive</strong> — Frosted plastic archive folder over the particle horizon that unclips, swings open 180°, and fans out events when clicked
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/readme/workshops.png" alt="Workshops Hall with Golden Cursor Badge" />
      <br />
      <strong>The Hall of Workshops</strong> — Editorial paper contrast act with expandable syllabi, registration modals, and hover cursor badges
    </td>
    <td width="50%" align="center">
      <img src="docs/readme/mobile-hero.png" alt="Mobile Hero with OffscreenCanvas WebGL Worker" width="240" />
      <br />
      <strong>Mobile Experience</strong> — Off-main-thread <code>OffscreenCanvas</code> WebGL worker keeping intro animations smooth on mobile devices
    </td>
  </tr>
</table>

---

## Highlights & Interactive Acts

- **3D Blender Logo & Particle Arrival:** Converts the club's 3D emblem (`public/models/hoi-logo.glb`) into a dual-layer solid mesh and particle swarm that gathers on first visit and dissolves into an interactive starfield.
- **Six Departments Stage:** Scroll-pinned showcase covering *Human Resources*, *Information Technologies*, *External Relations*, *Internal Activities*, *Secretariat*, and *Marketing* — each with its own SVG-sampled particle formation and accent-tinted WebGL backdrop.
- **Interactive Frosted Folder Lookbook:** Custom spring-driven binder (`src/components/FrostedFolder.tsx`) displaying past events with direct links to full event pages (`/events/:id`), guests, and sponsors.
- **Hall of Workshops & Trainings:** Accordion-based workshop index, live registration dialogs with Zod validation, and training cards (`DiscCascade` + `Formations`).
- **Live Club Backend (Supabase):** Syncs live events, workshops, trainings, tutors, guests, sponsors, and accepted reviews from Supabase with instant static snapshot hydration (`src/content/snapshot.ts`), plus live form submissions for event/workshop applicants, reviews, and the newsletter.

---

## Device-Adaptive 3D Engine

To keep 60 FPS responsiveness without sacrificing visual identity, [src/world/tier.ts](src/world/tier.ts) and [src/App.tsx](src/App.tsx) adapt the WebGL execution path by device class:

| Device Class | Tier Assignment | Rendering Engine | Particle Budget (`hero / cuts / peak`) |
|---|---|---|---|
| **Desktop / Laptop** | `Tier 2` (or `Tier 1` on `<= 2 GB` RAM / `<= 2` cores / reduced motion) | Main-thread React Three Fiber (`World.tsx`) | `9k / 14k / 20k` (`Tier 2`) · `5k / 8k / 11k` (`Tier 1`) |
| **iPhone (Modern 3x OLED, `>= 390pt`)** | `Tier 2` | `OffscreenCanvas` Web Worker (`engine.worker.ts`) | `9k / 14k / 20k` (auto-scales via `PerformanceMonitor`) |
| **iPhone (Compact / 2x Retina)** | `Tier 1` | `OffscreenCanvas` Web Worker (`engine.worker.ts`) | `5k / 8k / 11k` (falls back to `World.tsx` if unsupported) |
| **Android (`> 4 GB` RAM & `>= 6` cores)** | `Tier 1` | `OffscreenCanvas` Web Worker (`engine.worker.ts`) | `5k / 8k / 11k` |
| **Android (`<= 4 GB` RAM or `< 6` cores)** | `Tier 0` | Static still composition (no WebGL overhead; interactive DOM & folder animations stay active) | — |

> Append `?tier=0`, `?tier=1`, or `?tier=2` to any URL to preview a specific tier manually.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Framework & Routing** | React 19, TypeScript 5.7, Vite 8, React Router 8 |
| **Styling & Typography** | Tailwind CSS v4, Plus Jakarta Sans, DM Sans, DM Mono |
| **3D Graphics & Shaders** | Three.js `0.186`, React Three Fiber, Drei, Custom GLSL Particle Shaders, `OffscreenCanvas` Workers |
| **Motion & Scrolling** | GSAP + ScrollTrigger, Lenis Smooth Scroll, Motion |
| **Validation & Backend** | Zod 4, Supabase (`@supabase/supabase-js`) |
| **Deployment** | Vercel (`vercel.json`) |

---

## Project Structure

```text
├── docs/
│   ├── REMAKE.md               # Architecture & third-party adaptation details
│   └── readme/                 # README showcase screenshots
├── public/
│   ├── brand/                  # Club SVG logo mark & favicons
│   ├── models/                 # 3D Blender emblem (hoi-logo.glb)
│   └── photos/                 # Club photography
├── src/
│   ├── components/             # Chrome, Footer, FrostedFolder, DiscCascade, Forms, Rail, CursorBadge
│   ├── content/                # Club departments & static Supabase snapshot fallback
│   ├── lib/                    # Supabase client, live data store, Zod form validation, Cloudinary helper
│   ├── pages/                  # Home, EventsPage, EventPage, WorkshopsPage, NotFound
│   ├── scroll/                 # Lenis + GSAP ScrollTrigger synchronization
│   ├── sections/               # All homepage acts (Hero → About → Numbers → Departments → Spotlight → Events → Workshops → Trainings → Partners → Reviews → Close)
│   └── world/                  # Three.js formations, shaders, device tiers & OffscreenCanvas worker engine
├── THIRD_PARTY_NOTICES.md
└── vercel.json
```

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start local development server (port 8443)
npm run dev

# 3. Build for production
npm run build

# 4. Preview production build locally
npm run preview
```

### Optional Environment Overrides

Live Supabase sync and forms are pre-configured in [src/lib/supabase.ts](src/lib/supabase.ts) using the club's public URL and publishable client key. To point a build at a different Supabase project, create `.env.local`:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

---

## Club & Links

- **Live Website:** [houseofideas.club](https://www.houseofideas.club/)
- **University:** [University of Algiers 3](https://www.univ-alger3.dz/en/)
- **Socials:** [Instagram](https://www.instagram.com/club_houseofideas/) · [Facebook](https://www.facebook.com/profile.php?id=61552555332858&mibextid=LQQJ4d) · [TikTok](https://www.tiktok.com/@clubhouseofideas) · [LinkedIn](https://www.linkedin.com/company/house-of-ideas-club)
- **Contact:** [hoi.univalger3@houseofideas.club](mailto:hoi.univalger3@houseofideas.club)

See [docs/REMAKE.md](docs/REMAKE.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for architecture notes and third-party notices.
