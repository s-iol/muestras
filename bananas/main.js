(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- live open / closed (Puerto Rico time) ---------- */
  // From Booksy: martes, miércoles, viernes y sábado, 9:00 a 12:00.
  const OPEN = { 2: [9, 12], 3: [9, 12], 5: [9, 12], 6: [9, 12] };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function prNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    const h = parseInt(get('hour'), 10) % 24;
    const m = parseInt(get('minute'), 10);
    return { wd, mins: h * 60 + m };
  }

  function status() {
    const { wd, mins } = prNow();
    const today = OPEN[wd];
    if (today && mins >= today[0] * 60 && mins < today[1] * 60) {
      const left = today[1] * 60 - mins;
      return { open: true, wd, title: 'Abierto ahora', sub: left <= 45 ? `Cierra pronto, a las 12:00 del mediodía` : 'Hasta las 12:00 del mediodía' };
    }
    if (today && mins < today[0] * 60) {
      return { open: false, wd, title: 'Cerrado ahora', sub: 'Abre hoy a las 9:00 AM' };
    }
    for (let i = 1; i <= 7; i++) {
      const d = (wd + i) % 7;
      if (OPEN[d]) {
        const when = i === 1 ? 'mañana' : `el ${DAYS[d]}`;
        return { open: false, wd, title: 'Cerrado ahora', sub: `Abre ${when} a las 9:00 AM` };
      }
    }
  }

  function paintStatus() {
    const s = status();
    document.querySelectorAll('[data-status]').forEach(el => el.textContent = s.title);
    document.querySelectorAll('[data-status-sub]').forEach(el => el.textContent = s.sub);
    document.querySelectorAll('[data-dot]').forEach(el => {
      el.classList.toggle('open', s.open);
      el.classList.toggle('closed', !s.open);
    });
    document.querySelectorAll('#hours li').forEach(li => {
      const d = +li.dataset.day;
      li.classList.toggle('today', d === s.wd);
      li.classList.toggle('closed-day', !OPEN[d]);
    });
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- size switch ---------- */
  const sw = document.querySelector('.size-switch');
  const grid = document.querySelector('.svc-grid');
  if (sw && grid) {
    sw.addEventListener('click', e => {
      const b = e.target.closest('button[data-size]');
      if (!b) return;
      const size = b.dataset.size;
      if (grid.dataset.sizeNow === size) return;
      sw.dataset.on = size;
      sw.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b));
      grid.dataset.sizeNow = size;
      grid.querySelectorAll('[data-s]').forEach(el => {
        el.textContent = el.dataset[size];
        if (el.classList.contains('amt') && !reduce) {
          el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
        }
      });
      grid.querySelectorAll('[data-only]').forEach(li => li.hidden = li.dataset.only !== size);
    });
    grid.querySelectorAll('.from').forEach(el => el.textContent = el.dataset.s);
  }

  /* ---------- reveals ---------- */
  const groups = new Map();
  const reveal = el => el.classList.add('in');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.rv,.pop,.steps').forEach(reveal);
  } else {
    // stagger siblings that enter together
    document.querySelectorAll('.rv').forEach(el => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      el.style.setProperty('--rd', (Math.min(i, 6) * 0.08) + 's');
      groups.set(p, i + 1);
    });
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    document.querySelectorAll('.rv,.pop,.steps').forEach(el => io.observe(el));
    // hero plays on load
    requestAnimationFrame(() => document.querySelectorAll('.hero .rv,.hero .pop').forEach(reveal));
  }

  /* ---------- screenshot helper: report page height ---------- */
  if (root.classList.contains('full')) {
    const mark = () => { root.dataset.h = Math.ceil(document.documentElement.scrollHeight); };
    window.addEventListener('load', mark); mark();
  }

  /* ---------- sticky bar ---------- */
  const bar = document.getElementById('bar');
  const hero = document.querySelector('.hero');
  if (bar && hero && !isStatic) {
    const onScroll = () => bar.classList.toggle('show', window.scrollY > hero.offsetHeight * 0.55);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
})();
