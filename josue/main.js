(() => {
  const root = document.documentElement;
  const isStatic = /[?&]static=1/.test(location.search);
  if (isStatic) root.classList.add('static');

  /* ---------- open now (Booksy hours, Puerto Rico time) ---------- */
  // minutes from midnight; index 0 = domingo
  const HOURS = {
    0: null,
    1: [9 * 60, 18 * 60],
    2: null,
    3: [13 * 60, 17 * 60],
    4: [10 * 60 + 30, 18 * 60],
    5: [8 * 60 + 30, 17 * 60],
    6: [7 * 60, 15 * 60]
  };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = (m) => {
    let h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + (mm ? ':' + String(mm).padStart(2, '0') : '') + ' ' + ap;
  };
  function prNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, min: (+get('hour') % 24) * 60 + +get('minute') };
  }
  function status() {
    const { day, min } = prNow();
    const today = HOURS[day];
    if (today && min >= today[0] && min < today[1]) {
      return { open: true, text: 'Abierto ahora · hasta las ' + fmt(today[1]), day };
    }
    if (today && min < today[0]) {
      return { open: false, text: 'Cerrado · abre hoy a las ' + fmt(today[0]), day };
    }
    for (let i = 1; i <= 7; i++) {
      const d = (day + i) % 7;
      if (HOURS[d]) {
        const when = i === 1 ? 'mañana' : 'el ' + DAYS[d];
        return { open: false, text: 'Cerrado · abre ' + when + ' a las ' + fmt(HOURS[d][0]), day };
      }
    }
  }
  function paint() {
    const s = status();
    document.querySelectorAll('[data-status]').forEach((el) => el.setAttribute('data-open', s.open ? '1' : '0'));
    document.querySelectorAll('[data-status-text]').forEach((el) => (el.textContent = s.text));
    document.querySelectorAll('[data-hours] li').forEach((li) => li.classList.toggle('today', +li.dataset.day === s.day));
  }
  paint();
  setInterval(paint, 60000);

  /* ---------- reveals ---------- */
  const targets = document.querySelectorAll('.reveal, [data-chart]');
  if (isStatic || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    targets.forEach((el) => io.observe(el));
    // safety: never leave content hidden
    setTimeout(() => targets.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight) el.classList.add('in');
    }), 2500);
  }

  /* ---------- fade chart: touch / keyboard reveal ---------- */
  const cols = document.querySelectorAll('.chart .col');
  cols.forEach((c) => {
    c.tabIndex = 0;
    c.addEventListener('click', () => {
      const on = c.classList.contains('is-active');
      cols.forEach((x) => x.classList.remove('is-active'));
      if (!on) c.classList.add('is-active');
    });
    c.addEventListener('focus', () => { cols.forEach((x) => x.classList.remove('is-active')); c.classList.add('is-active'); });
  });

  /* ---------- mobile: color comes in as each portrait reaches the middle ---------- */
  if (!isStatic && matchMedia('(max-width:760px)').matches && 'IntersectionObserver' in window) {
    const mid = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-active', e.isIntersecting));
    }, { rootMargin: '-35% 0px -35% 0px' });
    cols.forEach((c) => mid.observe(c));
  }
})();
