// Site-wide behaviour shared by every page: header, Cove gallery, contact dialog.
// Ported from the single-file design (Sashiranka-Portfolio.html). Everything degrades
// to plain links without JavaScript: consultation links are real mailto: URLs.

/** Index of the section the reader is in: the last one whose top has passed `line`. */
export function activeIndex(tops, line, atEnd) {
  if (atEnd) return tops.length - 1;
  let i = -1;
  tops.forEach((t, n) => { if (t <= line) i = n; });
  return Math.max(0, i);
}

export const stepSlide = (i, dir, n) => (i + dir + n) % n;

/** The brief as text: the optional quote details, then the message. */
export function briefText({ note, service, budget, deadline }) {
  const lines = [service && `Service: ${service}`, budget && `Budget: LKR ${budget}`, deadline && `Deadline: ${deadline}`].filter(Boolean);
  return lines.length ? `${lines.join('\n')}\n\n${note}` : note;
}

/** mailto: URL for the contact form. Spaces stay %20 (mail apps show "+" literally). */
export function mailtoDraft({ email, subject, name, note, service, budget, deadline }) {
  const body = `Hi Sashiranka,\n\n${briefText({ note, service, budget, deadline })}\n\n${name}`;
  return `mailto:${email}?subject=${encodeURIComponent(`${subject} — ${name}`)}&body=${encodeURIComponent(body)}`;
}

/** wa.me link with the brief filled in, for the number already on the page's WhatsApp link. */
export function whatsappDraft(href, { name, note, service, budget, deadline }) {
  const number = href.match(/wa\.me\/(\d+)/)?.[1];
  if (!number) return null;
  const text = `Hi Sashiranka, I'm ${name}.\n\n${briefText({ note, service, budget, deadline })}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function initHeader(doc = document) {
  const header = doc.querySelector('.top');
  const toggle = header?.querySelector('.toggle');
  if (!header || !toggle) return;
  const links = [...header.querySelectorAll('nav a')];
  const current = doc.body.dataset.nav; // service pages: which home section they belong to
  links.forEach((a) => { if (current && a.hash === `#${current}`) a.setAttribute('aria-current', 'page'); });

  // home: scroll-spy over the sections the nav points at
  const spied = links.map((a) => doc.getElementById(a.hash.slice(1))).filter(Boolean);
  const sections = [...doc.querySelectorAll('main > section, body > footer')];

  const update = () => {
    const line = header.offsetHeight * 0.6;
    const atEnd = Math.ceil(scrollY + innerHeight) >= doc.documentElement.scrollHeight - 1;
    const under = sections[activeIndex(sections.map((s) => s.getBoundingClientRect().top), line, false)];
    header.classList.toggle('light', !!under?.classList.contains('paper'));
    header.classList.toggle('solid', scrollY > 15);
    if (spied.length === links.length) {
      const active = activeIndex(spied.map((s) => s.getBoundingClientRect().top), line, atEnd);
      links.forEach((a, i) => (i === active ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    }
  };

  const setOpen = (open) => {
    header.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) links[0]?.focus({ preventScroll: true });
  };
  toggle.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!header.classList.contains('open')); });
  doc.addEventListener('click', (e) => { if (!toggle.contains(e.target)) setOpen(false); });
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('open')) { setOpen(false); toggle.focus(); }
  });
  header.addEventListener('focusout', (e) => { if (e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false); });
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', () => { if (innerWidth > 900) setOpen(false); update(); });
  addEventListener('pageshow', update);
  update();
}

const COVE = ['Brand concept', 'Identity manual', 'Social graphics', 'Colour & print'];

export function initGallery(doc = document) {
  const img = doc.getElementById('cove');
  const caption = doc.getElementById('caption');
  if (!img || !caption) return;
  let slide = 0;
  const go = (dir) => {
    slide = stepSlide(slide, dir, COVE.length);
    img.dataset.view = String(slide);
    caption.textContent = `Cove  /  ${COVE[slide]}`;
  };
  doc.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.step))));
  img.closest('figure')?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  });
  let x0;
  img.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  img.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  }, { passive: true });
}

export function initContact({ doc = document, navigate = (url) => { location.href = url; } } = {}) {
  const box = doc.getElementById('contact-box');
  const form = doc.getElementById('brief');
  if (!box || !form || typeof box.showModal !== 'function') return; // no <dialog>: links stay mailto:
  const status = form.querySelector('[role=status]');
  const email = box.querySelector('.email').getAttribute('href').replace(/^mailto:/, '');
  let subject = 'Free consultation';

  box.querySelector('.close').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => {
    if (e.target !== box) return;
    const r = box.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close();
  });
  doc.querySelectorAll('[data-contact]').forEach((link) => link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    subject = link.dataset.contact;
    box.querySelector('.tag').textContent = subject;
    status.textContent = '';
    box.showModal();
  }));
  const read = () => {
    const v = (k) => form.elements[k]?.value.trim() || '';
    return { name: v('client'), note: v('message'), service: v('service'), budget: v('budget'), deadline: v('deadline') };
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const brief = read();
    if (!brief.name || !brief.note) { status.textContent = 'Enter your name and a brief message.'; return; }
    status.textContent = 'Send the draft in your email app. If it does not open, email me at the address below.';
    navigate(mailtoDraft({ email, subject, ...brief }));
  });
  // "Send on WhatsApp": the same brief, as a WhatsApp message
  form.querySelector('[data-wa]')?.addEventListener('click', (e) => {
    const brief = read();
    if (!brief.name || !brief.note) { e.preventDefault(); status.textContent = 'Enter your name and a brief message.'; return; }
    const url = whatsappDraft(e.currentTarget.getAttribute('href'), brief);
    if (url) e.currentTarget.setAttribute('href', url);
  });
  // a link can choose the service: data-service="Mobile apps"
  doc.querySelectorAll('[data-contact][data-service]').forEach((link) => link.addEventListener('click', () => {
    if (form.elements.service) form.elements.service.value = link.dataset.service;
  }));
}

/** Selected work: the category buttons show only the cards in that category. */
export function filterCards(cards, cat) {
  return cards.map((c) => cat === 'all' || (c.dataset.cats || '').split(' ').includes(cat));
}

export function initWorkFilter(doc = document) {
  const buttons = [...doc.querySelectorAll('[data-filter]')];
  const cards = [...doc.querySelectorAll('[data-cases] [data-cats]')];
  const empty = doc.querySelector('[data-empty]');
  if (!buttons.length || !cards.length) return;
  const show = (cat) => {
    const vis = filterCards(cards, cat);
    cards.forEach((c, i) => { c.hidden = !vis[i]; });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === cat)));
    if (empty) empty.hidden = vis.some(Boolean);
  };
  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.filter)));
}

/**
 * Service and work cards: the button goes down with the finger, and stays down for a moment before the page changes,
 * so a quick tap is felt too. New-tab clicks and reduced motion are left alone.
 */
export function initPress(doc = document, { hold = 170, go = (href) => { location.href = href; }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const cards = [...doc.querySelectorAll('a.svc')];
  const up = (c) => c.classList.remove('pressed');
  cards.forEach((c) => {
    let leaving = false;
    c.addEventListener('pointerdown', (e) => { if (!e.button) c.classList.add('pressed'); });
    ['pointercancel', 'pointerleave', 'pointerup'].forEach((t) => c.addEventListener(t, () => { if (!leaving) up(c); }));
    c.addEventListener('click', (e) => {
      if (calm || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (c.target === '_blank') { // opens beside this page: the browser does it, the button comes back up by itself
        c.classList.add('pressed'); setTimeout(() => up(c), hold);
        return;
      }
      e.preventDefault();
      if (leaving) return;
      leaving = true; c.classList.add('pressed');
      try { navigator.vibrate?.(10); } catch { /* not allowed here */ }
      setTimeout(() => { leaving = false; go(c.href); }, hold);
    });
  });
  // back from the service page: the button is up again
  window.addEventListener('pageshow', () => cards.forEach(up));
}

/** Every other button: a quick tap still shows it going down, for `hold` ms at least. */
export function initSoftButtons(doc = document, { hold = 150 } = {}) {
  doc.querySelectorAll('.pill, .cta, .chip').forEach((b) => {
    let since = 0;
    b.addEventListener('pointerdown', (e) => { if (!e.button) { since = performance.now(); b.classList.add('pressed'); } });
    ['pointercancel', 'pointerleave', 'pointerup'].forEach((t) => b.addEventListener(t, () => setTimeout(() => b.classList.remove('pressed'), Math.max(0, hold - (performance.now() - since)))));
  });
}

/** The name on the home page meets the portrait exactly, whichever font the device has: SF Pro, Inter or a fallback. */
export function fitName(doc = document) {
  const h1 = doc.querySelector('#about h1'), hero = doc.getElementById('about');
  if (!h1 || !hero) return;
  const fit = () => {
    h1.style.fontSize = '';
    const range = doc.createRange(); range.selectNodeContents(h1.firstChild);
    const now = range.getBoundingClientRect().width, left = h1.getBoundingClientRect().left;
    if (!now) return;
    const size = parseFloat(getComputedStyle(h1).fontSize);
    // desktop: up to the same point on the artwork; phones: the page's own margins
    const goal = innerWidth > 900 ? doc.querySelector('.figure').getBoundingClientRect().left + hero.offsetHeight * 0.6476 - left : innerWidth * 0.89;
    h1.style.fontSize = `${(size * goal) / now}px`;
  };
  fit(); doc.fonts?.ready.then(fit); addEventListener('resize', fit);
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * Background zoom between sections. `enter` goes 0→1 as the section's top rises into
 * the screen (zooms in to rest); `leave` goes 0→1 as its top moves up off the screen
 * (zooms out and fades). s = scale, o = opacity of the section's background layer.
 */
export function bgFx(top, bottom, vh) {
  const enter = clamp01((vh - top) / vh);
  // leaving = how far the top has moved above the screen, over the section's height (at most one screen)
  const leave = clamp01(-top / Math.max(1, Math.min(bottom - top, vh)));
  return { s: 1 + 0.14 * (1 - enter) - 0.12 * leave, o: (0.35 + 0.65 * enter) * (1 - 0.75 * leave) };
}

export function initBgFx(doc = document) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // the first section is the hero: it has its own scroll-out (initHeroFx)
  const sections = [...doc.querySelectorAll('main > section')].slice(1);
  if (!sections.length) return;
  doc.documentElement.classList.add('fx');
  let queued = false;
  const paint = () => {
    queued = false;
    const vh = innerHeight;
    for (const el of sections) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > 2 * vh) continue;
      const { s, o } = bgFx(r.top, r.bottom, vh);
      el.style.setProperty('--s', s.toFixed(4));
      el.style.setProperty('--o', o.toFixed(3));
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  paint();
}

/**
 * Hero scroll-out, after the hero on vzip-web.github.io/Tineesha-portfolio:
 * over the hero's height the background turns a few degrees, zooms and fades,
 * while the copy lifts, grows slightly and is gone by 78%.
 */
export function heroFx(t, mobile) {
  t = clamp01(t);
  const end = mobile ? 1.3 : 1.6;
  const c = Math.min(1, t / 0.78);
  return {
    rot: 6 * t, scale: 1 + t * (end - 1), bgO: 1 - Math.max(0, (t - 0.2) / 0.8),
    copyY: c ? -48 * c : 0, copyS: 1 + 0.18 * c, copyO: 1 - c,
  };
}

export function initHeroFx(doc = document) {
  const bar = doc.querySelector('.sp');
  const hero = doc.querySelector('main > section');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bg = !reduce && hero?.querySelector('[data-hero-bg]');
  const copy = !reduce && hero?.querySelector('[data-hero-copy]');
  let queued = false, last = -1;
  const paint = () => {
    queued = false;
    const max = Math.max(1, doc.documentElement.scrollHeight - innerHeight);
    if (bar) bar.style.transform = `scaleX(${clamp01(scrollY / max).toFixed(4)})`;
    if (!bg && !copy) return;
    const t = clamp01(scrollY / Math.max(1, hero.offsetHeight));
    if (t === last) return;
    last = t;
    const f = heroFx(t, innerWidth <= 900);
    if (bg) { bg.style.transform = `rotate(${f.rot.toFixed(2)}deg) scale(${f.scale.toFixed(4)})`; bg.style.opacity = f.bgO.toFixed(3); }
    if (copy) { copy.style.transform = `translate3d(0,${f.copyY.toFixed(1)}px,0) scale(${f.copyS.toFixed(4)})`; copy.style.opacity = f.copyO.toFixed(3); }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { last = -1; queue(); });
  paint();
}

/** Wrap each letter of a heading in <span class="ch" style="--i:n"> (words kept unbroken) for the rise-in. */
export function splitLetters(el) {
  let label = '', i = 0;
  for (const node of [...el.childNodes]) {
    if (node.nodeType === 3) {
      label += node.textContent;
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const word = document.createElement('span');
        word.className = 'wd';
        for (const ch of part) {
          const s = document.createElement('span');
          s.className = 'ch'; s.textContent = ch; s.style.setProperty('--i', String(i++));
          word.append(s);
        }
        frag.append(word);
      });
      node.replaceWith(frag);
    } else {
      label += node.nodeName === 'BR' ? ' ' : node.textContent;
    }
  }
  el.setAttribute('aria-label', label.replace(/\s+/g, ' ').trim());
  [...el.children].forEach((c) => c.setAttribute('aria-hidden', 'true'));
  return el;
}
