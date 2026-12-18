/* Bayamón Uñas By Amarylis · sample site v2 (vanilla) */
(() => {
  const root = document.documentElement;
  const STATIC = root.classList.contains('static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => innerWidth <= 860;

  /* ---------- lavender spikes (SVG symbols) ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const sprite = document.createElementNS(NS, 'svg');
  sprite.setAttribute('width', 0); sprite.setAttribute('height', 0);
  sprite.style.position = 'absolute';
  sprite.setAttribute('aria-hidden', 'true');
  // seeded random so every render (and every screenshot) is the same field
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const makeSpike = (id, florets, spread) => {
    const sym = document.createElementNS(NS, 'symbol');
    sym.id = id; sym.setAttribute('viewBox', '0 0 24 200');
    let out = `<path d="M12 200 C 12.6 150, 11.2 100, 12 ${14 + florets * 0.3}" fill="none" stroke="var(--st)" stroke-width="1.5" stroke-linecap="round"/>`;
    out += `<path d="M12 196 C 8 170, 6 150, 4 138" fill="none" stroke="var(--st)" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>`;
    for (let k = 0; k < florets; k++) {
      const t = k / (florets - 1);
      const y = 6 + t * 78 + t * t * 18;
      const side = k % 2 ? 1 : -1;
      const off = (1.6 + t * spread) * side;
      const rx = 2.3 + t * 1.3, ry = 3.6 + t * 1.6;
      const rot = side * (18 + t * 10);
      out += `<ellipse cx="${12 + off}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${12 + off} ${y})" fill="var(${k % 3 ? '--fl' : '--fl2'})"/>`;
      if (t > .45 && k % 2) out += `<ellipse cx="12" cy="${y + 2}" rx="${rx * .8}" ry="${ry * .85}" fill="var(--fl2)"/>`;
    }
    out += `<ellipse cx="12" cy="4" rx="1.8" ry="3" fill="var(--fl2)"/>`;
    sym.innerHTML = out;
    sprite.appendChild(sym);
  };
  makeSpike('lav-a', 14, 2.2);
  makeSpike('lav-b', 11, 2.8);
  makeSpike('lav-c', 17, 1.8);
  document.body.prepend(sprite);

  const sunflowerSVG = `<svg viewBox="0 0 60 220" aria-hidden="true">
    <path d="M30 220 C 31 170, 28 110, 30 50" stroke="#6F8460" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M30 150 C 40 138, 50 136, 56 140 C 48 148, 38 150, 30 150z" fill="#7E9070"/>
    <path d="M30 118 C 20 106, 9 104, 3 108 C 11 116, 21 118, 30 118z" fill="#7E9070"/>
    <g transform="translate(30 32)">${Array.from({length: 16}, (_, i) => `<ellipse cx="0" cy="-17" rx="4.4" ry="11" fill="${i % 2 ? '#F2C14E' : '#EDB43A'}" transform="rotate(${i * 22.5})"/>`).join('')}
    <circle r="10.5" fill="#6B4A2B"/><circle r="6" fill="#57391F"/></g></svg>`;

  const fillField = (field, opts) => {
    const layers = field.querySelectorAll('.field__layer');
    const W = field.clientWidth || innerWidth;
    const H = field.clientHeight || 300;
    layers.forEach((layer, li) => {
      const kind = layer.classList.contains('field__back') ? 0 : layer.classList.contains('field__mid') ? 1 : 2;
      const count = Math.round(W / (kind === 0 ? 11 : kind === 1 ? 17 : 26) * (opts.density || 1));
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const xr = (i + rnd() * .9) / count;
        const shape = opts.shape ? opts.shape(xr, kind) : 1;
        const hb = [0.42, 0.62, 0.86][kind];
        const h = H * hb * shape * (0.62 + rnd() * 0.45);
        if (h < 26) continue;
        const s = document.createElement('span');
        const base = ((rnd() - .5) * 8).toFixed(1);
        s.className = 'stem';
        const w = h * 0.12;
        s.style.cssText = `left:${(xr * 100).toFixed(2)}%;height:${h.toFixed(0)}px;width:${w.toFixed(1)}px;margin-left:${(-w / 2).toFixed(1)}px;--dur:${(4.6 + rnd() * 3.6).toFixed(2)}s;--del:${(-rnd() * 6).toFixed(2)}s;--amp:${(1.6 + rnd() * 2.6 + kind * .5).toFixed(2)}deg;transform:rotate(${base}deg)`;
        s.dataset.base = base;
        s.innerHTML = `<svg><use href="#lav-${'abc'[Math.floor(rnd() * 3)]}"/></svg>`;
        frag.appendChild(s);
      }
      if (kind === 2 && opts.sunflower != null) {
        const f = document.createElement('span');
        f.className = 'sunflower';
        const fh = H * (mobile() ? .78 : .9);
        f.style.cssText = `left:${opts.sunflower}%;height:${fh}px;width:${fh * .27}px;margin-left:${-fh * .135}px`;
        f.innerHTML = sunflowerSVG;
        frag.appendChild(f);
      }
      layer.appendChild(frag);
    });
  };

  const heroField = document.querySelector('.hero .field');
  // desktop: keep the field low under the text (left), fuller around the photos (right)
  const heroShape = (x, kind) => {
    // keep the nails visible: the field dips in front of the main photo
    const gap = (c, w) => 1 - Math.exp(-((x - c) ** 2) / (2 * w * w));
    if (mobile()) return (0.7 + 0.3 * Math.abs(Math.sin(x * 6.3))) * (kind === 0 ? 1 : 0.2 + 0.8 * gap(0.5, 0.12));
    const s = Math.min(1, Math.max(0, (x - 0.38) / 0.22));
    const base = 0.38 + 0.62 * (s * s * (3 - 2 * s));
    return kind === 0 ? base : base * (0.3 + 0.7 * gap(0.62, 0.075));
  };
  fillField(heroField, {shape: heroShape, sunflower: mobile() ? 12 : 44});
  const footField = document.querySelector('.field--foot');
  fillField(footField, {density: .9, sunflower: mobile() ? 82 : 88});

  /* breeze: stems lean toward the pointer (desktop only) */
  if (!reduce && !STATIC && matchMedia('(pointer:fine)').matches) {
    let raf = 0;
    const hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', e => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const nx = e.clientX / innerWidth - .5;
        heroField.style.setProperty('--wind', (nx * 7).toFixed(2));
        heroField.querySelectorAll('.field__front .stem, .field__mid .stem').forEach(s => {
          s.style.transform = `rotate(${(+s.dataset.base + nx * 7).toFixed(1)}deg)`;
        });
      });
    });
  }

  /* parallax of field layers on scroll */
  const layers = [...heroField.querySelectorAll('.field__layer')];
  const photo2 = document.querySelector('.hero__photo2');
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    document.getElementById('nav').classList.toggle('scrolled', y > 30);
    if (!reduce && !STATIC && y < innerHeight * 1.2) {
      layers.forEach(l => { const d = parseFloat(l.dataset.depth || 0); l.style.transform = `translate3d(0,${(-y * d).toFixed(1)}px,0)`; });
    }
    updateSteps();
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, {passive: true});

  /* ---------- reveal ---------- */
  const reveals = document.querySelectorAll('.reveal');
  const chips = document.querySelectorAll('.chip');
  if (STATIC || reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('on'));
    chips.forEach(el => el.classList.add('on'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        // stagger siblings that enter together
        const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
        el.style.setProperty('--rd', `${Math.min(sibs.indexOf(el), 5) * 0.09}s`);
        el.classList.add('on');
        io.unobserve(el);
      });
    }, {threshold: .14, rootMargin: '0px 0px -6% 0px'});
    reveals.forEach(el => io.observe(el));

    // the swatch fan: chips open one after another
    const railIO = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      chips.forEach((c, i) => { c.style.transitionDelay = `${Math.min(i, 7) * 0.08}s`; c.classList.add('on'); setTimeout(() => (c.style.transitionDelay = ''), 1800); });
      railIO.disconnect();
    }, {threshold: .2});
    railIO.observe(document.querySelector('.rail'));
  }

  /* ---------- rail: drag, arrows, progress ---------- */
  const rail = document.querySelector('[data-rail]');
  const bar = document.querySelector('[data-rail-progress]');
  const prog = () => {
    const max = rail.scrollWidth - rail.clientWidth;
    const vis = rail.clientWidth / rail.scrollWidth;
    const p = max > 0 ? rail.scrollLeft / max : 1;
    bar.style.setProperty('--p', (vis + (1 - vis) * p).toFixed(3));
  };
  rail.addEventListener('scroll', prog, {passive: true});
  addEventListener('resize', prog);
  prog();
  const step = () => (rail.querySelector('.chip')?.getBoundingClientRect().width || 260) + 22;
  document.querySelector('[data-rail-next]').addEventListener('click', () => rail.scrollBy({left: step() * 2, behavior: 'smooth'}));
  document.querySelector('[data-rail-prev]').addEventListener('click', () => rail.scrollBy({left: -step() * 2, behavior: 'smooth'}));
  rail.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { rail.scrollBy({left: step(), behavior: 'smooth'}); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { rail.scrollBy({left: -step(), behavior: 'smooth'}); e.preventDefault(); }
  });
  let down = false, sx = 0, sl = 0, moved = false;
  rail.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft;
  });
  addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 4) { moved = true; rail.classList.add('dragging'); }
    rail.scrollLeft = sl - dx;
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    if (moved) {
      const s = step();
      rail.classList.remove('dragging');
      rail.scrollTo({left: Math.round(rail.scrollLeft / s) * s, behavior: 'smooth'});
    }
  });
  rail.addEventListener('dragstart', e => e.preventDefault());

  /* ---------- "Cómo reservar": the stem grows through the 3 steps ---------- */
  const stepsEl = document.querySelector('[data-steps]');
  const stepEls = [...stepsEl.querySelectorAll('.step')];
  function updateSteps() {
    if (STATIC || reduce) { stepEls.forEach(s => s.classList.add('lit')); stepsEl.style.setProperty('--p', 1); return; }
    const r = stepsEl.getBoundingClientRect();
    const start = innerHeight * 0.85, end = innerHeight * 0.35;
    const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height * (mobile() ? .9 : .2))));
    stepsEl.style.setProperty('--p', p.toFixed(3));
    stepEls.forEach((s, i) => s.classList.toggle('lit', p >= (mobile() ? i / 2.4 : i / 2.2) + .02 || p === 1));
  }
  updateSteps();
  onScroll();

  /* ---------- live status in Puerto Rico time ---------- */
  // minutes since midnight, split shifts (Booksy)
  const H = {
    0: [],
    1: [[630, 900], [1050, 1275]],
    2: [[600, 900], [1050, 1275]],
    3: [[630, 900], [1050, 1275]],
    4: [[600, 900], [1050, 1275]],
    5: [[600, 900], [1050, 1275]],
    6: [[600, 1080]],
  };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = m => {
    const h = Math.floor(m / 60), mi = m % 60;
    const ap = h >= 12 ? 'pm' : 'am';
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(mi).padStart(2, '0')} ${ap}`;
  };
  const prNow = () => {
    const forced = new URLSearchParams(location.search).get('t'); // e.g. ?t=2-1000 (day-HHMM) for testing
    if (forced && /^\d-\d{3,4}$/.test(forced)) {
      const [d, hm] = forced.split('-');
      const n = +hm;
      return {day: +d, min: Math.floor(n / 100) * 60 + (n % 100)};
    }
    const parts = new Intl.DateTimeFormat('en-US', {timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'}).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t)?.value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return {day, min: (+get('hour') % 24) * 60 + +get('minute')};
  };
  const status = () => {
    const {day, min} = prNow();
    const today = H[day];
    const cur = today.find(([a, b]) => min >= a && min < b);
    if (cur) {
      const nextToday = today.find(([a]) => a > min);
      return {state: 'on', title: 'Atendiendo citas ahora', sub: nextToday ? `Hasta las ${fmt(cur[1])} · vuelve a las ${fmt(nextToday[0])}` : `Hasta las ${fmt(cur[1])}, solo con cita`, day};
    }
    const later = today.find(([a]) => a > min);
    if (later) {
      const between = today.some(([, b]) => b <= min);
      return {state: 'pause', title: `Vuelve ${between ? '' : 'hoy '}a las ${fmt(later[0])}`, sub: between ? 'En pausa entre turnos · solo con cita' : 'Solo con cita, reserva en Booksy', day};
    }
    for (let k = 1; k <= 7; k++) {
      const d = (day + k) % 7;
      if (H[d].length) {
        const when = k === 1 ? 'mañana' : `el ${DAYS[d]}`;
        return {state: 'off', title: `Vuelve ${when} a las ${fmt(H[d][0][0])}`, sub: 'Mientras, reserva en Booksy', day};
      }
    }
  };
  const paint = () => {
    const s = status();
    document.querySelectorAll('[data-status-dot]').forEach(d => { d.classList.toggle('is-on', s.state === 'on'); d.classList.toggle('is-pause', s.state === 'pause'); });
    const t = document.querySelector('[data-status-title]'); if (t) t.textContent = s.title;
    const sb = document.querySelector('[data-status-sub]'); if (sb) sb.textContent = s.sub;
    const line = document.querySelector('[data-status-line]'); if (line) line.textContent = `${s.title}. ${s.sub}.`.replace('..', '.');
    document.querySelectorAll('.horas__t tr').forEach(tr => tr.classList.toggle('today', +tr.dataset.day === s.day));
  };
  paint();
  setInterval(paint, 60000);
})();
