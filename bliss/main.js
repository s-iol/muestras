(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- "Hoy en Cerro Gordo": live Puerto Rico time -> moment of the day ---------- */
  const moments = [
    { from: 5,  to: 11, ch: 0, say: 'hora de pan sobao y desayuno' },
    { from: 11, to: 14, ch: 1, say: 'hora de almuerzo criollo' },
    { from: 14, to: 17, ch: 2, say: 'hora de algo dulce' },
    { from: 17, to: 22, ch: 3, say: 'noche de pizza pa’ la casa' },
  ];
  const nowLink = document.querySelector('[data-now]');
  let nowCh = 0;
  function tick() {
    const d = new Date();
    const parts = Object.fromEntries(new Intl.DateTimeFormat('es-PR', {
      timeZone: 'America/Puerto_Rico', weekday: 'long', hour: 'numeric', minute: '2-digit', hour12: true
    }).formatToParts(d).map(p => [p.type, p.value]));
    const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Puerto_Rico', hour: 'numeric', hour12: false }).format(d)) % 24;
    const m = moments.find(x => h >= x.from && h < x.to);
    const day = parts.weekday.charAt(0).toUpperCase() + parts.weekday.slice(1);
    const ap = (parts.dayPeriod || '').toLowerCase().replace(/\s|\./g, '').replace('a.m', 'am').replace('p.m', 'pm');
    const clock = `${day}, ${parts.hour}:${parts.minute} ${ap.startsWith('p') ? 'pm' : 'am'} en Cerro Gordo:`;
    nowCh = m ? m.ch : 0;
    if (nowLink) {
      nowLink.querySelector('[data-now-clock]').textContent = clock;
      nowLink.querySelector('[data-now-say]').textContent = m ? m.say : 'tempranito hay pan sobao';
    }
  }
  tick();
  setInterval(tick, 30000);

  /* ---------- Un día en Bliss: pinned scroll timeline ---------- */
  const dia = document.querySelector('.dia');
  const chapters = [...document.querySelectorAll('.ch')];
  const stops = [...document.querySelectorAll('[data-go]')];
  const line = document.querySelector('.dia-line');
  let active = -1;

  function setActive(i) {
    if (i === active) return;
    active = i;
    chapters.forEach((c, k) => c.classList.toggle('is-on', k === i));
    stops.forEach((s, k) => s.classList.toggle('on', k === i));
    dia.dataset.on = i;
  }
  function measure() {
    if (line) dia.style.setProperty('--w', line.offsetWidth + 'px');
  }
  function onScroll() {
    const r = dia.getBoundingClientRect();
    const total = dia.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / total));
    dia.style.setProperty('--p', p.toFixed(4));
    setActive(Math.min(chapters.length - 1, Math.floor(p * chapters.length * 0.999)));
  }
  function goTo(i) {
    const top = dia.getBoundingClientRect().top + scrollY;
    const total = dia.offsetHeight - innerHeight;
    scrollTo({ top: top + total * ((i + 0.35) / chapters.length), behavior: reduce ? 'auto' : 'smooth' });
  }

  if (!isStatic && dia) {
    let ticking = false;
    addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); }
    }, { passive: true });
    addEventListener('resize', () => { measure(); onScroll(); });
    measure(); onScroll();
    stops.forEach(s => s.addEventListener('click', () => goTo(+s.dataset.go)));
    if (nowLink) nowLink.addEventListener('click', e => { e.preventDefault(); goTo(nowCh); });
  } else if (dia) {
    chapters.forEach(c => c.classList.add('is-on'));
  }

  /* ---------- scroll reveals with stagger ---------- */
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      const shown = entries.filter(e => e.isIntersecting);
      shown.forEach((e, k) => {
        e.target.style.transitionDelay = (k * 0.08) + 's';
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  }

  /* ---------- menu: photo follows the cursor on hover (desktop) ---------- */
  const float = document.querySelector('.menu-float');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (float && fine && !reduce) {
    const img = float.querySelector('img');
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, rot = 0;
    const loop = () => {
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      const vx = (tx - x) * 0.05; rot += (Math.max(-12, Math.min(12, vx)) - rot) * 0.2;
      float.style.transform = `translate3d(${x - 130}px, ${y - 160}px, 0) rotate(${rot}deg) scale(${float.classList.contains('on') ? 1 : .6})`;
      raf = requestAnimationFrame(loop);
    };
    document.querySelectorAll('.row').forEach(row => {
      row.addEventListener('mouseenter', e => {
        img.src = row.dataset.img;
        if (!raf) { x = tx = e.clientX; y = ty = e.clientY; loop(); }
        float.classList.add('on');
      });
      row.addEventListener('mouseleave', () => float.classList.remove('on'));
    });
    addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  }
})();
