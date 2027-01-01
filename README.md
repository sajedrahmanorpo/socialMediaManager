<p align="center">
  <img src="assets/logo.svg" alt="Sajed's Studio" width="160">
</p>

<h1 align="center">Sajed's Studio</h1>

<p align="center">
  <b>Multi-platform creator hub demo in React + TypeScript</b><br>
  Facebook · Instagram · YouTube Shorts · TikTok
</p>

<p align="center">
  English
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-61DAFB">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6">
</p>

<p align="center">
  <a href="https://github.com/sajedrahmanorpo/socialMediaManager/archive/refs/heads/main.zip">
    <img alt="Download ZIP" src="https://img.shields.io/badge/Download%20ZIP-e4573d?style=for-the-badge">
  </a>
</p>


---

A social media manager dashboard for publishing and scheduling short videos
(Reels & Shorts) across **Facebook, Instagram, YouTube Shorts and TikTok**
from one place — with live upload progress, scheduling, analytics and
best-time-to-post insights.

> **Demo / showcase project.** No real accounts are connected and nothing is
> really posted to any platform. All data is seeded demo data stored in your
> browser's `localStorage`, so every screen and action works end-to-end
> locally. Clear the site's localStorage and reload to reset the demo.

## Features

- **Dashboard** — total views across 4 platforms, connected accounts,
  active storage, auto-deleted savings, peak view windows per platform and
  recent videos with per-platform stats.
- **Upload** — pick or drag-and-drop a video (with preview), title, caption
  and hashtags; choose platforms, skip a platform to post later, and publish
  now, schedule (custom date & time, up to 1 month ahead) or save a draft.
  Live per-platform % progress, auto-compression estimate and optional
  auto-delete of the cloud file after publishing.
- **Posts** — tabs (All / Published / Scheduled / Drafts / Skipped-Failed),
  search, platform filter, sorting, list/grid view, Sync Views, retry or
  post-later for skipped/failed platforms, publish-now, edit and delete.
- **Calendar** — month view of scheduled and published posts, day detail,
  and schedule-a-post straight from any future day.
- **Analytics** — 7/30-day/all-time ranges, views & likes trend, platform
  reach-share donut, platform performance matrix, top performing videos,
  and Published / Scheduled Queue / Cross-Platform Matrix tables with
  search, filter and sort.
- **Best Time** — peak posting windows per platform, a day × hour views
  heatmap, and one-tap "schedule at best time" with the upload form
  pre-filled.
- **Activity Logs** — publishes, skips, retries, failures, schedules,
  auto-deletes, syncs and account events, filterable by category.
- **Accounts** — connect/disconnect each platform (disconnected platforms
  fail on publish and can be retried after reconnecting), storage/database
  status cards, Telegram alert test and change password.
- **Polish** — warm cream + orange design, dark mode (follows your system,
  toggle to override), fully mobile responsive with bottom navigation, and
  a two-font pair: Plus Jakarta Sans for English, Hind Siliguri for Bangla.

## Screenshots

<!-- Add screenshots here, e.g.:
![Dashboard](docs/screenshots/dashboard.png)
![Analytics](docs/screenshots/analytics.png)
![Best Time](docs/screenshots/best-time.png)
-->

_Screenshots coming soon — drop PNGs into `docs/screenshots/` and link them
above._

## Tech Stack

- [React 19](https://react.dev) + [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vite.dev) for dev server and builds
- [Tailwind CSS v4](https://tailwindcss.com) for styling
- [TanStack Query](https://tanstack.com/query) for data fetching/state
- [Lucide](https://lucide.dev) icons
- Charts are hand-rolled SVG/CSS (no chart library) to keep the bundle light
- Demo data layer in `src/api.ts` (localStorage + seed data) — swap it for
  real platform APIs to go live

## Getting Started

Prerequisites: [Node.js](https://nodejs.org) 18+ and npm.

```bash
<h1 align="center">install dependencies</h1>
npm install

# start the dev server
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

### Production build

```bash
npm run build     # type-checks, then builds into dist/
npm run preview   # preview the production build locally
```

## Project Structure

```
sajed-studio/
├── index.html            # entry page + font loading
├── public/
│   └── favicon.svg       # SS logo mark
├── src/
│   ├── main.tsx          # React root + QueryClient
│   ├── App.tsx           # all screens & components
│   ├── api.ts            # demo data layer (seed + localStorage actions)
│   └── theme.css         # design tokens, fonts, shared classes
├── docs/screenshots/     # README screenshots go here
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## How the demo data works

On first load, `src/api.ts` seeds 10 demo posts (published, scheduled and
draft), 4 connected accounts and an activity log, with dates relative to
today so the calendar and analytics always look alive. Every action —
publish, schedule, skip, retry, edit, delete, sync, connect/disconnect —
updates the stored state, so numbers stay consistent across Dashboard,
Posts and Analytics. Nothing leaves your browser.

## License

[MIT](LICENSE) © Sajed Rahman

Made by Sajed Rahman
