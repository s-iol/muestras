(() => {
  const STATIC = document.documentElement.classList.contains('static');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Abierto / Cerrado (Booksy, America/Puerto_Rico) ---------- */
  const HOURS = { // minutes from midnight, 0 = domingo
    0: null, 1: [600, 780], 2: [480, 1080], 3: [480, 1080],
    4: [420, 1080], 5: [420, 1140], 6: [420, 1110]
  };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = m => {
    let h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${String(mm).padStart(2, '0')} ${ap}`;
  };
  function prNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    const min = (parseInt(get('hour'), 10) % 24) * 60 + parseInt(get('minute'), 10);
    return { day, min };
  }
  function status() {
    const { day, min } = prNow();
    const t = HOURS[day];
    if (t && min >= t[0] && min < t[1]) return { open: true, text: `Abierto ahora · hasta las ${fmt(t[1])}`, day };
    if (t && min < t[0]) return { open: false, text: `Cerrado · abre hoy a las ${fmt(t[0])}`, day };
    for (let i = 1; i <= 7; i++) {
      const d = (day + i) % 7, h = HOURS[d];
      if (h) {
        const when = i === 1 ? 'mañana' : `el ${DAYS[d]}`;
        return { open: false, text: `Cerrado · abre ${when} a las ${fmt(h[0])}`, day };
      }
    }
  }
  function paint() {
    const s = status();
    document.querySelectorAll('[data-status]').forEach(el => {
      el.classList.toggle('open', s.open);
      el.classList.toggle('closed', !s.open);
      el.querySelector('b').textContent = s.text;
    });
    document.querySelectorAll('.hours tr').forEach(tr =>
      tr.classList.toggle('today', +tr.dataset.day === s.day));
  }
  paint();
  setInterval(paint, 60000);

  /* ---------- Tabs ---------- */
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const bar = document.querySelector('.tab-bar');
  function moveBar(btn) {
    bar.style.width = btn.offsetWidth + 'px';
    bar.style.transform = `translateX(${btn.offsetLeft}px)`;
  }
  tabs.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      tabs.forEach(b => {
        const on = b === btn;
        b.setAttribute('aria-selected', on);
        b.tabIndex = on ? 0 : -1;
        document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
      });
      moveBar(btn);
    });
    btn.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); n.click();
    });
  });
  const sel = () => moveBar(tabs.find(b => b.getAttribute('aria-selected') === 'true'));
  sel();
  addEventListener('resize', sel);
  document.fonts && document.fonts.ready.then(sel);

  /* ---------- Reveals ---------- */
  const reveals = document.querySelectorAll('.reveal');
  const cuts = document.querySelectorAll('.cut');
  if (STATIC || REDUCED || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('on'));
    cuts.forEach(c => c.classList.add('lit'));
    return;
  }
  // stagger siblings
  reveals.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    el.style.setProperty('--rd', (sibs.indexOf(el) * 0.09) + 's');
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  reveals.forEach(el => io.observe(el));

  const lio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('lit'); lio.unobserve(e.target); }
  }), { threshold: 0.45 });
  cuts.forEach(c => lio.observe(c));

  /* ---------- Sticky stack: the card underneath shrinks and dims ---------- */
  const list = [...cuts];
  let ticking = false;
  function stack() {
    ticking = false;
    list.forEach((c, i) => {
      const next = list[i + 1];
      if (!next) return;
      const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
      // 0 when next card is a full card-height below, 1 when it has landed on top
      const p = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
      c.style.transform = `scale(${1 - p * 0.06})`;
      c.style.setProperty('--dim', (p * 0.55).toFixed(3));
    });
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(stack); } }, { passive: true });
  stack();
})();
