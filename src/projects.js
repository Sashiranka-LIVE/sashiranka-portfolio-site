// The work, in one place. The home page's Services and Selected work sections, the Business systems page and
// every case study page (projects/<slug>/index.html) are built from this file by plugins/brand.js.
//
// Rules for what goes in here:
//  - only facts that can be checked (the shipped app, its promo video, the live site);
//  - results, timelines and client words come from the client: leave them null until they do.
//    A null shows as a loud TODO in the preview build and is left out of the live site.

export const CATEGORIES = [
  { id: 'web', name: 'Websites & web stores', blurb: 'Business websites and online stores your customers enjoy using.', href: '/services/websites/' },
  { id: 'apps', name: 'Mobile apps', blurb: 'Android apps made for the way a shop, gym or workshop runs.', href: '/services/apps/' },
  { id: 'systems', name: 'Business systems', blurb: 'POS, billing, invoices, documents and certificates, done in a few taps.', href: '/services/systems/' },
  { id: 'brand', name: 'Branding & design', blurb: 'Logos, brand kits, posters and social media in one look.', href: '/services/branding/' },
  { id: 'ai', name: 'AI & software', blurb: 'Chatbots, AI web apps and dashboards for everyday work.', href: '/services/ai/' },
];

export const categoryName = (id) => CATEGORIES.find((c) => c.id === id)?.name ?? id;

// cat: the main category; also: up to two more filters it shows under.
// media: { card, loop } for the home card. case: a case study page exists at /projects/<slug>/.
export const WORKS = [
  {
    slug: 'pgf-coach', name: 'PGF Coach', client: 'Power Globe Fitness', kind: 'Gym',
    result: 'Branded workout schedules, sent to every client on WhatsApp in one tap.',
    cat: 'apps', also: ['brand'], platform: 'Android',
    media: { card: '/projects/pgf-coach/card.webp', loop: '/projects/pgf-coach/card-loop.mp4', alt: 'PGF Coach workout schedule pages for Power Globe Fitness, day 1' },
    case: {
      title: 'Workout schedules for Power Globe Fitness, made in minutes.',
      problem: 'Every member’s workout plan was written by hand, in the coach’s notebook.',
      solution: 'An Android app for the gym’s coaches. They start from the notebook plans, set every rep, and send the client a schedule in the gym’s own colours.',
      features: [
        ['Notebook plans, built in', 'The coach’s own plans are in the app. Pick one, name the client, done.'],
        ['Set by set', 'Each plate on the bar shows the reps for that set. Tap a plate to change one set, and add weight, rest and notes.'],
        ['A branded PDF on WhatsApp', 'A cover page and one page per day, in mat black or chalk. The client’s chat opens with the file and a message.'],
      ],
      stack: ['Android', 'PDF', 'WhatsApp sharing'],
      result: null, timeline: null, quote: null,
      video: { land: '/projects/pgf-coach/promo-1280x720.mp4', vert: '/projects/pgf-coach/promo-720x1280.mp4', poster: '/projects/pgf-coach/poster.webp' },
    },
  },
  {
    slug: 'ranapathi-docs', name: 'Ranapathi Docs', client: 'Ranapathi Auto Hybrid', kind: 'Hybrid vehicle workshop',
    result: 'Invoices and service letters made on one phone, shared as branded PDFs.',
    cat: 'systems', also: ['apps'], platform: 'Android',
    media: { card: '/projects/ranapathi-docs/card.webp', loop: '/projects/ranapathi-docs/card-loop.mp4', alt: 'Ranapathi Docs invoice and service letter on A4 pages' },
    case: {
      title: 'Invoices and service letters, made on one phone.',
      problem: 'Every repair ended with paperwork: handwritten bills, missing copies and sums done by hand.',
      solution: 'An Android app for the workshop. It makes invoices and staff service letters as branded A4 pages, with the logo, a watermark and the shop’s details on every page.',
      features: [
        ['An invoice in a few taps', 'Pick the car, then add parts straight from the price list.'],
        ['Totals that add up themselves', 'Discount, advance and balance are worked out as you type.'],
        ['Service letters by buttons', 'Choose the job, duties and conduct, and the wording follows. Share the PDF by WhatsApp or email, or print it on the spot.'],
      ],
      stack: ['Android', 'A4 PDF', 'WhatsApp and email sharing'],
      result: null, timeline: null, quote: null,
      video: { land: '/projects/ranapathi-docs/promo-1280x720.mp4', vert: '/projects/ranapathi-docs/promo-720x1280.mp4', poster: '/projects/ranapathi-docs/poster.webp' },
    },
  },
  {
    slug: 'travel-with-tivanka', name: 'Travel With Tivanka', client: 'Travel With Tivanka', kind: 'Travel agent, Sri Lanka',
    result: 'Six ways to see the island, surprise celebrations and pages in more languages.',
    cat: 'web', also: [], platform: 'Web', live: 'https://travelwithtivanka.com/',
    media: { card: '/projects/travel-with-tivanka/card.webp', loop: '/projects/travel-with-tivanka/card-loop.mp4', alt: 'Travel With Tivanka website on a phone' },
    case: {
      title: 'A website for a Sri Lankan travel agent.',
      problem: 'Tivanka guides visitors around Sri Lanka and wanted a website that shows the island the way guests feel it, in the agency’s own branding.',
      solution: 'A website with a page for each kind of trip, a way to plan surprises for special days, and the agent’s own photos of real guests.',
      features: [
        ['Six ways to see the island', 'History, culture, nature, adventure, wildlife and beach, each with its own page.'],
        ['Surprises for special days', 'Birthdays, anniversaries and proposals, planned in secret.'],
        ['Real guests, more languages', 'The agent’s own photos, a built-in travel assistant, and Hebrew, Chinese and Japanese pages.'],
      ],
      stack: ['Web', 'Custom domain'],
      result: null, timeline: null, quote: null,
      video: { land: '/projects/travel-with-tivanka/promo-1280x720.mp4', vert: '/projects/travel-with-tivanka/promo-720x1280.mp4', poster: '/projects/travel-with-tivanka/poster.webp' },
    },
  },
  {
    slug: 'lavindry', name: 'LaVindry', client: 'Nails by LaVindry', kind: 'Nail studio, Dunagaha',
    result: 'Snap a finished set and get a branded poster. Invoices go out on WhatsApp.',
    cat: 'systems', also: ['brand'], platform: 'Web app on iPhone',
    media: { card: '/projects/lavindry/card.webp', loop: '/projects/lavindry/card-loop.mp4', alt: 'LaVindry poster of a new nail set' },
    case: {
      title: 'A poster and invoice app for a nail studio.',
      problem: 'Nails by LaVindry finishes new sets every day, with no time left to turn them into posts.',
      solution: 'A web app made to run on the studio’s own iPhone. A photo of the finished set becomes a poster in the studio’s colours, and the bill becomes a PDF invoice.',
      features: [
        ['Snap the set, get the poster', 'The app cuts out the hands and builds a poster in the studio’s own colours.'],
        ['One tap, a new look', 'Six layouts, nine colour sets, and sizes for posts and stories, saved straight to the phone.'],
        ['Bill the set in seconds', 'Add the services and the advance, and the total and balance work themselves out. The invoice goes to the customer as a PDF on WhatsApp.'],
      ],
      stack: ['Web app', 'iPhone', 'Cloudflare'],
      result: null, timeline: null, quote: null,
      video: { land: '/projects/lavindry/promo-1280x720.mp4', vert: '/projects/lavindry/promo-720x1280.mp4', poster: '/projects/lavindry/poster.webp' },
    },
  },
  {
    slug: 'night-kade-pos', name: 'Night කඩේ POS', client: 'Dunagaha Night කඩේ', kind: 'Night food shop, Divulapitiya',
    result: 'One tap per dish, a printed bill in Sinhala, and tonight’s profit before closing.',
    cat: 'systems', also: ['apps'], platform: 'Android',
    media: { card: '/projects/night-kade-pos/card.webp', loop: '/projects/night-kade-pos/card-loop.mp4', alt: 'Night කඩේ POS app taking an order for a table' },
    case: {
      title: 'An Android POS app for a night food shop.',
      problem: 'Bills were written by hand, and the profit for the night was a guess.',
      solution: 'A POS app on one Android phone kept at the shop. It takes orders table by table, prints a real bill in Sinhala on a 58 mm Bluetooth printer, and works offline: no server and no signal needed, everything stays on the shop phone.',
      features: [
        ['One tap, one dish', 'Tap a dish, half or full, and it goes on the table’s bill. Take cash or QR, and the change to hand back is shown.'],
        ['A real bill in Sinhala', 'Printed on a 58 mm Bluetooth printer, with no internet needed. Every bill is kept on the phone.'],
        ['Profit, before closing', 'Tonight’s profit so far and a monthly profit report, ready to send on WhatsApp or print.'],
      ],
      stack: ['Kotlin', 'Jetpack Compose', 'Room', 'ESC/POS printing'],
      result: null, timeline: null, quote: null,
      video: { land: '/projects/night-kade-pos/promo-1280x720.mp4', poster: '/projects/night-kade-pos/poster.webp' },
    },
  },
  {
    slug: 'nestora', name: 'Nestora Home Appliances', client: 'Nestora', kind: 'Home appliance store',
    result: 'An online store for appliances, furniture and electronics, with its own admin page.',
    cat: 'web', also: [], platform: 'Web', href: 'https://retail.nestora-21x.pages.dev/',
    media: { card: '/home/nestora-800.webp', alt: 'Nestora Home Appliances web store' },
  },
  {
    slug: 'salt-and-fade', name: 'Form to Print', client: 'Salt & Fade', kind: 'Apparel brand',
    result: 'A document hub that turns form entries into branded PDFs.',
    cat: 'systems', also: [], platform: 'Web', href: '/services/form-to-print/',
    media: { card: '/home/case-saltfade.webp', alt: 'A stack of Salt & Fade invoices', logo: { src: '/home/logos/saltfade.webp', alt: 'Salt & Fade', w: 153, h: 72 } },
  },
  {
    slug: 'inspire', name: 'Certificate Studio', client: 'Inspire College', kind: 'College',
    result: 'Staff preview and export certificates in one place.',
    cat: 'systems', also: [], platform: 'Web', href: '/services/form-to-print/#inspire',
    media: { card: '/home/case-inspire.webp', alt: 'Inspire College certificate on a tablet', logo: { src: '/home/logos/inspire.webp', alt: 'Inspire College', w: 347, h: 64, wide: true } },
  },
  {
    slug: 'overdue', name: 'Project Overdue', client: 'Pharmacies, grocers and hardware shops', kind: 'Shops',
    result: 'A mobile app for shops to track overdue customer payments.',
    cat: 'apps', also: ['systems'], platform: 'Mobile', concept: true,
    media: { card: '/projects/overdue/card.webp', loop: '/projects/overdue/card-loop.mp4', alt: 'Project Overdue app showing LKR 78,430 overdue', word: 'Overdue' },
    case: {
      title: 'A payment tracker app concept for shops.',
      problem: 'Pharmacies, grocers and hardware shops give customers credit, and it is hard to keep track of who owes what.',
      solution: 'A mobile app concept that keeps every customer’s overdue payment in one list, with how late it is, and marks it off when it is paid.',
      features: [
        ['Who owes what', 'Every customer’s overdue amount in one list, with the total at the top.'],
        ['Days late, at a glance', 'Each payment shows how many days it is overdue.'],
        ['Reminders, then mark as paid', 'Send reminders to the customers who owe, and mark a payment as paid when it comes in.'],
      ],
      stack: ['Mobile app', 'Concept'],
      result: null, timeline: null, quote: null,
      video: { land: '/projects/overdue/promo-1280x720.mp4', poster: '/projects/overdue/poster.webp' },
    },
  },
  {
    slug: 'cove', name: 'Cove', client: 'Brand concept', kind: 'Identity',
    result: 'Identity manual, stationery, colour palette and social media design.',
    cat: 'brand', also: [], platform: 'Print & social', concept: true, href: '/services/branding/',
    media: { card: '/home/cove-800.webp', alt: 'Cove identity manual, stationery, colour palette and social media design' },
  },
];

export const workHref = (w) => (w.case ? `/projects/${w.slug}/` : w.href);
export const caseStudies = () => WORKS.filter((w) => w.case);

// How I work. `time` is how long each step usually takes: set it, or it stays out of the live site.
export const PROCESS = [
  { name: 'Call', line: 'We talk about your business, your customers and what you need. It’s free.', time: null },
  { name: 'Design', line: 'You see the look and the main screens before anything is built.', time: null },
  { name: 'Build', line: 'I build it and send you a preview link, so you can try it as it grows.', time: null },
  { name: 'Launch', line: 'It goes live on your domain, and I show your team how to use it.', time: null },
  { name: 'Support', line: 'Fixes, updates and hosting after launch, on a yearly package.', time: null },
];

// "Starting from" prices in LKR, one per category, plus the yearly hosting and support package.
// null = not set yet: the Packages section stays out of the live site until at least one is set.
export const PRICES = { web: null, apps: null, systems: null, brand: null, ai: null, yearly: null };

// Client words, as the client wrote them: { quote, name, role, business, photo? }.
// The Testimonials section stays out of the live site until there is one.
export const TESTIMONIALS = [];

// Client logos for the strip under the hero, once each client has said yes: { src, alt, w, h }.
export const CLIENT_LOGOS = [];
