# sashiranka.me redesign: "Studio Proof" (design)

Date: 2026-12-13 · Branch: `redesign` · Status: awaiting approval

## Intent
Rebuild sashiranka.me as the personal site of Sashiranka D. Fernando: a designer-developer
who founded a company (Sept 2024) that turns businesses into brands. A visitor should
understand within seconds that I build complete brand kits, print-ready document tools,
apps and websites, and that the first step is a **free consultation**, directly with me.

## Goals
- Content in the order of the brief: Hero, Branding approach, Selected work (01–04),
  AI & software services, Web design & development services, Contact.
- Fresh copy in my voice ("I"), with the company name only where it describes the business.
- A 3D, interactive feel that stays fast on mid-range Android phones and slow mobile data.
- Accessible: semantic HTML, keyboard use, visible focus, AA contrast or better, reduced motion.
- The logo can be swapped in one place.

## Non-goals
- No message form or backend (contact is email and socials).
- No company brand guide or new logo (that comes later).
- No blog or CMS. No translations.

## Anti-goals (a failure even if it "works")
- Invented facts: no fake case studies, clients, numbers, testimonials or prices. Missing
  facts become visible `TODO` placeholders.
- A heavy first load: no preloader, no autoplay hero video, no three.js download for
  phones that can't use it.
- Copy lifted from other studios' sites.

## Constraints
- Vite + vanilla JS, Vitest (jsdom), GitHub Pages via `.github/workflows/pages.yml` on push
  to `main`, with the custom domain in `public/CNAME`. All of this stays as it is.
- Keep: the Cloudflare beacon `<script>` at the end of `index.html`, canonical/OG/Twitter
  tags (text updated), the favicon files, `public/CNAME`.
- `npm test` and `npm run build` must pass. Never push to `main`.

## Approaches considered
- **A. Studio Proof (chosen):** evolves the current ink, paper and proof-red identity with the
  fonts already installed. The hero is a three.js "brand kit" of layered sheets.
- B. Palette Lab: a light, colourful site where a colour-chip picker re-themes the page.
  Rejected: its own colours matter less until the brand guide exists.
- C. Night Atelier: a dark, glossy extruded SD mark. Rejected: it's about me rather than the
  client's brand, and it must be redone when the logo changes.

## Visual system
- **Palette:** ink `#0F0E0C` (background), paper `#F2EDE4` (text), graphite `#BDB7AB`
  (labels), proof red `#EA3D2A` (accent: large text, rules and squares only; small text
  stays paper, per the earlier contrast audit). Plus one lighter "paper sheet" surface for
  the kit and case cards. Tokens live in CSS custom properties and `PALETTE` in `src/config.js`.
- **Type:** Instrument Serif (display), Archivo variable (text and UI), JetBrains Mono
  (labels and folios). Noto Sans Sinhala is removed (no Sinhala text remains).
- **Motif:** print production. Folios ("01 / 06"), crop marks, a hairline grid,
  registration squares. It's kept light: a few marks per section, not on every element.

## Page structure
1. **Header:** the logo slot (SD signature for now), Work · Services · Contact, and a
   "Free consultation" button. On mobile, a menu button opens the same links (keeps the
   current accessible pattern: aria-expanded, Esc closes it and returns focus).
2. **Hero (`#hero`):** H1 = my name. The founder line includes the company name
   (`TODO` until confirmed). The promise: "I help businesses grow by turning them into
   brands". Free consultation (talk about you and your business first) and a brand kit for
   any kind of business. The experience line is left out until years are confirmed
   (`TODO`). Primary CTA: Free consultation. Secondary: See my work. Right or below on
   mobile: **the brand-kit scene**.
3. **Approach (`#approach`):** three numbered steps. (1) A colour palette chosen for your
   business. (2) Not just a logo: a full kit (logo, banners, social media, documents,
   templates). (3) Delivered together as one consistent, authentic identity. The hero
   swatches tie into step 1.
4. **Selected work (`#work`):** four numbered categories.
   - 01 Form to Print: Salt & Fade Business Hub (keep the public demo password note) and
     Inspire College Certificate Studio, with their existing live links and screenshots.
   - 02 Branding in Digital: a gallery from `public/work/branding/`.
   - 03 Overdue: a mobile app for pharmacies, groceries and hardware stores. A phone-frame
     gallery from `public/work/overdue/`.
   - 04 Websites & web stores: Nestora (custom-coded web store, link `TODO`), a Webflow or
     WordPress site (`TODO`) and Free Paradise Resort (existing case study and link).
   - An empty gallery folder shows a clearly marked `TODO` card, not a broken layout.
5. **AI & software (`#ai`):** four service cards (chatbots and virtual assistants;
   AI-enhanced web apps and SaaS; business dashboards; integrations: Stripe, Twilio,
   OpenAI, Gemini). Framed as "what I can build for you". No case studies or numbers.
6. **Website design & development (`#web`):** what's included (UI: layout, graphics,
   typography, icons, strategy; concept to full design; Figma prototypes; built in Webflow,
   WordPress or custom code), plus three guarantees: you own the artwork and code, your
   data is handled securely, and satisfaction or a refund (terms `TODO`).
7. **Contact (`#contact`):** portrait (`public/portrait/about-photo.webp`), "You talk
   directly with me, not a middleman", a large Free consultation CTA (mailto with the subject
   "Free consultation"), email, GitHub, Facebook (facebook.com/sashiranka.ART), Instagram
   (@sashiranka.png). Background: the existing contact video, lazy-loaded and only on
   capable connections; otherwise a re-compressed poster.

```
┌───────────────────────────────────────────────────────────┐
│ [SD]   Work  Services  Contact           [Free consultation]│
│                                                             │
│ 01 / 06                                 ╱▔▔▔▔╲  ▭ card      │
│ Sashiranka                             │ LOGO │ ▭ banner    │
│ D. Fernando                             ╲____╱  ▯ phone     │
│ Founder of TODO. I turn businesses     ▤ A4 invoice         │
│ into brands.                            ● ● ● ● swatches    │
│ [Free consultation]  See my work →                          │
└───────────────────────────────────────────────────────────┘
```

## Interaction and 3D
- **Brand-kit scene (hero):** three.js. Five thin "sheets" (logo card with the SD mark,
  business card, social banner, phone screen, A4 invoice) float in a loose stack with soft
  light and a contact shadow. The pointer (or gyro-free scroll on touch) fans them apart and
  tilts them. Four swatch buttons (real `<button>`s with labels) re-tint the sheets' accent
  colour. Textures are drawn on a canvas at runtime (no image downloads).
- **Loading gate** (`src/scene/capable.js`, unit-tested): load three.js with a dynamic
  `import()` after first paint and idle, only if: WebGL is available, no reduced motion, no
  Save-Data, connection not `slow-2g`/`2g`/`3g`, `deviceMemory` ≥ 4 when reported, and
  `hardwareConcurrency` ≥ 4. Otherwise: a **static CSS composition of the same sheets**
  (HTML/CSS, no WebGL), which is also the no-JS view. It shows while three.js loads, so the
  hero never waits. The swatch buttons work in both modes.
- Render on demand: pause when the hero is off-screen or the tab is hidden; cap DPR at 1.5.
- **Project cards:** CSS 3D tilt and a light sheen on fine pointers. On touch, a gentle
  settle as the card enters the viewport. None of this happens with reduced motion.
- **Reveals:** GSAP + ScrollTrigger fades and line reveals, kept short. Lenis smooth scroll
  only on fine-pointer devices without reduced motion.
- **Removed:** preloader, signing film, custom cursor, autoplay hero background video. The
  files stay in the repo history; the hero video is no longer referenced.

## Content and placeholders
- One source of brand facts: `src/config.js` `BRAND` (name, company, logo, email, socials,
  site). A small Vite plugin injects them into `index.html` at dev and build time
  (`%BRAND.company%`-style tokens), so the company name and logo change in one place.
  `BRAND.logo: null` means the SD signature (`/brand/signature-mark.png`).
- `TODO` placeholders render as a visible, dashed `<mark class="todo">` and the build prints
  a list of them, so none ship by accident unnoticed.
- **Galleries:** the Vite plugin reads `public/work/branding/` and `public/work/overdue/` at
  build time and generates the `<figure>`s, so adding a file is enough. Optional
  `captions.json` in each folder gives alt text and captions. Without it, the alt text comes
  from the file name and is listed as a TODO.

## Images and performance
- `npm run images` (new, uses `sharp` as a dev dependency) turns originals in
  `public/work/**` into WebP at 800 and 1600 px wide. Markup uses `srcset`/`sizes`,
  `width`/`height`, `loading="lazy"` and `decoding="async"` below the fold.
- Re-compress `contact-poster.webp` (756 KB) and the portrait for their display size.
- Budget on first load (mobile, gzip): HTML+CSS+JS under 120 KB excluding fonts; three.js
  never on the critical path; LCP element = the H1 text.
- Fonts: preload Archivo only, `font-display: swap`.

## Tests (Vitest)
Replace the preloader/cursor-specific test with:
- Structure: sections in brief order with their ids; one H1; each nav `href` points to an
  existing id; every `<img>` has `alt`, `width` and `height`; images below the hero are lazy;
  `target="_blank"` links have `rel="noopener noreferrer"`.
- Kept items: Cloudflare beacon script present with its token; canonical, OG and Twitter
  tags; favicon links.
- Capability gate: returns false for reduced motion, Save-Data, 2g/3g, low memory and no
  WebGL; true for a capable profile.
- Brand slot: `BRAND.logo` null shows the signature; a value shows that file.
- Mobile menu: open/close, Esc, link click (as today).
- Gallery plugin: an empty folder gives the TODO card; files give figures with alt text.

## Delivery
Build section by section on `redesign` with `npm run dev` running. You review each
section in the browser before I continue: header + hero (static) → 3D scene → approach →
work → AI → web → contact → polish/performance/accessibility pass. Then tests + build, a
commit, push `redesign` and a PR. `gh` isn't installed, so I'll push and give you the
"compare & pull request" link, or open the PR in your browser if you prefer.

## Known TODOs (for you)
Company legal name · experience years (or remove) · refund terms · Nestora link ·
Webflow/WordPress site name and link · branding artwork images · Overdue screenshots.

## Left to the builder
Exact spacing, motion timing, sheet geometry and lighting, copy wording within the meaning
above, and the swatch colours (four distinct, accessible demo palettes).
