(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // hero letters: stagger index
  document.querySelectorAll('.hero__word span').forEach((s, i) => s.style.setProperty('--i', i));
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  setTimeout(go, 1200);

  // static mode: load lazy images now
  const vq = location.search.match(/[?&]vh=(d+)/);
  if (isStatic && vq) root.style.setProperty("--vu", (vq[1] / 100) + "px");
  if (isStatic) document.querySelectorAll('img[loading="lazy"]').forEach(i => i.loading = 'eager');

  /* ---------- open / closed, Puerto Rico time ---------- */
  const OPEN = { 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: [9, 18] }; // Tue–Sat 9:00–18:00
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = h => (h > 12 ? h - 12 : h) + ':00 ' + (h >= 12 ? 'pm' : 'am');
  function prNow() {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const get = t => p.find(x => x.type === t).value;
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { d: wd, m: (+get('hour') % 24) * 60 + +get('minute') };
  }
  function status() {
    const { d, m } = prNow();
    const today = OPEN[d];
    if (today && m >= today[0] * 60 && m < today[1] * 60) {
      const left = today[1] * 60 - m;
      return { open: true, html: left <= 60 ? `<b>Abierto ahora</b> cierra pronto, a las ${fmt(today[1])}` : `<b>Abierto ahora</b> hasta las ${fmt(today[1])}` };
    }
    if (today && m < today[0] * 60) return { open: false, html: `<b>Cerrado</b> abre hoy a las ${fmt(today[0])}` };
    for (let k = 1; k <= 7; k++) {
      const nd = (d + k) % 7;
      if (OPEN[nd]) return { open: false, html: `<b>Cerrado</b> abre ${k === 1 ? 'mañana' : 'el ' + DAYS[nd]} a las ${fmt(OPEN[nd][0])}` };
    }
  }
  const st = status();
  document.querySelectorAll('[data-status]').forEach(el => {
    el.classList.add(st.open ? 'is-open' : 'is-closed');
    el.innerHTML = '<span class="dot"></span>' + st.html;
  });
  const todayRow = document.querySelector(`.hours tr[data-d="${prNow().d}"]`);
  if (todayRow) todayRow.classList.add('today');

  /* ---------- reveals ---------- */
  const reveals = document.querySelectorAll('.reveal');
  // stagger siblings
  const groups = new Map();
  reveals.forEach(el => { const p = el.parentElement; const n = groups.get(p) || 0; el.style.setProperty('--st', Math.min(n, 5)); groups.set(p, n + 1); });
  if (isStatic || reduce || !('IntersectionObserver' in window)) reveals.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    reveals.forEach(el => io.observe(el));
  }

  /* ---------- color melt (pinned scroll) ---------- */
  const melt = document.querySelector('.melt');
  const steps = [...document.querySelectorAll('.step')];
  const ticks = [...document.querySelectorAll('.melt__ticks li')];
  let cur = -1;
  function setStep(i) {
    if (i === cur) return; cur = i;
    steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
    ticks.forEach((t, k) => t.classList.toggle('is-on', k === i));
  }
  let ticking = false;
  function onScroll() {
    ticking = false;
    const r = melt.getBoundingClientRect();
    const total = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / total));
    melt.style.setProperty('--p', p.toFixed(4));
    setStep(p < .34 ? 0 : p < .68 ? 1 : 2);
    // nav colour over dark sections
    const nav = document.getElementById('nav');
    const probe = 40;
    const dark = [...document.querySelectorAll('.hero,.melt,.vip,.foot')].some(s => { const b = s.getBoundingClientRect(); return b.top <= probe && b.bottom >= probe; });
    nav.classList.toggle('on-dark', dark);
  }
  if (!isStatic && !reduce) {
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  } else {
    ticks.forEach(t => t.classList.add('is-on'));
  }

  /* ---------- swatch tabs ---------- */
  const tabs = [...document.querySelectorAll('.sw')];
  const pics = [...document.querySelectorAll('.carta__pic img')];
  const cap = document.querySelector('[data-cap]');
  function pick(cat, focus) {
    tabs.forEach(t => { const on = t.dataset.cat === cat; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    document.querySelectorAll('.panel').forEach(p => { const on = p.id === 'p-' + cat; p.hidden = !on; if (on && cap) cap.textContent = p.dataset.cap; });
    pics.forEach(i => i.classList.toggle('is-on', i.dataset.cat === cat));
  }
  tabs.forEach((t, i) => {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener('click', () => pick(t.dataset.cat));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length].dataset.cat, true); }
    });
  });
  // links from the melt section that point at a category
  document.querySelectorAll('a[data-cat]').forEach(a => a.addEventListener('click', () => pick(a.dataset.cat)));
})();
