# Studio Navpreet Kaur — Architecture Website

Boutique architecture studio site for **Navpreet Kaur**, Kharar, Punjab.
Editorial design, interactive 3D walkthroughs, client booking, and a full admin CMS.

## Stack

- **Next.js 15** (App Router) + TypeScript
- **Tailwind CSS 3** — ivory / ink / terracotta / brass palette + "blueprint mode"
- **Framer Motion 12** — scroll choreography, reveals, page transitions
- **Three.js / react-three-fiber / drei** — wireframe hero, procedural demo house,
  first-person walkthrough (WASD + pointer lock on desktop, joystick on touch),
  day/night lighting, section-cut slider, `.glb` upload support
- **File-backed JSON store** (`.data/db.json`) — zero-dependency DB for bookings,
  projects, journal, custom pages, messages, settings

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

## Routes

| Route | What |
|---|---|
| `/` | Cinematic landing page |
| `/projects`, `/projects/[slug]` | Portfolio + case studies with 3D models |
| `/experience` | Walk through the demo courtyard house or uploaded models |
| `/book` | 3-step consultation booking (no double-bookings) |
| `/journal`, `/journal/[slug]` | Design writing |
| `/contact` | Form, map, WhatsApp |
| `/p/[slug]` | Custom pages built in the admin page builder |
| `/studio` | **Admin console** (bookings, projects, pages, journal, messages, settings) |

## Admin

- URL: `/studio`
- Default password: `navpreet2026` — **change it**: set `ADMIN_PASSWORD` env var.
- Uploads (`.glb` models, images) go to `public/uploads/`.

See `.env.example` for configuration.

## Performance notes

- 3D is lazy-loaded (`next/dynamic`, ssr off) — first paint is pure HTML/CSS.
- One WebGL canvas per page, DPR capped, render loop pauses offscreen.
- Mobile: no scroll-jacking (native swipe galleries), touch joystick walkthrough,
  reduced geometry on low-end devices, static fallbacks without WebGL.
- `prefers-reduced-motion` fully respected.

## Production note

The JSON store is perfect for a single-server deployment (VPS, `next start`).
For serverless hosts (Vercel), swap `lib/store.ts` internals to Postgres/Turso —
the API surface is designed to stay identical.
