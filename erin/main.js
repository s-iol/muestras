(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isStatic) document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager');

  /* ---------- live open / closed, Puerto Rico time (Booksy hours) ---------- */
  // Martes a viernes 8:00-19:00, sábado 8:00-17:00. Domingo y lunes cerrado.
  const OPEN = { 2: [480, 1140], 3: [480, 1140], 4: [480, 1140], 5: [480, 1140], 6: [480, 1020] };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = m => { const h = Math.floor(m / 60), mm = m % 60; const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

  function prNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Puerto_Rico', weekday: 'short',
      hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { wd, mins: (parseInt(get('hour'), 10) % 24) * 60 + parseInt(get('minute'), 10) };
  }
  function status() {
    const { wd, mins } = prNow();
    const t = OPEN[wd];
    if (t && mins >= t[0] && mins < t[1]) {
      const left = t[1] - mins;
      return { open: true, wd, title: left <= 60 ? 'Cierra pronto' : 'Abierto ahora', sub: `Hoy hasta las ${fmt(t[1])}` };
    }
    if (t && mins < t[0]) return { open: false, wd, title: 'Cerrado ahora', sub: `Abre hoy a las ${fmt(t[0])}` };
    for (let i = 1; i <= 7; i++) {
      const d = (wd + i) % 7;
      if (OPEN[d]) return { open: false, wd, title: 'Cerrado ahora',
        sub: `Abre ${i === 1 ? 'mañana' : 'el ' + DAYS[d]} a las ${fmt(OPEN[d][0])}` };
    }
  }
  function paint() {
    const s = status();
    document.querySelectorAll('[data-status]').forEach(el => el.textContent = s.title);
    document.querySelectorAll('[data-status-sub]').forEach(el => el.textContent = s.sub);
    document.querySelectorAll('[data-dot]').forEach(el => { el.classList.toggle('open', s.open); el.classList.toggle('closed', !s.open); });
    document.querySelectorAll('#hours li').forEach(li => {
      const d = +li.dataset.day;
      li.classList.toggle('today', d === s.wd);
      li.classList.toggle('closed-day', !OPEN[d]);
    });
  }
  paint(); setInterval(paint, 60000);

  /* ---------- ruler numbers (inches) ---------- */
  document.querySelectorAll('.ruler-nums').forEach(ol => {
    for (let n = 2; n <= 22; n += 2) {
      const li = document.createElement('li');
      li.textContent = n === 22 ? '22″' : n;
      li.style.top = (n / 22 * 100) + '%';
      if (n === 22) li.style.transform = 'translateY(-100%)';
      if (n % 6 === 0 || n === 22) li.className = 'k';
      ol.appendChild(li);
    }
  });

  /* ---------- hero entrance ---------- */
  const start = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));
  const heroImg = document.querySelector('.hero-photo img');
  if (isStatic || reduce) root.classList.add('loaded');
  else if (heroImg && !heroImg.complete) { heroImg.addEventListener('load', start, { once: true }); setTimeout(start, 1200); }
  else start();

  /* ---------- nav ---------- */
  const nav = document.getElementById('nav');
  const onNav = () => nav.classList.toggle('scrolled', window.scrollY > 40);
  onNav(); window.addEventListener('scroll', onNav, { passive: true });

  /* ---------- reveals with stagger ---------- */
  const rv = document.querySelectorAll('.rv, .syllabus');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    rv.forEach(el => el.classList.add('in'));
  } else {
    const groups = new Map();
    document.querySelectorAll('.rv').forEach(el => {
      const p = el.parentElement, i = groups.get(p) || 0;
      el.style.setProperty('--rd', (Math.min(i, 6) * 0.09) + 's');
      groups.set(p, i + 1);
    });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach(el => io.observe(el));
  }

  /* ---------- signature: hair grows + ribbon fills with scroll ---------- */
  const ext = document.querySelector('.ext');
  const photo = document.querySelector('.ext-photo');
  const methods = [...document.querySelectorAll('.method')];
  if (ext && photo) {
    if (isStatic || reduce) { photo.style.setProperty('--g', 1); }
    else {
      let ticking = false;
      const update = () => {
        ticking = false;
        const r = ext.getBoundingClientRect(), vh = window.innerHeight;
        const p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height - vh * 0.35)));
        photo.style.setProperty('--g', (0.08 + p * 0.92).toFixed(3));
        // active method: the one closest to 45% of the viewport
        let best = null, bd = 1e9;
        methods.forEach(m => { const b = m.getBoundingClientRect(); const d = Math.abs(b.top + b.height / 2 - vh * 0.45); if (d < bd) { bd = d; best = m; } });
        methods.forEach(m => m.classList.toggle('on', m === best));
      };
      const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
      update(); window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', req);
    }
  }

  /* ---------- service tabs ---------- */
  const tabs = [...document.querySelectorAll('.tabs [role=tab]')];
  tabs.forEach(b => b.addEventListener('click', () => {
    tabs.forEach(x => {
      const on = x === b;
      x.setAttribute('aria-selected', on);
      const panel = document.getElementById(x.getAttribute('aria-controls'));
      panel.hidden = !on;
      if (on && !reduce) {
        [...panel.children].forEach((li, i) => li.style.setProperty('--i', i));
        panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
      }
    });
  }));
  document.querySelector('.tabs')?.addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement); if (i < 0) return;
    const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
    if (n === null) return;
    const t = tabs[(n + tabs.length) % tabs.length]; t.focus(); t.click();
  });
})();
