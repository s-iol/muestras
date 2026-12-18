(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- hero entrance ---------- */
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));

  /* ---------- live open / closed, Puerto Rico time ---------- */
  // IG bio: "Martes a Sábado 9am a 7pm"
  const OPEN = { 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [9, 19] };
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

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
    if (t && mins >= t[0] * 60 && mins < t[1] * 60) {
      const left = t[1] * 60 - mins;
      return { open: true, wd, title: 'Abierta ahora', sub: left <= 60 ? 'Cierra pronto, a las 7 de la noche' : 'Hasta las 7:00 PM' };
    }
    if (t && mins < t[0] * 60) return { open: false, wd, title: 'Cerrada ahora', sub: 'Abre hoy a las 9 de la mañana' };
    for (let i = 1; i <= 7; i++) {
      const d = (wd + i) % 7;
      if (OPEN[d]) {
        const when = i === 1 ? `mañana ${DAYS[d]}` : `el ${DAYS[d]}`;
        return { open: false, wd, title: 'Cerrada ahora', sub: `Abre ${when} a las 9` };
      }
    }
  }

  function paintStatus() {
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
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- pared de esmaltes ---------- */
  // fill = polish color, ink = a readable shade of it for text on cream
  const COLORS = [
    ['Rosa Paola', '#E2246F', '#E2246F'],
    ['Blush', '#F2B9C2', '#C25275'],
    ['Nude', '#E3BBA5', '#A0664E'],
    ['Coral', '#F07160', '#D2473A'],
    ['Cereza', '#A8122B', '#A8122B'],
    ['Salvia', '#9CAF86', '#5E7449'],
    ['Lila', '#5B3FB0', '#5B3FB0'],
    ['Cielo', '#A9C9E2', '#4B7598'],
    ['Blanco', '#FBF7F2', '#9A7A69'],
    ['Cocoa', '#4A2B22', '#4A2B22']
  ];
  const FINISH = {
    liso: 'Liso · incluido en tu manicura',
    french: 'French · desde $10',
    chrome: 'Chrome · $10',
    cateye: 'Cat eye · $5'
  };

  const shelf = document.querySelector('.shelf');
  const fan = document.querySelector('.fan');
  const fanWrap = document.querySelector('.fan-wrap');
  const nameEl = document.querySelector('[data-color-name]');
  const finishEl = document.querySelector('[data-finish-label]');

  function bottleSVG(fill) {
    return `<svg viewBox="0 0 46 74" aria-hidden="true">
      <rect x="15" y="0" width="16" height="24" rx="3" fill="#2E1C17"/>
      <rect x="17" y="2" width="3" height="20" rx="1.5" fill="#fff" opacity=".18"/>
      <rect x="13" y="22" width="20" height="6" rx="2" fill="#EADFD3"/>
      <path d="M8 30h30a6 6 0 0 1 6 6v30a8 8 0 0 1-8 8H10a8 8 0 0 1-8-8V36a6 6 0 0 1 6-6Z" fill="${fill}" stroke="rgba(58,36,29,.18)"/>
      <path d="M8 34h4v32H8a2 2 0 0 1-2-2V36a2 2 0 0 1 2-2Z" fill="#fff" opacity=".45"/>
      <rect x="13" y="46" width="20" height="12" rx="2" fill="#fff" opacity=".55"/>
    </svg>`;
  }

  if (shelf && fan) {
    // two shelves of five
    [COLORS.slice(0, 5), COLORS.slice(5)].forEach((row, r) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'shelf-row';
      row.forEach(([name, fill, ink], j) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bottle';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', r === 0 && j === 0 ? 'true' : 'false');
        b.dataset.fill = fill; b.dataset.ink = ink; b.dataset.name = name;
        b.style.setProperty('--d', `${(r * 5 + j) * 50}ms`);
        b.innerHTML = bottleSVG(fill) + `<span>${name}</span>`;
        rowEl.appendChild(b);
      });
      shelf.appendChild(rowEl);
    });

    // a stylized hand: four fingers fanned out, polish on the almond tips, a gold ring
    const g = fan.querySelector('.nails');
    const PY = 570;
    const F = [[-27, 330, 62], [-9, 392, 68], [9, 380, 67], [26, 310, 58]]; // angle, length, width
    F.forEach(([a, L, w], k) => {
      const n = document.createElementNS(NS, 'g');
      n.setAttribute('class', 'nail-g');
      n.style.transform = `rotate(${a}deg)`;
      n.style.transitionDelay = `${k * 70}ms`;
      const nw = w - 16, s = nw / 60, nh = 130 * s;
      const fx = 220 - w / 2, fy = PY - L;
      const ring = k === 2 ? `<rect x="${fx - 2}" y="${fy + L * .3}" width="${w + 4}" height="13" rx="6.5" fill="url(#g-gold)"/>` : '';
      n.innerHTML = `<rect class="finger" x="${fx}" y="${fy}" width="${w}" height="${L + 60}" rx="${w / 2}"/>
        <path class="knuckle" d="M${fx + 15} ${fy + L * .46}q${w / 2 - 15} 6 ${w - 30} 0"/>
        ${ring}
        <g transform="translate(${220 - nw / 2} ${fy - nh * .32}) scale(${s})">
          <use href="#nail-shape" class="base" fill="var(--pick)"/>
          <g clip-path="url(#nail-clip)">
            <path class="tip" d="M-6 -6H66V40Q30 62 -6 40Z" fill="var(--pick)"/>
            <rect class="chrome" x="-5" y="-5" width="70" height="140" fill="url(#g-chrome)"/>
            <rect class="cat" x="-30" y="48" width="120" height="16" fill="url(#g-cat)" transform="rotate(-28 30 60)"/>
            <ellipse class="shine" cx="18" cy="46" rx="5" ry="24" transform="rotate(-8 18 46)"/>
          </g>
          <use href="#nail-shape" fill="none" stroke="rgba(58,36,29,.18)" stroke-width="1.4"/>
        </g>`;
      g.appendChild(n);
    });
    fan.dataset.finish = 'liso';

    function pick(btn) {
      shelf.querySelectorAll('.bottle').forEach(x => x.setAttribute('aria-checked', x === btn));
      root.style.setProperty('--pick', btn.dataset.fill);
      root.style.setProperty('--ink', btn.dataset.ink);
      nameEl.textContent = btn.dataset.name;
      if (!reduce) {
        fan.querySelectorAll('.nail-g').forEach((n, k) => {
          n.classList.remove('bump'); void n.getBoundingClientRect();
          n.style.animationDelay = `${k * 45}ms`;
          n.classList.add('bump');
        });
      }
    }
    shelf.addEventListener('click', e => { const b = e.target.closest('.bottle'); if (b) pick(b); });

    const fin = document.querySelector('.finishes');
    fin.addEventListener('click', e => {
      const b = e.target.closest('button[data-finish]');
      if (!b) return;
      fin.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b));
      fan.dataset.finish = b.dataset.finish;
      finishEl.textContent = FINISH[b.dataset.finish];
    });
  }

  /* ---------- swipe gallery ---------- */
  const strip = document.querySelector('.strip');
  if (strip) {
    const step = () => (strip.querySelector('.card')?.getBoundingClientRect().width || 300) + 22;
    document.querySelector('.arrow.next')?.addEventListener('click', () => strip.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    document.querySelector('.arrow.prev')?.addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    // mouse drag (touch scrolls natively)
    let down = false, sx = 0, sl = 0, moved = false;
    strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft; });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 5) { moved = true; strip.classList.add('dragging'); }
      strip.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', () => { down = false; strip.classList.remove('dragging'); });
    strip.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  }

  /* ---------- price tabs ---------- */
  const tabs = document.querySelector('.tabs');
  if (tabs) {
    const ink = tabs.querySelector('.tab-ink');
    const btns = [...tabs.querySelectorAll('[role=tab]')];
    const place = b => { ink.style.width = (b.offsetWidth - (b === btns[0] ? 18 : 36)) + 'px'; ink.style.transform = `translateX(${b.offsetLeft + (b === btns[0] ? 0 : 18)}px)`; };
    const select = b => {
      btns.forEach(x => {
        const on = x === b;
        x.setAttribute('aria-selected', on);
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      place(b);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => select(b));
      b.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { const n = btns[(i + d + btns.length) % btns.length]; select(n); n.focus(); }
      });
    });
    const init = () => place(btns.find(b => b.getAttribute('aria-selected') === 'true'));
    init();
    window.addEventListener('resize', init);
    document.fonts?.ready.then(init);
  }

  /* ---------- reveals ---------- */
  const rv = document.querySelectorAll('.rv');
  const openFan = () => fanWrap && fanWrap.classList.add('on');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    rv.forEach(el => el.classList.add('seen'));
    document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager');
    openFan();
  } else {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('seen');
      if (en.target === fanWrap) setTimeout(openFan, 250);
      io.unobserve(en.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach(el => io.observe(el));
  }

  /* ---------- nav shadow ---------- */
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
