(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- open / closed in Puerto Rico time (Booksy hours) ---------- */
  // Lun-Vie: 9:00-12:00 y 1:00-5:00. Sáb y Dom cerrado.
  const BLOCKS = [[9 * 60, 12 * 60], [13 * 60, 17 * 60]];
  const isWorkday = d => d >= 1 && d <= 5;
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = m => { const h = Math.floor(m / 60); return (h > 12 ? h - 12 : h) + ':00 ' + (h >= 12 ? 'PM' : 'AM'); };

  function prNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { wd, mins: (parseInt(get('hour'), 10) % 24) * 60 + parseInt(get('minute'), 10) };
  }

  function status() {
    const { wd, mins } = prNow();
    if (isWorkday(wd)) {
      for (const [a, b] of BLOCKS) {
        if (mins >= a && mins < b) return { open: true, wd, title: 'Abierto ahora', sub: 'hasta las ' + fmt(b) };
      }
      const next = BLOCKS.find(([a]) => mins < a);
      if (next) return { open: false, wd, title: 'Cerrado ahora', sub: 'abre hoy a las ' + fmt(next[0]) };
    }
    for (let i = 1; i <= 7; i++) {
      const d = (wd + i) % 7;
      if (isWorkday(d)) return { open: false, wd, title: 'Cerrado ahora', sub: 'abre ' + (i === 1 ? 'mañana' : 'el ' + DAYS[d]) + ' a las 9:00 AM' };
    }
  }

  function paint() {
    const s = status();
    document.querySelectorAll('[data-status]').forEach(el => (el.textContent = s.title));
    document.querySelectorAll('[data-status-sub]').forEach(el => (el.textContent = s.sub));
    document.querySelectorAll('[data-dot]').forEach(el => { el.classList.toggle('open', s.open); el.classList.toggle('closed', !s.open); });
    document.querySelectorAll('#hours li').forEach(li => {
      const d = +li.dataset.day;
      li.classList.toggle('today', d === s.wd);
      li.classList.toggle('closed-day', !isWorkday(d));
    });
  }
  paint();
  setInterval(paint, 60000);

  /* ---------- reveals ---------- */
  const items = document.querySelectorAll('.r, .r-pop');
  const heroLines = document.querySelectorAll('.hero-title .ln');
  heroLines.forEach((el, i) => { el.firstElementChild.style.transitionDelay = (0.1 + i * 0.09) + 's'; });
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    // stagger siblings in the same parent
    const groups = new Map();
    items.forEach(el => {
      if (el.closest('.hero-title')) return;
      const p = el.parentElement;
      const n = groups.get(p) || 0;
      if (!el.className.match(/\bd\d\b/)) el.style.transitionDelay = (n * 0.08) + 's';
      groups.set(p, n + 1);
      io.observe(el);
    });
    requestAnimationFrame(() => heroLines.forEach(el => el.classList.add('in')));
  }

  /* ---------- UV Lamp sweep (scroll-linked, transform only) ---------- */
  const stage = document.querySelector('[data-uv]');
  if (stage) {
    const frame = stage.querySelector('.uv-frame');
    const setH = () => frame.style.setProperty('--h', frame.offsetHeight + 'px');
    setH();
    window.addEventListener('resize', setH);
    if (isStatic || reduce) {
      frame.style.setProperty('--p', isStatic ? 0.62 : 1);
    } else {
      let ticking = false;
      const update = () => {
        ticking = false;
        const r = frame.getBoundingClientRect();
        const vh = window.innerHeight;
        // starts when the photo's top reaches 85% of the screen, finishes when its bottom reaches 45%
        const start = vh * 0.85, end = vh * 0.45 - r.height;
        let p = (start - r.top) / (start - end);
        p = Math.max(0, Math.min(1, p));
        frame.style.setProperty('--p', p.toFixed(4));
      };
      const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
      window.addEventListener('scroll', onScroll, { passive: true });
      update();
    }
  }

  /* ---------- tabs: full sets / retoques ---------- */
  const seg = document.querySelector('.seg');
  seg.addEventListener('click', e => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    const tab = b.dataset.tab;
    seg.dataset.on = tab;
    seg.querySelectorAll('.seg-btn').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on); });
    document.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== tab; });
  });

  /* ---------- set picker ---------- */
  const SETS = [
    { name: 'Efectos suaves', sub: 'YY, U2, W3', price: '$120', img: 'img/set-suave.jpg', alt: 'Set de pestañas livianas visto de lado' },
    { name: 'Effect Volume', sub: 'Full set W5, U5, V5', price: '$130<sup>+</sup>', img: 'img/set-effect.jpg', alt: 'Clienta de pelo rizo con pestañas oscuras y llenas' },
    { name: 'Medusa, Mermaid, Anime', sub: 'Los sets con carácter', price: '$145<sup>+</sup>', img: 'img/set-mermaid-aqua.jpg', alt: 'Pestañas color aqua con ojos verdes y pelo rosa' },
    { name: 'Volumen artesanal', sub: 'El tope del menú', price: '$160<sup>+</sup>', img: 'img/set-volumen.jpg', alt: 'Macro de dos ojos con sets oscuros completos' }
  ];
  SETS.forEach(s => { const i = new Image(); i.src = s.img; });
  const show = document.querySelector('.show');
  const img = show.querySelector('[data-show-img]');
  const q = k => show.querySelector('[data-show-' + k + ']');
  document.querySelectorAll('.style').forEach(btn => {
    btn.addEventListener('click', () => {
      const s = SETS[+btn.dataset.i];
      document.querySelectorAll('.style').forEach(x => { const on = x === btn; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
      const apply = () => {
        img.src = s.img; img.alt = s.alt;
        q('name').textContent = s.name; q('sub').textContent = s.sub; q('price').innerHTML = s.price;
        requestAnimationFrame(() => show.classList.remove('swap'));
      };
      if (reduce) return apply();
      show.classList.add('swap');
      setTimeout(apply, 220);
    });
  });
})();
if (/[?&]static=1/.test(location.search)) window.addEventListener('load', () => { setTimeout(() => { document.body.dataset.h = document.documentElement.scrollHeight; }, 300); });
