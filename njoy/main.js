(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Citas hoy: Booksy split hours, Puerto Rico time ---------- */
  // minutes from midnight; 0 = domingo
  const HOURS = {
    0: [],
    1: [[600, 1140]],
    2: [[600, 780], [900, 1170]],
    3: [],
    4: [[540, 780], [900, 1170]],
    5: [[420, 780], [840, 1050]],
    6: [[420, 720], [780, 1020]],
  };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = (m) => {
    const h = Math.floor(m / 60), min = m % 60;
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(min).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  };
  const prNow = () => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false,
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    const h = parseInt(get('hour'), 10) % 24;
    return { day: wd, mins: h * 60 + parseInt(get('minute'), 10) };
  };
  const todayText = (ranges) => ranges.map(([a, b]) => `${fmt(a)} a ${fmt(b)}`).join(' y ');
  const nextOpening = (day) => {
    for (let i = 1; i <= 7; i++) {
      const d = (day + i) % 7;
      if (HOURS[d].length) return { when: i === 1 ? 'mañana' : `el ${DAYS[d]}`, short: i === 1 ? 'mañana' : DAYS[d].slice(0, 3), at: fmt(HOURS[d][0][0]) };
    }
    return null;
  };

  function status() {
    const { day, mins } = prNow();
    const r = HOURS[day];
    let state = 'closed', title, sub, pill;
    const cur = r.find(([a, b]) => mins >= a && mins < b);
    if (cur) {
      state = 'open';
      title = `Citas hoy · hasta ${fmt(cur[1])}`;
      const later = r.find(([a]) => a > cur[1]);
      sub = later ? `Luego, pausa y de nuevo de ${fmt(later[0])} a ${fmt(later[1])}.` : 'Último bloque de citas de hoy.';
      pill = `Citas hoy · hasta ${fmt(cur[1])}`;
    } else if (r.length && mins < r[0][0]) {
      state = 'soon';
      title = `Citas hoy desde ${fmt(r[0][0])}`;
      sub = 'Hoy: ' + todayText(r) + '.';
      pill = `Citas hoy · ${fmt(r[0][0])}`;
    } else if (r.length && mins < r[r.length - 1][1]) {
      const next = r.find(([a]) => a > mins);
      state = 'soon';
      title = `En pausa · vuelve a las ${fmt(next[0])}`;
      sub = `Hoy sigue de ${fmt(next[0])} a ${fmt(next[1])}.`;
      pill = `En pausa · ${fmt(next[0])}`;
    } else {
      const n = nextOpening(day);
      title = r.length ? 'Por hoy no hay más citas' : 'Hoy no hay citas';
      sub = n ? `Vuelve ${n.when} desde las ${n.at}.` : '';
      pill = n ? `Cerrado · ${n.short} ${n.at}` : 'Cerrado';
    }
    document.querySelectorAll('[data-status-card]').forEach((el) => {
      el.classList.remove('is-open', 'is-soon', 'is-closed');
      el.classList.add('is-' + state);
      el.querySelector('[data-status-title]').textContent = title;
      el.querySelector('[data-status-sub]').textContent = sub;
    });
    const p = document.querySelector('[data-status-short]');
    if (p) {
      p.classList.remove('is-open', 'is-soon', 'is-closed');
      p.classList.add('is-' + state);
      p.querySelector('span').textContent = pill;
    }
    document.querySelectorAll('#week li').forEach((li) => li.classList.toggle('is-today', +li.dataset.d === day));
  }
  status();
  setInterval(status, 60000);

  /* ---------- reveal on scroll ---------- */
  const reveals = document.querySelectorAll('.reveal');
  document.querySelectorAll('.notes .note').forEach((n, i) => n.style.setProperty('--d', i));
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  }
  if (isStatic) document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager'));

  /* ---------- hero deck: drag / flick / tap ---------- */
  const deck = document.getElementById('deck');
  const cap = document.getElementById('deckCap');
  const cards = [...deck.querySelectorAll('.card')];
  let order = cards.map((_, i) => i);
  const SPOT = [
    { x: 0, y: 0, r: -3, s: 1 },
    { x: 26, y: -14, r: 6, s: .96 },
    { x: -30, y: -8, r: -10, s: .93 },
    { x: 14, y: -26, r: 12, s: .9 },
    { x: -8, y: -30, r: -15, s: .87 },
  ];
  const place = (instant) => {
    order.forEach((ci, p) => {
      const c = cards[ci], s = SPOT[p];
      if (instant) c.style.transition = 'none';
      c.style.zIndex = 10 - p;
      c.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg) scale(${s.s})`;
      c.setAttribute('aria-hidden', p === 0 ? 'false' : 'true');
    });
    cap.textContent = cards[order[0]].dataset.cap;
  };
  if (!isStatic && !reduce) {
    // fan in from a tidy stack
    cards.forEach((c, i) => { c.style.transition = 'none'; c.style.transform = 'translate(0, 90px) rotate(0deg) scale(.7)'; c.style.opacity = '0'; });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      order.slice().reverse().forEach((ci, k) => {
        const c = cards[ci];
        setTimeout(() => { c.style.transition = ''; c.style.opacity = ''; place(); }, 250 + k * 110);
      });
    }));
  } else {
    place(true);
  }

  let busy = false;
  const fling = (dir = 1) => {
    if (busy) return;
    busy = true;
    const top = cards[order[0]];
    top.style.transition = 'transform .38s cubic-bezier(.3,.7,.4,1)';
    top.style.transform = `translate(${dir * 120}%, -6%) rotate(${dir * 24}deg)`;
    setTimeout(() => {
      order.push(order.shift());
      top.style.transition = 'none';
      top.style.zIndex = 0;
      requestAnimationFrame(() => {
        top.style.transition = '';
        place();
        busy = false;
      });
    }, reduce ? 0 : 340);
  };
  document.getElementById('deckNext').addEventListener('click', () => fling(1));

  let startX = 0, startY = 0, dx = 0, dragging = false, moved = false;
  deck.addEventListener('pointerdown', (e) => {
    const top = cards[order[0]];
    if (!top.contains(e.target) || busy) return;
    dragging = true; moved = false; startX = e.clientX; startY = e.clientY; dx = 0;
    top.classList.add('dragging');
    top.setPointerCapture(e.pointerId);
  });
  deck.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 6) moved = true;
    const top = cards[order[0]];
    top.style.transform = `translate(${dx}px, ${dy * 0.25}px) rotate(${-3 + dx / 14}deg)`;
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    const top = cards[order[0]];
    top.classList.remove('dragging');
    if (!moved) { fling(1); return; }
    if (Math.abs(dx) > 80) fling(Math.sign(dx));
    else place();
  };
  deck.addEventListener('pointerup', end);
  deck.addEventListener('pointercancel', end);
  deck.tabIndex = 0;
  deck.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fling(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); fling(-1); }
  });

  /* ---------- nailfie wall: color filter with FLIP bounce ---------- */
  const wall = document.getElementById('wall');
  const tiles = [...wall.querySelectorAll('.tile')];
  const photos = tiles.filter((t) => t.dataset.c !== 'keep');
  photos.forEach((t, i) => { if (i >= 9) t.classList.add('extra'); });
  const more = document.getElementById('wallMore');
  const expand = () => { wall.classList.remove('is-collapsed'); more.hidden = true; };
  more.addEventListener('click', expand);
  const chips = document.querySelectorAll('.chip');
  const spring = 'cubic-bezier(.34,1.56,.64,1)';
  chips.forEach((chip) => chip.addEventListener('click', () => {
    if (chip.classList.contains('is-on')) return;
    chips.forEach((c) => c.classList.toggle('is-on', c === chip));
    const f = chip.dataset.f;
    expand();
    const first = new Map(tiles.filter((t) => !t.classList.contains('is-hidden')).map((t) => [t, t.getBoundingClientRect()]));
    tiles.forEach((t) => t.classList.toggle('is-hidden', f !== 'all' && t.dataset.c !== 'keep' && t.dataset.c !== f));
    if (reduce) return;
    tiles.forEach((t, i) => {
      if (t.classList.contains('is-hidden')) return;
      const last = t.getBoundingClientRect();
      const was = first.get(t);
      if (was) {
        const x = was.left - last.left, y = was.top - last.top;
        const sx = was.width / last.width, sy = was.height / last.height;
        t.animate([
          { transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})` },
          { transform: `rotate(var(--tilt, 0deg))` },
        ], { duration: 620, easing: spring, delay: i * 12 });
      } else {
        t.animate([
          { opacity: 0, transform: 'scale(.55) rotate(-8deg)' },
          { opacity: 1, transform: 'rotate(var(--tilt, 0deg))' },
        ], { duration: 650, easing: spring, delay: 60 + i * 25, fill: 'backwards' });
      }
    });
  }));

  /* ---------- price tabs ---------- */
  const board = document.getElementById('board');
  const tabs = document.querySelectorAll('.tab');
  document.querySelectorAll('.menu').forEach((m) => [...m.children].forEach((li, i) => li.style.setProperty('--i', i)));
  const setTab = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    board.className = board.className.replace(/tone-\w+/, 'tone-' + tab.dataset.tone);
    board.querySelectorAll('.panel').forEach((p) => {
      const on = p.dataset.panel === tab.dataset.tab;
      p.hidden = !on;
      p.classList.toggle('is-on', on);
    });
    if (!reduce) { board.classList.remove('squish'); void board.offsetWidth; board.classList.add('squish'); }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setTab(t));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); setTab(n);
    });
  });
})();
