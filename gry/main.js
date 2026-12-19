(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- open / closed, Puerto Rico time ---------- */
  // Booksy regular hours. 0 = domingo. Minutes from midnight.
  const HOURS = { 3: [540, 960], 4: [540, 1020], 5: [540, 1020] };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = m => {
    const h = Math.floor(m / 60), mm = m % 60;
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  };
  function prNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, min: (+get('hour') % 24) * 60 + +get('minute') };
  }
  function status() {
    const { day, min } = prNow();
    const today = HOURS[day];
    if (today && min >= today[0] && min < today[1]) {
      if (today[1] - min <= 60) return { cls: 'is-soon', text: `Cierra pronto · a las ${fmt(today[1])}`, day };
      return { cls: 'is-open', text: `Abierto ahora · hasta las ${fmt(today[1])}`, day };
    }
    if (today && min < today[0]) return { cls: 'is-closed', text: `Cerrado · abre hoy a las ${fmt(today[0])}`, day };
    for (let i = 1; i <= 7; i++) {
      const d = (day + i) % 7;
      if (HOURS[d]) {
        const when = i === 1 ? 'mañana' : `el ${DAYS[d]}`;
        return { cls: 'is-closed', text: `Cerrado · abre ${when} a las ${fmt(HOURS[d][0])}`, day };
      }
    }
  }
  function paintStatus() {
    const s = status();
    document.querySelectorAll('[data-status]').forEach(el => {
      el.classList.remove('is-open', 'is-soon', 'is-closed');
      el.classList.add(s.cls);
      el.querySelector('.status__text').textContent = s.text;
    });
    document.querySelectorAll('[data-status-big]').forEach(el => {
      el.classList.remove('is-open', 'is-soon', 'is-closed');
      el.classList.add(s.cls);
      el.textContent = s.text;
    });
    document.querySelectorAll('.hours tr').forEach(tr => {
      const d = +tr.dataset.day;
      tr.classList.toggle('is-today', d === s.day);
      tr.classList.toggle('is-closed-day', !HOURS[d]);
    });
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- scroll reveals ---------- */
  const rv = document.querySelectorAll('.rv');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    rv.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach(el => io.observe(el));
  }

  /* ---------- hair-color strip ---------- */
  const strip = document.querySelector('[data-strip]');
  const swatches = [...strip.querySelectorAll('.swatch')];
  const toneName = document.querySelector('[data-tone-name]');
  const toneLink = document.querySelector('[data-tone-link]');
  let auto = null, touched = false;
  function open(sw) {
    swatches.forEach(s => {
      const on = s === sw;
      s.classList.toggle('is-open', on);
      s.setAttribute('aria-expanded', on);
    });
    const tone = sw.dataset.tone;
    toneName.textContent = tone;
    toneLink.href = `sms:+17874079224?&body=${encodeURIComponent(`Hola Gry, me interesa el color ${tone.toLowerCase()}.`)}`;
  }
  const fine = matchMedia('(hover: hover) and (min-width: 761px)').matches;
  swatches.forEach(sw => {
    sw.addEventListener('click', () => { touched = true; stop(); open(sw); });
    if (fine) sw.addEventListener('mouseenter', () => { touched = true; stop(); open(sw); });
  });
  function stop() { clearInterval(auto); auto = null; }
  function start() {
    if (auto || touched || isStatic || reduce) return;
    auto = setInterval(() => {
      const i = swatches.findIndex(s => s.classList.contains('is-open'));
      open(swatches[(i + 1) % swatches.length]);
    }, 3800);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.35 }).observe(strip);
  }

  /* ---------- service tabs ---------- */
  const tabs = [...document.querySelectorAll('[data-tabs] [role=tab]')];
  function select(tab) {
    const key = tab.dataset.tab;
    tabs.forEach(t => t.setAttribute('aria-selected', t === tab));
    document.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('is-on', p.dataset.panel === key));
    document.querySelectorAll('[data-photo]').forEach(p => p.classList.toggle('is-on', p.dataset.photo === key));
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); select(n);
    });
  });

  /* ---------- shine on the hero mirror, now and then ---------- */
  const shine = document.querySelector('.mirror .shine');
  if (shine && !isStatic && !reduce) {
    setInterval(() => {
      shine.style.animation = 'none';
      void shine.offsetWidth;
      shine.style.animation = '';
    }, 9000);
  }
})();
