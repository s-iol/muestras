/* Blue Nails by Karla · sample site v2 */
(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- hero entrance ---------- */
  const start = () => requestAnimationFrame(() => root.classList.add('ready'));
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(start);
  } else start();

  /* ---------- mobile dock ---------- */
  const dock = document.querySelector('.dock');
  if (dock) setTimeout(() => dock.classList.add('is-on'), isStatic ? 0 : 1300);

  /* ---------- static (screenshot) mode ---------- */
  if (isStatic) {
    $$('img[loading="lazy"]').forEach(i => i.loading = 'eager');
    $$('.reveal, .sms, .cierre').forEach(el => el.classList.add('is-in'));
    $$('.estudio').forEach(el => el.classList.add('is-lit'));
  } else if ('IntersectionObserver' in window) {
    /* reveals, staggered per batch */
    const io = new IntersectionObserver(entries => {
      let n = 0;
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        if (!el.closest('.hero')) el.style.setProperty('--d', (n++ * 0.08) + 's');
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    $$('.reveal, .sms, .cierre').forEach(el => io.observe(el));

    /* the lamp switches on */
    const lamp = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-lit'); lamp.unobserve(e.target); }
      });
    }, { threshold: 0.3 });
    $$('.estudio').forEach(el => lamp.observe(el));
  } else {
    $$('.reveal, .sms, .cierre').forEach(el => el.classList.add('is-in'));
    $$('.estudio').forEach(el => el.classList.add('is-lit'));
  }

  /* ---------- la vitrina: each set tilts up and settles as it reaches you ---------- */
  const cases = $$('.case').map(c => ({
    el: c,
    frame: c.querySelector('.case__frame'),
    sheen: c.querySelector('.case__sheen'),
    name: c.querySelector('.case__name'),
    side: Number(c.dataset.side) || 1
  }));

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);

  function paint() {
    const vh = window.innerHeight;
    const mobile = window.innerWidth < 900;
    cases.forEach(c => {
      const r = c.frame.getBoundingClientRect();
      // 0 when the case's top enters the bottom of the screen, 1 when its middle reaches ~55% of the screen
      const raw = (vh - r.top) / (vh * 0.55 + r.height * 0.5);
      const p = ease(clamp(raw, 0, 1));
      const t = 1 - p;
      const rx = t * (mobile ? 20 : 16);
      const ry = t * c.side * (mobile ? -8 : -14);
      const rz = t * c.side * 3;
      const s = 0.84 + p * 0.16;
      c.frame.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${s.toFixed(3)})`;
      c.frame.style.opacity = (0.35 + p * 0.65).toFixed(3);
      // light crossing the glass, keyed to scroll
      const sweep = clamp((vh * 0.85 - r.top) / (vh * 0.9), 0, 1);
      c.sheen.style.setProperty('--sx', (-120 + sweep * 360).toFixed(1) + '%');
      // the name drifts in from its side
      c.name.style.setProperty('--nx', (t * c.side * (mobile ? 40 : 90)).toFixed(1) + 'px');
    });
  }

  if (cases.length && !isStatic && !reduced) {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { paint(); ticking = false; });
    };
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    /* desktop: the glass follows your pointer like a jewel under a light */
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      cases.forEach(c => {
        const glass = c.el.querySelector('.case__glass');
        const stage = c.el.querySelector('.case__stage');
        stage.addEventListener('pointermove', e => {
          const b = stage.getBoundingClientRect();
          const x = (e.clientX - b.left) / b.width - 0.5;
          const y = (e.clientY - b.top) / b.height - 0.5;
          glass.style.transform = `rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 9).toFixed(2)}deg) translateZ(10px)`;
        });
        stage.addEventListener('pointerleave', () => { glass.style.transform = ''; });
      });
    }
  } else {
    cases.forEach(c => c.sheen.style.setProperty('--sx', '240%'));
  }

  /* ---------- aguinaldo: countdown in Puerto Rico time ---------- */
  const agu = document.getElementById('aguinaldo');
  const count = document.querySelector('[data-countdown]');
  if (agu && count) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Puerto_Rico', year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(new Date()).reduce((o, p) => (o[p.type] = p.value, o), {});
    const m = Number(parts.month), d = Number(parts.day);
    const inSeason = (m === 11 && d >= 15) || m === 12 || (m === 1 && d <= 6);
    if (!inSeason) {
      agu.hidden = true;
    } else if (m === 12 && d < 24) {
      const left = 24 - d;
      count.innerHTML = left === 1 ? 'Mañana es <b>Nochebuena</b>' : `Faltan <b>${left} días</b> para Nochebuena`;
    } else if (m === 12 && d === 24) {
      count.innerHTML = 'Hoy es <b>Nochebuena</b>';
    } else if (m === 1) {
      count.innerHTML = 'Para tus <b>Reyes</b>';
    } else if (m === 11) {
      count.innerHTML = 'Separa tu cita de <b>diciembre</b>';
    } else {
      count.innerHTML = 'Para despedir el <b>año</b>';
    }
  }
})();
