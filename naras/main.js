(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- live open / closed, Puerto Rico time (Booksy hours, odd minutes are real) ---------- */
  const H = (h, m) => h * 60 + m;
  const OPEN = {
    1: [H(11, 0), H(17, 0)],
    2: [H(11, 15), H(17, 30)],
    3: [H(10, 35), H(18, 0)],
    4: [H(10, 0), H(18, 0)],
    5: [H(10, 30), H(18, 0)],
    6: [H(8, 30), H(16, 30)]
  };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = mins => {
    const h = Math.floor(mins / 60), m = mins % 60;
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  };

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
    const t = OPEN[wd];
    if (t && mins >= t[0] && mins < t[1]) {
      const left = t[1] - mins;
      return { open: true, wd, title: 'Abierto ahora', sub: left <= 45 ? `cierra pronto, a las ${fmt(t[1])}` : `hasta las ${fmt(t[1])}, con cita previa` };
    }
    if (t && mins < t[0]) return { open: false, wd, title: 'Cerrado', sub: `abre hoy a las ${fmt(t[0])}` };
    for (let i = 1; i <= 7; i++) {
      const d = (wd + i) % 7;
      if (OPEN[d]) {
        const when = i === 1 ? 'mañana' : `el ${DAYS[d]}`;
        return { open: false, wd, title: 'Cerrado', sub: `abre ${when} a las ${fmt(OPEN[d][0])}` };
      }
    }
  }

  function paintStatus() {
    const s = status();
    document.querySelectorAll('[data-status]').forEach(el => el.textContent = s.title);
    document.querySelectorAll('[data-status-nav]').forEach(el => el.textContent = s.open ? '' : ' · ' + s.sub);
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

  /* ---------- Uñas | Cejas switch ---------- */
  const menu = document.querySelector('.menu');
  const sw = menu.querySelector('.switch');
  const pill = sw.querySelector('.switch-pill');
  const tabs = [...sw.querySelectorAll('button')];

  function placePill() {
    const on = tabs.find(b => b.getAttribute('aria-selected') === 'true');
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = `translateX(${on.offsetLeft - 6}px)`;
  }
  function setView(v) {
    menu.dataset.view = v;
    tabs.forEach(b => b.setAttribute('aria-selected', b.dataset.view === v ? 'true' : 'false'));
    menu.querySelectorAll('[data-set]').forEach(el => el.setAttribute('aria-hidden', el.dataset.set === v ? 'false' : 'true'));
    placePill();
  }
  tabs.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => setView(a.dataset.go)));
  placePill();
  window.addEventListener('resize', placePill);
  document.fonts && document.fonts.ready.then(placePill);

  /* ---------- scroll reveals ---------- */
  const rvs = document.querySelectorAll('.rv');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    rvs.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    rvs.forEach(el => io.observe(el));
    // never leave anything hidden if the observer is late (headless, fast jumps)
    setTimeout(() => rvs.forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in');
    }), 1600);
  }

  /* ---------- sticky bar ---------- */
  const bar = document.querySelector('.bar');
  const showBar = () => bar.classList.toggle('show', isStatic || scrollY > 40 || innerWidth < 760);
  showBar();
  setTimeout(() => bar.classList.add('show'), 1400);
  addEventListener('scroll', showBar, { passive: true });

  /* ---------- the thread: a fine white line drawn down the page as you scroll ---------- */
  const svg = document.getElementById('thread');
  const line = svg.querySelector('.thread-line');
  const shadow = svg.querySelector('.thread-shadow');
  const NS = 'http://www.w3.org/2000/svg';
  const bead = document.createElementNS(NS, 'circle');
  bead.setAttribute('r', '3.2');
  bead.setAttribute('fill', '#ef2350');
  svg.appendChild(bead);

  let total = 0, table = [], cur = 0, target = 0;

  function build() {
    const W = document.documentElement.clientWidth;
    const foot = document.querySelector('.foot');
    const docH = foot.offsetTop + 10;
    svg.setAttribute('width', W);
    svg.setAttribute('height', docH);
    svg.style.height = docH + 'px';
    svg.setAttribute('viewBox', `0 0 ${W} ${docH}`);

    const mob = W < 760;
    // anchors: enter from the left edge in the hero, cross the hero photo, then swing side to side
    const xs = mob ? [.0, .94, .06, .9, .1, .92, .04, .88, .12, .95, .05, .9]
                   : [.0, .82, .1, .94, .05, .7, .96, .08, .9, .15, .94, .04, .86];
    const step = mob ? 560 : 760;
    const pts = [[-10, mob ? 420 : innerHeight * .5]];
    let y = pts[0][1], i = 1;
    while (y < docH - 40) {
      y = Math.min(docH, y + step * (i === 1 ? .55 : 1));
      pts.push([W * xs[i % xs.length], y]);
      i++;
    }
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      const dy = y1 - y0;
      d += ` C${x0 + (x1 - x0) * .15},${y0 + dy * .55} ${x1 - (x1 - x0) * .15},${y1 - dy * .55} ${x1},${y1}`;
    }
    line.setAttribute('d', d);
    shadow.setAttribute('d', d);
    total = line.getTotalLength();
    [line, shadow].forEach(p => { p.style.strokeDasharray = total; });

    table = [];
    const N = 500;
    for (let k = 0; k <= N; k++) {
      const L = total * k / N;
      table.push([L, line.getPointAtLength(L).y]);
    }
    if (isStatic || reduce) { draw(total); bead.style.display = 'none'; }
    else update();
  }

  function lenAtY(yy) {
    // path y grows with length, so walk the table
    let lo = 0, hi = table.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (table[mid][1] < yy) lo = mid + 1; else hi = mid; }
    return table[lo][0];
  }

  function draw(L) {
    line.style.strokeDashoffset = total - L;
    shadow.style.strokeDashoffset = total - L;
    const p = line.getPointAtLength(Math.max(.1, L));
    bead.setAttribute('cx', p.x);
    bead.setAttribute('cy', p.y);
    bead.style.opacity = L > 4 && L < total - 4 ? 1 : 0;
  }

  function update() { target = lenAtY(scrollY + innerHeight * .72); }

  let raf;
  function loop() {
    cur += (target - cur) * .09;
    if (Math.abs(target - cur) < .5) cur = target;
    draw(cur);
    raf = requestAnimationFrame(loop);
  }

  build();
  if (!isStatic && !reduce) {
    addEventListener('scroll', update, { passive: true });
    raf = requestAnimationFrame(loop);
  }
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 150); });
  addEventListener('load', build);
  document.fonts && document.fonts.ready.then(build);
})();
