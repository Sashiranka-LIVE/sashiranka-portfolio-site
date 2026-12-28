# Sashiranka D. Fernando — Portfolio

The source for [sashiranka.me](https://sashiranka.me/), built with Vite (vanilla JS), three.js and Lenis.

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

## Pages

- **Home** `index.html`; **service pages** `services/<name>/index.html`; **case studies** `projects/<slug>/index.html`. All share one light design. Shared markup lives in `partials/`.
- **Service pages** open with the tint and 3D shape of their card on the home page.
- **Branding:** "Try a colour" (`src/branding.js`) loads the three.js brand kit when it is near the screen, on capable devices; everyone else sees `public/hero/brand-kit-<colour>.webp` (`npm run still`).
- **Font:** one stack in `src/base.css` (`--f-text`): SF Pro from the device on iPhone, iPad and Mac, Inter everywhere else. Apple's licence does not allow serving SF Pro from a website.
- **Styles:** `src/base.css` and `src/home.css` on every page, `src/case.css` for service and case study pages.
- **Scripts:** `src/site.js` (header, buttons, contact dialog) on every page; `src/home.js` for the home page, `src/case.js` for the rest.
- **Home hero:** one artwork in two layers, `public/home/hero/man-*.webp` over `brain-*.webp`; `strands.webp` tells the brain shader which way each strand lies. `src/strands/` draws the brain and the strands that run down the page (`route.js` is the geometry). Without WebGL 2 the still artwork shows.
- **Service cards and work icons:** `public/home/shapes/<service>.webp` are rendered from `tools/shapes.html` (three.js, the artwork's colours). On the home page each work is an app icon, `public/home/icons/<slug>.webp` (400 px, the client's logo), four to a row; a new work needs one.
- **Other home images:** `public/home/` (Cove, three case images, Nestora), WebP with `-800` versions.

## Footage

The background loops in `public/video/` are no longer used on any page.

## Licences
Inter: SIL OFL 1.1, self-hosted via @fontsource. three.js (MIT), Lenis (MIT), Vite (MIT).
