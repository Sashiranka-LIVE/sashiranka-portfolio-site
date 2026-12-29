// The sample cards in Selected work: design concepts of my own, each a small screen built in real 3D (src/demos.css).
// They are not client work, open nothing, and always say "Concept". `type` is one of WORK_TYPES in src/projects.js.
const l = (cls, z, body = '') => `<i class="l ${cls}" style="--z:${z}">${body}</i>`;
const svg = (box, body) => `<svg viewBox="${box}">${body}</svg>`;
const web = (cls, body) => `<div class="dev dev--web ${cls}"><i class="bar"><b></b><b></b><b></b></i>${body}</div>`;
const phone = (cls, body) => `<div class="dev dev--phone ${cls}"><i class="isle"></i>${body}</div>`;

const LAMP = '<ellipse cx="50" cy="128" rx="27" ry="6" fill="#0a2bee"/><ellipse cx="50" cy="125" rx="27" ry="6" fill="#5f75ff"/><path d="M47 58h6v66h-6z" fill="#e3d9c4"/><path d="M27 14h46l22 48c-24 9-66 9-90 0z" fill="#ff5a08"/><path d="M27 14h16L31 67C20 66 11 64 5 62z" fill="#ff9a63"/><ellipse cx="50" cy="14" rx="23" ry="5" fill="#ffc6a3"/><path d="M5 62c24 9 66 9 90 0-20 12-70 12-90 0z" fill="#fff1c9"/>';
const PLATE = '<circle cx="60" cy="60" r="58" fill="#fff"/><circle cx="60" cy="60" r="46" fill="#f3ecdd"/><path d="M38 40c10-14 36-14 44 2 8 14-2 30-20 31-20 1-34-17-24-33z" fill="#fffdf6"/><g fill="#e8dfc8"><circle cx="52" cy="46" r="1.800"/><circle cx="64" cy="42" r="1.800"/><circle cx="70" cy="54" r="1.800"/><circle cx="56" cy="60" r="1.800"/></g><path d="M20 62c4-6 16-4 20 4s6 18-2 20c-10 1-22-14-18-24z" fill="#f2b21b"/><path d="M46 82c8-6 26-6 31 1 3 8-6 17-17 17s-19-11-14-18z" fill="#b8330c"/><g fill="#e8622c"><circle cx="55" cy="88" r="4"/><circle cx="67" cy="90" r="4.500"/></g><path d="M84 58c8-4 17 2 16 11s-10 20-17 16-7-23 1-27z" fill="#3f8a3c"/><g stroke="#7cc06a" stroke-width="2" fill="none"><path d="M86 66l9 5M84 74l8 4"/></g>';
const BAG = '<path d="M14 26h72l6 92c-22 9-62 9-84 0z" fill="#1d1712"/><path d="M14 26h20l-6 98c-8-1-15-3-20-6z" fill="#3b2e24"/><path d="M12 8h76l-2 20H14z" fill="#2b211a"/><path d="M12 8h76l-1 7H13z" fill="#58463a"/><rect x="26" y="48" width="50" height="46" rx="4" fill="#ff5a08"/><path d="M51 56c-10 4-13 20-4 29 10-3 14-20 4-29zm-1 3c-5 9 3 13-2 23" fill="#1d1712" stroke="#ff5a08" stroke-width="2"/>';
const PALM = '<path d="M47 118c0-34-2-52 6-76l5 2c-7 24-4 44-3 74z" fill="#5a2a12"/><path d="M56 44C40 26 20 28 8 42c18-5 32-3 46 4C36 46 24 56 20 72c12-14 22-20 36-24 2 12 8 20 20 26-6-12-8-20-14-28 12-2 22 2 34 12-4-18-20-24-36-16 4-10 14-18 28-18-16-10-32 2-32 20z" fill="#0f5a45"/>';
const tower = (x, y, w, h, a, b, c) => `<path d="M${x} ${y}l${w} ${w / 2}v${h}l-${w}-${w / 2}z" fill="${a}"/><path d="M${x + w} ${y + w / 2}l${w}-${w / 2}v${h}l-${w} ${w / 2}z" fill="${b}"/><path d="M${x} ${y}l${w}-${w / 2} ${w} ${w / 2}-${w} ${w / 2}z" fill="${c}"/>`;

export const DEMOS = [
  { name: 'Saltwind Villas', kind: 'Hotel', type: 'site', html: web('d-villa',
    l('sun', .5) + l('sea', 1, svg('0 0 200 60', '<path d="M0 14c30-12 50 8 90-2s70-8 110 2v46H0z" fill="#0a2bee"/><path d="M0 30c40-10 60 8 100 0s70-6 100 2v28H0z" fill="#04158a"/>'))
    + l('palm', 2.4, svg('0 0 100 120', PALM)) + l('t', 2, 'Wake up<br>by the sea') + l('card book', 3.6, '<b>Fri to Sun</b><em>Book</em>')) },
  { name: 'ForkFox', kind: 'Food app', type: 'app', html: phone('d-food',
    l('t', 1, 'Rice &amp;<br>curry') + l('plate', 3, svg('0 0 120 120', PLATE)) + l('card price', 2, '<b>LKR 650</b><em>+</em>')) },
  { name: 'Lumo Lights', kind: 'Lamp store', type: 'store', html: web('d-lamp',
    l('glow', .4) + l('t', 1.4, 'Aura<br>lamp') + l('dots', 1.8, '<b></b><b></b><b></b>') + l('lamp', 3.4, svg('0 0 100 136', LAMP)) + l('card buy', 2.6, '<em>Add to cart</em>')) },
  { name: 'Portside', kind: 'Logistics', type: 'webapp', html: web('d-dash',
    l('side', .5, '<b></b><b></b><b></b><b></b>') + l('t', 1, '128') + l('bars', 2.2, [38, 62, 46, 84, 58, 100].map((h) => `<b style="height:${h}%"></b>`).join(''))
    + l('card ring', 3.6, svg('0 0 60 60', '<circle cx="30" cy="30" r="22" fill="none" stroke="#e3d9c4" stroke-width="10"/><circle cx="30" cy="30" r="22" fill="none" stroke="#ff5a08" stroke-width="10" stroke-linecap="round" stroke-dasharray="100 139" transform="rotate(-90 30 30)"/>'))) },
  { name: 'Arcline', kind: 'Architects', type: 'site', html: web('d-arch',
    l('t', 1.6, 'Quiet<br>lines') + l('town', 2.4, svg('0 0 150 150', tower(62, 52, 38, 74, '#d9d0bd', '#b9ae97', '#fffdf6') + tower(18, 84, 28, 42, '#ff7a35', '#c93f00', '#ffb48a') + tower(74, 102, 22, 24, '#2f49f2', '#04158a', '#8d9dff')))
    + l('card plan', 3.4, svg('0 0 60 44', '<path d="M4 4h52v36H4zM28 4v18H4m24 8v10m12-36v14h16" fill="none" stroke="#0b0b0c" stroke-width="3"/>'))) },
  { name: 'PiggyUp', kind: 'Savings app', type: 'app', html: phone('d-save',
    l('t', 1, '<small>Saved</small>LKR 48k') + l('dial', 2, svg('0 0 100 100', '<circle cx="50" cy="50" r="38" fill="none" stroke="#ffffff2e" stroke-width="13"/><circle cx="50" cy="50" r="38" fill="none" stroke="#ff5a08" stroke-width="13" stroke-linecap="round" stroke-dasharray="172 239" transform="rotate(-90 50 50)"/><text x="50" y="59" text-anchor="middle" font-size="25" font-weight="700" fill="#fff">72%</text>'))
    + l('coin', 4) + l('coin coin2', 3) + l('card goal', 2.8, '<b>New bike</b>')) },
  { name: 'Ember & Bean', kind: 'Coffee store', type: 'store', html: web('d-kopi',
    l('disc', .6) + l('t', 1.6, 'Dark<br>roast') + l('bag', 3.2, svg('0 0 100 128', BAG)) + l('card cost', 2.6, '<b>LKR 1,950</b>')) },
];
