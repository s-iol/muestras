/* Cecilio Men's Stylist — interactions */
(() => {
  const root = document.documentElement;
  const STATIC = root.classList.contains('static');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CALM = STATIC || REDUCED;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // static/screenshot mode: load every image now
  if (STATIC) $$('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });

  /* ---------- masthead: split into letters ---------- */
  $$('.split').forEach(el => {
    const t = el.textContent;
    el.textContent = '';
    [...t].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i);
      s.textContent = c;
      el.appendChild(s);
    });
  });

  /* ---------- hero entrance ---------- */
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));
  if (CALM) root.classList.add('loaded');
  else if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(go);
  else go();

  /* ---------- hours, Puerto Rico time ---------- */
  // Booksy: Sun & Mon closed. Tue–Fri 9–2, 3–7. Sat 8–12, 1–6.
  const H = {
    0: [], 1: [],
    2: [[540, 840], [900, 1140]], 3: [[540, 840], [900, 1140]], 4: [[540, 840], [900, 1140]], 5: [[540, 840], [900, 1140]],
    6: [[480, 720], [780, 1080]]
  };
  const CLOSED_DATES = ['2026-12-18', '2027-01-01', '2027-01-06'];
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function prNow() {
    const p = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short'
    }).formatToParts(new Date()).reduce((a, x) => (a[x.type] = x.value, a), {});
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    return { y: +p.year, m: +p.month, d: +p.day, wd, min: (+p.hour % 24) * 60 + (+p.minute), hh: p.hour, mm: p.minute };
  }
  const fmt = m => {
    let h = Math.floor(m / 60), mi = m % 60;
    const ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return `${h}:${String(mi).padStart(2, '0')} ${ap}`;
  };
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const slotsFor = (date, wd) => CLOSED_DATES.includes(date) ? [] : H[wd];

  function status() {
    const n = prNow();
    const today = iso(n.y, n.m, n.d);
    const slots = slotsFor(today, n.wd);
    for (let i = 0; i < slots.length; i++) {
      const [a, b] = slots[i];
      if (n.min >= a && n.min < b) {
        const next = slots[i + 1];
        if (b - n.min <= 45) return { cls: 'is-open', short: 'Cierra pronto', long: next ? `Abierto · break a las ${fmt(b)}` : `Abierto · cierra a las ${fmt(b)}` };
        return { cls: 'is-open', short: 'Abierto ahora', long: next ? `Abierto ahora · hasta las ${fmt(b)}` : `Abierto ahora · hasta las ${fmt(b)}` };
      }
      if (n.min < a) {
        return i === 0
          ? { cls: 'is-closed', short: `Abre ${fmt(a)}`, long: `Cerrado · abre hoy a las ${fmt(a)}` }
          : { cls: 'is-break', short: 'En break', long: `En break · vuelve a las ${fmt(a)}` };
      }
    }
    // find next opening day
    const base = new Date(Date.UTC(n.y, n.m - 1, n.d));
    for (let k = 1; k <= 14; k++) {
      const dt = new Date(base.getTime() + k * 864e5);
      const wd = dt.getUTCDay();
      const s = slotsFor(iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()), wd);
      if (s.length) {
        const when = k === 1 ? 'mañana' : `el ${DAYS[wd]}`;
        return { cls: 'is-closed', short: `Cerrado · abre ${k === 1 ? 'mañana' : DAYS[wd]}`, long: `Cerrado · abre ${when} a las ${fmt(s[0][0])}` };
      }
    }
    return { cls: 'is-closed', short: 'Cerrado', long: 'Cerrado' };
  }

  function paintStatus() {
    const s = status();
    $$('[data-status-long]').forEach(el => { el.textContent = s.long; swap(el.parentElement, s.cls); });
    $$('[data-status-short]').forEach(el => { el.querySelector('span').textContent = s.short; swap(el, s.cls); });
    const wd = prNow().wd;
    $$('[data-hours] tr').forEach(tr => tr.classList.toggle('today', +tr.dataset.day === wd));
  }
  const swap = (el, cls) => { el.classList.remove('is-open', 'is-break', 'is-closed'); el.classList.add(cls); };

  /* ---------- HUD clock ---------- */
  const clock = $('[data-clock]');
  const tick = () => { const n = prNow(); if (clock) clock.textContent = `${n.hh}:${n.mm}`; };

  paintStatus(); tick();
  setInterval(() => { paintStatus(); tick(); }, 20000);

  /* ---------- reveals ---------- */
  $$('[data-stagger]').forEach(g => $$('[data-r]', g).forEach((el, i) => el.style.setProperty('--d', `${i * 0.09}s`)));
  // siblings inside the same parent get a small stagger too
  $$('.editorial, .copa__text, .mision__brief, .visita').forEach(g => {
    $$(':scope > [data-r]', g).forEach((el, i) => { if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', `${Math.min(i, 5) * 0.08}s`); });
  });

  const medal = $('[data-medal]');
  const objectives = $('[data-objectives]');
  const mision = $('.mision');
  const stars = $$('.hud__stars i');

  function runMission() {
    if (mision.dataset.ran) return;
    mision.dataset.ran = 1;
    const items = $$('li', objectives);
    items.forEach((li, i) => setTimeout(() => li.classList.add('ok'), CALM ? 0 : 450 + i * 650));
    stars.forEach((s, i) => setTimeout(() => s.classList.add('on'), CALM ? 0 : 300 + i * 260));
    setTimeout(() => mision.classList.add('done'), CALM ? 0 : 450 + items.length * 650 + 200);
  }

  if (CALM || !('IntersectionObserver' in window)) {
    $$('[data-r]').forEach(el => el.classList.add('in'));
    medal && medal.classList.add('in');
    runMission();
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    $$('[data-r]').forEach(el => io.observe(el));
    medal && io.observe(medal);
    const mio = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { runMission(); mio.disconnect(); }
    }), { threshold: 0.5 });
    objectives && mio.observe(objectives);
  }

  /* ---------- lookbook: pinned horizontal on desktop, swipe on phone ---------- */
  const lb = $('.lookbook');
  const track = $('[data-track]');
  const bar = $('[data-progress]');
  const desk = matchMedia('(min-width: 1000px)');
  let pinned = false, maxX = 0;

  function setupLookbook() {
    pinned = desk.matches && !CALM;
    lb.classList.toggle('is-pinned', pinned);
    track.style.transform = '';
    if (pinned) {
      maxX = Math.max(0, track.scrollWidth - innerWidth);
      lb.style.setProperty('--lb-h', `${innerHeight + maxX}px`);
    }
    onScroll();
  }
  track.addEventListener('scroll', () => {
    if (pinned) return;
    const m = track.scrollWidth - track.clientWidth;
    const p = m > 0 ? track.scrollLeft / m : 0;
    bar.style.transform = `scaleX(${0.12 + p * 0.88})`;
  }, { passive: true });

  /* ---------- parallax + nav ---------- */
  const par = $$('[data-par]');
  const nav = $('.nav');
  let lastY = scrollY, ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY;
    if (pinned) {
      const top = lb.offsetTop;
      const p = Math.min(1, Math.max(0, (y - top) / (lb.offsetHeight - innerHeight)));
      track.style.transform = `translate3d(${-p * maxX}px,0,0)`;
      bar.style.transform = `scaleX(${0.12 + p * 0.88})`;
    }
    if (!CALM && desk.matches) {
      par.forEach(img => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const f = parseFloat(img.dataset.par) || 0.06;
        const c = (r.top + r.height / 2 - innerHeight / 2);
        img.style.transform = `translate3d(0,${(-c * f).toFixed(1)}px,0) scale(1.12)`;
      });
    }
    if (!CALM) {
      const down = y > lastY && y > innerHeight * 0.6;
      nav.classList.toggle('is-hidden', down);
    }
    lastY = y;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', setupLookbook);
  addEventListener('load', setupLookbook);
  setupLookbook();
})();
