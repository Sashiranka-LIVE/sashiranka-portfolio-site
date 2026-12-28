# Sashiranka D. Fernando — Portfolio

The source for [sashiranka.me](https://sashiranka.me/), built with Vite (vanilla JS), three.js, GSAP and Lenis.

## Local development

```bash
npm ci
npm run dev        # http://127.0.0.1:5173
npm test
npm run build
npm run images     # 800/1600 px WebP versions of everything in public/work/**
npm run still      # re-render the hero fallback stills (dev server must be running)
```

## Deployment

Pushes to `main` run the GitHub Actions Pages workflow. It runs the tests, builds the site, and publishes `dist/` to GitHub Pages. The custom domain is configured in `public/CNAME`.

## Brand facts and logo

Name, company, email, socials and the logo live in `src/config.js` (`BRAND`). `index.html` uses them as `%BRAND.key%` tokens, filled in by `plugins/brand.js` at dev and build time. To swap in the company logo, add it to `public/brand/` and set `BRAND.logo`. Any `TODO` placeholder in the page is listed when you run `npm run build`.

## Hero

`src/hero/`: `HeroSection.js` wires `CinematicBackground`, `VideoControls`, `ColourSelector`, `BrandKitScene` (three.js) and `HeroTypography` (GSAP opening sequence and scroll hand-off).

- **3D brand kit** loads only after the page has loaded, and only on capable devices (`src/scene/capable.js`): WebGL, no reduced motion, no Save-Data, faster than 3G, ≥4 GB memory and ≥4 cores when reported. Everyone else sees `public/hero/brand-kit-<colour>.webp`, rendered from the same scene with `npm run still`. Rendering pauses when the hero is off-screen or the tab is hidden.
- **Pages:** `index.html` (home: About, Branding, Work, AI, Web; the design from `Sashiranka-Portfolio.html`) plus `services/{branding,form-to-print,apps,websites,ai}/index.html` (footage heroes, 3D kit, UI mockups). Shared markup lives in `partials/` (`<!-- include:header -->`, `<!-- include:contact -->`: header, red contact band, contact dialog).
- **Styles:** `src/base.css` (design system: Archivo + JetBrains Mono, ink/paper/red, header, buttons, footer, dialog) on every page; `src/home.css` for the home sections; `src/style.css` for the service pages.
- **Scripts:** `src/site.js` (header scroll-spy and menu, Cove gallery, contact dialog that writes an email draft) on every page; `src/home.js` is the home entry, `src/main.js` the service-page entry.
- **Home hero:** one artwork in two layers, `public/home/hero/man-*.webp` over `brain-*.webp`; `strands.webp` tells the brain shader which way each strand lies. `src/strands/` draws the brain and the strands that run down the page (`route.js` is the geometry). Without WebGL 2 the still artwork shows.
- **Service cards and work icons:** `public/home/shapes/<service>.webp` are rendered from `tools/shapes.html` (three.js, the artwork's colours). On the home page each work is an app icon, `public/home/icons/<slug>.webp` (400 px, the client's logo), four to a row; a new work needs one.
- **Other home images:** `public/home/` (Cove, three case images, Nestora), WebP with `-800` versions.

## Footage

Background loops in `public/video/` (`<name>.webm`, `<name>.mp4`, `<name>-poster.webp`), encoded by `tools/encode-footage.sh` from source clips kept **outside** the repo (`../footage-src/`). Each is a seamless 9–13 s loop at 1280×720 with no audio. The build only references a film whose files exist (`%FILM:<name>.state%`).

| Loop | Page | Source (Pexels licence: free commercial use, no attribution required) |
|---|---|---|
| `studio-loop` | Home, Branding | [Sunlight through the glass window](https://www.pexels.com/video/sunlight-through-the-glass-window-6008075/) |
| `print-loop` | Form to Print | [Close-up of a moving printer head](https://www.pexels.com/video/close-up-video-of-a-moving-printer-head-5393028/) |
| `shop-loop` | Mobile apps | [Grocery checkout with fresh produce](https://www.pexels.com/video/grocery-checkout-with-fresh-produce-29824278/) |
| `web-loop` | Websites | [A man sitting at a desk in a dark room](https://www.pexels.com/video/a-man-sitting-at-a-desk-in-a-dark-room-4069295/) |
| `ai-loop` | AI & software | [Bright lens flare in dark abstract background](https://www.pexels.com/video/bright-lens-flare-in-dark-abstract-background-34645464/) |

People in the clips are atmosphere only; never present them as clients (Pexels licence). To replace a loop, keep the file names and run `FFMPEG=... SRC=... bash tools/encode-footage.sh` (edit the `loop` lines for new sources and timings).

## Licences
Archivo, JetBrains Mono: SIL OFL 1.1, self-hosted via @fontsource. three.js (MIT), GSAP (free "Standard" licence), Lenis (MIT), Vite (MIT).
