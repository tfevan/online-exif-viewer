# EXIF Viewer

[![CI](https://github.com/tfevan/online-exif-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/tfevan/online-exif-viewer/actions/workflows/ci.yml)
[![Deploy](https://github.com/tfevan/online-exif-viewer/actions/workflows/deploy.yml/badge.svg)](https://github.com/tfevan/online-exif-viewer/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Drop an image and instantly see its EXIF metadata: camera, lens, exposure settings, date and GPS location. Everything runs in your browser, so your photos are never uploaded.

![EXIF Viewer screenshot](docs/screenshot.png)

## Features

- **Drag & drop anywhere on the page**, or click to browse, or paste an image with `Ctrl+V`
- **Readable, grouped metadata**: Camera, Lens, Exposure, Date & Time, Image, Location and Other Tags
- **Remove metadata** from JPEG and PNG images and download a clean copy, without re-compressing the picture
- **Human-friendly values**: `1/250 s`, `f/2.8`, `ISO 400`, `-0.7 EV`, `35 mm`
- **GPS support** with decimal coordinates and links to OpenStreetMap and Google Maps
- **Search** tags by name or value
- **Copy or download** the full metadata as JSON
- **Privacy first**: 100% client-side, no uploads, no tracking
- Dark mode, responsive layout and keyboard / screen reader support
- Supports JPEG, PNG, TIFF, HEIC and AVIF

## Tech stack

| Area         | Choice                                                          |
| ------------ | --------------------------------------------------------------- |
| Framework    | [Vue 3](https://vuejs.org/) (Composition API, `<script setup>`) |
| Language     | TypeScript (strict)                                             |
| Styling      | [Tailwind CSS v4](https://tailwindcss.com/)                     |
| Build        | [Vite](https://vite.dev/)                                       |
| EXIF parsing | [exifr](https://github.com/MikeKovarik/exifr)                   |
| Tests        | [Vitest](https://vitest.dev/) + Vue Test Utils                  |
| Quality      | ESLint, oxlint, Prettier, `vue-tsc`                             |
| CI/CD        | GitHub Actions → GitHub Pages                                   |

## Getting started

Requires Node.js `^22.18.0` or `>=24.12.0`.

```bash
git clone https://github.com/tfevan/online-exif-viewer.git
cd online-exif-viewer
npm install
npm run dev
```

### Scripts

| Command              | Description                         |
| -------------------- | ----------------------------------- |
| `npm run dev`        | Start the dev server                |
| `npm run build`      | Type-check and build for production |
| `npm run preview`    | Preview the production build        |
| `npm test`           | Run unit tests once                 |
| `npm run coverage`   | Run tests with a coverage report    |
| `npm run lint`       | Lint and auto-fix                   |
| `npm run check:lint` | Lint without fixing (used in CI)    |
| `npm run format`     | Format the code with Prettier       |
| `npm run type-check` | Type-check with `vue-tsc`           |

## Project structure

```text
src/
├── components/    # Presentational UI components
├── composables/   # Reusable stateful logic (EXIF reading, drag & drop, theme, paste)
├── types/         # Shared TypeScript types
├── utils/         # Pure functions: formatting, grouping, file validation
├── config.ts      # App-wide constants
└── App.vue        # Root component
```

Design notes:

- **Pure logic is separated from the UI.** Formatting, grouping and validation live in `utils/` as plain, well-tested functions.
- **`useExifReader`** owns the loading / success / error state and ignores results of superseded requests, so dropping a second image quickly never shows stale data.
- **Object URLs are always revoked**, so large previews don't leak memory.

## Deployment

The site deploys to GitHub Pages automatically on every push to `main`.

1. In the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`. The `Deploy to GitHub Pages` workflow builds and publishes the site.

### Custom domain

1. Create `public/CNAME` containing only your domain, for example `exif.example.com`.
2. Add a DNS record at your domain provider:
   - Subdomain: a `CNAME` record pointing to `tfevan.github.io`
   - Apex domain: `A` records pointing to the [GitHub Pages IP addresses](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
3. In **Settings → Pages**, enter the domain and enable **Enforce HTTPS**.

The app uses `base: '/'` in `vite.config.ts`, so it works on a custom domain without further changes.

## Privacy

Images are read with the browser's `File` API and parsed locally. Nothing is sent to any server, and the app makes no network requests besides loading its own assets.

## License

[MIT](LICENSE) © Talha Faisal
