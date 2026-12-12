# House of Ideas

Website for **House of Ideas**, the scientific club of the University of Algiers 3 — turning students' ideas into projects.

Live domain: [houseofideas.club](https://www.houseofideas.club)

## Technologies Used

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router
- **3D & Motion:** Three.js, React Three Fiber, GSAP, Lenis, Motion
- **Backend / Data:** Supabase (with static fallback snapshot in `src/content/snapshot.ts`)
- **Hosting:** Vercel

## Development

```bash
npm install
npm run dev
npm run build
```

Optional environment variables for live Supabase sync and forms:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

See [docs/REMAKE.md](docs/REMAKE.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for architecture details and third-party attribution.
