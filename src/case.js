// Case study pages (projects/<slug>/): shared header and contact dialog, pieces rise in as you scroll.
import { initReveal, initSmoothScroll } from './cinema.js';
import { initCardLoops, initContact, initHeader, initHeroFx } from './site.js';

initHeader();
initContact();
initHeroFx();
initCardLoops();
initSmoothScroll();
initReveal(document, { pieces: ':is(h2, .cs__cols > *, .cs__feats > li, .cs__stack, .cs__actions, .cs__next, .quote, .case)' });
