# BHARTEA.600K — IIT JEE Prep PWA

Offline-ready Physics, Chemistry & Mathematics practice, PYQ vault, CBT mock tests, study store, and coin rewards built with Vite, React, TypeScript, and Tailwind CSS.

## Folder Structure

```text
├── public/                 # PWA manifest, Service Worker, icons, policy HTML pages
├── src/
│   ├── assets/             # Bundled app images
│   ├── components/         # UI views, Drill/Test/Store/Library/Game screens
│   ├── data/               # Curriculum, PYQ banks, mentor posts, store books
│   ├── utils/              # Storage, PDF/audio helpers, network detection
│   ├── App.tsx             # Root router & state orchestration
│   ├── main.tsx            # Entry point & Service Worker registration
│   └── types.ts            # Shared TypeScript interfaces
├── .env.example            # Public environment variable template
└── vite.config.ts          # Vite bundler configuration
```

## Local Setup

```bash
npm install
npm run dev
```

Verify production build and TypeScript checks:

```bash
npm run lint
npm run build
```
