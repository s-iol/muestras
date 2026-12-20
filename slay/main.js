(() => {
  const root = document.documentElement;
  const isStatic = /[?&]static=1/.test(location.search);
  root.classList.add('js');
  if (isStatic) root.classList.add('static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero entrance ---------- */
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
  setTimeout(() => root.classList.add('loaded'), 1500); // never leave the hero hidden

  /* ---------- scroll reveals ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  }

  /* ---------- hours + open now (Puerto Rico time) ---------- */
  // minutes from midnight, from Booksy
  const H = {
    0: [], // dom
    1: [], // lun
    2: [[540, 720]],
    3: [[540, 750], [810, 1080]],
    4: [[540, 810]],
    5: [[570, 750], [810, 1110]],
    6: [[540, 720], [780, 960]]
  };
  const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const fmt = m => {
    let h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return h + (mm ? ':' + String(mm).padStart(2, '0') : '') + ' ' + ap;
  };
  const span = r => r.map(([a, b]) => fmt(a) + ' – ' + fmt(b)).join(' · ');

  const now = (() => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const g = t => p.find(x => x.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
    return { day, min: (+g('hour') % 24) * 60 + +g('minute') };
  })();

  let open = false, short, long;
  const today = H[now.day];
  const cur = today.find(([a, b]) => now.min >= a && now.min < b);
  if (cur) {
    open = true;
    short = 'Abierto ahora';
    long = 'Abierto ahora · hasta las ' + fmt(cur[1]);
  } else {
    const later = today.find(([a]) => a > now.min);
    if (later) {
      short = 'Abre a las ' + fmt(later[0]);
      long = 'Cerrado ahora · abre a las ' + fmt(later[0]);
    } else {
      for (let i = 1; i <= 7; i++) {
        const d = (now.day + i) % 7;
        if (H[d].length) {
          const when = i === 1 ? 'mañana' : 'el ' + DAYS[d].toLowerCase();
          short = 'Cerrado · abre ' + when;
          long = 'Cerrado · abre ' + when + ' a las ' + fmt(H[d][0][0]);
          break;
        }
      }
    }
  }
  document.querySelectorAll('[data-status]').forEach(el => el.classList.add(open ? 'open' : 'closed'));
  document.querySelectorAll('[data-status-short]').forEach(el => el.textContent = short);
  document.querySelectorAll('[data-status-long]').forEach(el => el.textContent = long);
  document.querySelectorAll('[data-today-hours]').forEach(el => {
    el.textContent = today.length ? 'Hoy ' + DAYS[now.day].toLowerCase() + ': ' + span(today) : 'Hoy ' + DAYS[now.day].toLowerCase() + ': cerrado. Booksy sigue abierto.';
  });
  const tb = document.getElementById('hours-body');
  if (tb) {
    [2, 3, 4, 5, 6, 0, 1].forEach(d => {
      const tr = document.createElement('tr');
      if (d === now.day) tr.className = 'today';
      tr.innerHTML = '<td>' + DAYS[d] + '</td><td' + (H[d].length ? '' : ' class="off"') + '>' + (H[d].length ? span(H[d]).replace(' · ', '<br>') : 'Cerrado') + '</td>';
      tb.appendChild(tr);
    });
  }

  /* ---------- lash look switcher ---------- */
  const LOOKS = [
    { name: 'Glam Look', short: 'Glam', price: 130, desc: 'Con presencia. Para cuando quieres que la mirada se note desde lejos.',
      len: t => 0.82 + 0.3 * t, ang: 0 },
    { name: 'Fairy Lashes', short: 'Fairy', price: 130, desc: 'Ligero y delicado, como dice el nombre: pestañas de hada.',
      len: (t, i) => (i % 4 === 1 ? 1.0 + 0.15 * t : 0.5 + 0.12 * Math.sin(Math.PI * t)), ang: 0 },
    { name: 'Foxy Effect Look', short: 'Foxy', price: 130, desc: 'Efecto foxy: la mirada se estira hacia la esquina de afuera.',
      len: t => 0.32 + 0.95 * t * t, ang: 14 },
    { name: 'Rímel Tech', short: 'Rímel Tech', price: 130, desc: 'El efecto de acabarte de poner rímel, sin el rímel.',
      len: t => 0.6 + 0.22 * Math.sin(Math.PI * t), ang: 0 },
    { name: 'Brown Lashes', short: 'Brown', price: 130, desc: 'Pestañas en tono marrón, para un acabado más suave que el negro.',
      len: t => 0.62 + 0.28 * Math.sin(Math.PI * t), ang: 0, brown: true },
    { name: 'Anime Look', short: 'Anime', price: 145, desc: 'Picos marcados, estilo anime. Para una mirada de personaje.',
      len: (t, i) => (i % 3 === 0 ? 1.05 + 0.2 * t : 0.38), ang: 4 }
  ];

  const svg = document.querySelector('.eye');
  const g = document.getElementById('lashes');
  const N = 30, BASE = 62;
  const lashes = [];
  if (g) {
    // lid curve: quadratic M30 150 Q210 40 390 150
    const P0 = [30, 150], P1 = [210, 40], P2 = [390, 150];
    const pt = t => [
      (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0],
      (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]
    ];
    const der = t => [2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]), 2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1])];
    for (let i = 0; i < N; i++) {
      const t = 0.06 + (i / (N - 1)) * 0.9;
      const [x, y] = pt(t), [dx, dy] = der(t);
      const deg = Math.atan2(dy, dx) * 180 / Math.PI;
      const gg = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      gg.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`);
      const inner = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const lean = (t - 0.5) * 30; // fan outward
      inner.setAttribute('transform', `rotate(${lean.toFixed(1)})`);
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('class', 'lash');
      p.setAttribute('d', `M0 0 C 2 -${BASE * 0.45} ${8 + t * 8} -${BASE * 0.8} ${16 + t * 10} -${BASE}`);
      p.style.setProperty('--ld', (i * 14) + 'ms');
      inner.appendChild(p); gg.appendChild(inner); g.appendChild(gg);
      lashes.push({ p, t, i, inner, lean });
    }
  }
  const drawLook = k => {
    const L = LOOKS[k];
    lashes.forEach(({ p, t, i, inner, lean }) => {
      const s = Math.max(0.2, L.len(t, i));
      p.style.transform = `scale(${(0.9 + 0.1 * s).toFixed(3)}, ${s.toFixed(3)})`;
      inner.setAttribute('transform', `rotate(${(lean + L.ang * t).toFixed(1)})`);
    });
    if (svg) svg.classList.toggle('brown', !!L.brown);
  };

  const tabs = [...document.querySelectorAll('.looks [data-look]')];
  const pill = document.querySelector('.look-pill');
  const info = document.querySelector('.look-info');
  const sw = k => info && info.querySelector(`[data-swap="${k}"]`);
  const movePill = btn => {
    if (!pill || !btn) return;
    pill.style.width = btn.offsetWidth + 'px';
    pill.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`;
  };
  let current = 0, timer;
  const setLook = (k, instant) => {
    current = k;
    tabs.forEach((b, j) => b.setAttribute('aria-selected', j === k ? 'true' : 'false'));
    movePill(tabs[k]);
    drawLook(k);
    const L = LOOKS[k];
    const apply = () => {
      sw('name').textContent = L.name;
      sw('desc').textContent = L.desc;
      sw('price').textContent = L.price;
      sw('short').textContent = L.short;
    };
    if (instant || reduce) { apply(); return; }
    clearTimeout(timer);
    info.classList.add('swapping');
    timer = setTimeout(() => { apply(); info.classList.remove('swapping'); }, 280);
  };
  tabs.forEach((b, j) => b.addEventListener('click', () => setLook(j)));
  tabs.forEach((b, j) => b.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const n = (j + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[n].focus(); setLook(n);
    }
  }));
  if (tabs.length) {
    setLook(0, true);
    addEventListener('resize', () => movePill(tabs[current]));
    document.fonts && document.fonts.ready.then(() => movePill(tabs[current]));
  }

  /* ---------- mirror glint on studio ---------- */
  const mirror = document.querySelector('.studio-mirror');
  if (mirror && !isStatic && 'IntersectionObserver' in window) {
    const mo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { mirror.classList.add('in'); mo.disconnect(); } }), { threshold: 0.4 });
    mo.observe(mirror);
  }

  /* ---------- dock: hide near the visit section (it has the same buttons) ---------- */
  const dock = document.querySelector('.dock');
  const visit = document.getElementById('visitanos');
  if (dock && visit && !isStatic && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => dock.classList.toggle('hide', e.isIntersecting)), { threshold: 0.35 }).observe(visit);
  }
})();
