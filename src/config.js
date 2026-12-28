export const PALETTE = {
  ink: '#0C0C0B',
  paper: '#F6F3EC',
  graphite: '#BDB7AF',
  accent: '#FF4226',
  rule: 'rgba(255,255,255,0.18)',
};

// One place for brand facts. index.html uses them as %BRAND.key% tokens (plugins/brand.js).
// logo: null → the SD signature mark is used. When the company logo is ready, drop it in
// /public/brand/ and set logo to its path, e.g. '/brand/logo.svg'.
export const BRAND = {
  name: 'Sashiranka D. Fernando',
  company: 'DEVELOGENZ',
  companyLegal: 'DEVELOGENZ (Pvt) Ltd',
  companyTodo: false,
  founded: 'September 2024',
  logo: null,
  signature: '/brand/sd-sign.svg',
  ogImage: '/share-2027.jpg',
  site: 'https://sashiranka.me/',
  email: 'sashirankafernando@gmail.com',
  github: 'https://github.com/Sashiranka-LIVE',
  facebook: 'https://www.facebook.com/sashiranka.ART',
  instagram: 'https://www.instagram.com/sashiranka.png/',
  instagramHandle: '@sashiranka.png',
  // Not set yet. Each one shows as a TODO in the preview build and is left out of the live site until it is set.
  whatsapp: null, // WhatsApp Business number in international form, digits only, e.g. '94771234567'
  companyEmail: null, // e.g. an address at develogenz.dev; until then the Gmail above is used
  registration: null, // company registration number, if it should be shown
  city: 'Colombo',
};

// the image the header and footer show for the logo slot
export const logoSrc = (brand = BRAND) => brand.logo || brand.signature;
