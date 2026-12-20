/* Arys Braids: braids that weave themselves, the style menu, before/after. */
(() => {
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STATIC = params.has('static') || reduce;
  if (STATIC) root.classList.add('static');

  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = {
    ink:    { fill: '#2A1048', hi: 'rgba(220,203,250,.55)', edge: '#EFE7FD' },
    honey:  { fill: '#F4B43C', hi: '#FFF1C9', edge: '#22103B' },
    purple: { fill: '#6B2BC4', hi: 'rgba(233,222,255,.7)', edge: '#EFE7FD' },
    lav:    { fill: '#C9B2F7', hi: '#FFFFFF', edge: '#22103B' },
    honeyD: { fill: '#F4B43C', hi: '#FFF1C9', edge: '#22103B' },
    purpleD:{ fill: '#8A4BE0', hi: 'rgba(240,230,255,.7)', edge: '#22103B' },
  };

  // One cornrow: small almond "stitches" tilted left/right along a path, like a 3-strand plait.
  function braid(svg, d, o) {
    const c = COLORS[o.color] || COLORS.ink;
    const L = o.L || 24, W = o.W || 13, gap = o.gap || .36, tilt = o.tilt ?? 46, sp = o.sp ?? .16;
    const guide = document.createElementNS(NS, 'path');
    guide.setAttribute('d', d);
    guide.setAttribute('fill', 'none');
    guide.setAttribute('stroke', o.part || 'none');
    guide.setAttribute('stroke-width', '1.4');
    guide.setAttribute('stroke-dasharray', '2 7');
    guide.setAttribute('stroke-linecap', 'round');
    svg.appendChild(guide);
    const len = guide.getTotalLength();
    const step = L * gap;
    const n = Math.floor(len / step);
    const g = document.createElementNS(NS, 'g');
    svg.appendChild(g);
    const almond = `M${-L/2},0 C${-L/2},${-W/1.3} ${L/2},${-W/1.3} ${L/2},0 C${L/2},${W/1.3} ${-L/2},${W/1.3} ${-L/2},0Z`;
    const shine = `M${-L*.3},${-W*.1} C${-L*.1},${-W*.32} ${L*.12},${-W*.32} ${L*.3},${-W*.12}`;
    const items = [];
    for (let i = 0; i < n; i++) {
      const s = i * step + step / 2;
      const p = guide.getPointAtLength(s);
      const q = guide.getPointAtLength(Math.min(len, s + 1));
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      const side = i % 2 ? 1 : -1;
      // stitches get a little smaller at the tail, like a real cornrow
      const taper = o.taper ? 1 - Math.max(0, (i - n * .7) / (n * .3)) * .45 : 1;
      const x = p.x - Math.sin(a) * side * L * sp * taper;
      const y = p.y + Math.cos(a) * side * L * sp * taper;
      const outer = document.createElementNS(NS, 'g');
      outer.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 180 / Math.PI - (o.twist ? -1 : side) * tilt).toFixed(1)}) scale(${taper.toFixed(3)})`);
      const st = document.createElementNS(NS, 'g');
      st.setAttribute('class', 'st');
      const body = document.createElementNS(NS, 'path');
      body.setAttribute('d', almond);
      body.setAttribute('fill', c.fill);
      body.setAttribute('stroke', c.edge);
      body.setAttribute('stroke-width', (o.edgeW || 1.3).toString());
      const hi = document.createElementNS(NS, 'path');
      hi.setAttribute('d', shine);
      hi.setAttribute('fill', 'none');
      hi.setAttribute('stroke', c.hi);
      hi.setAttribute('stroke-width', (L * .08).toFixed(2));
      hi.setAttribute('stroke-linecap', 'round');
      st.append(body, hi);
      outer.appendChild(st);
      g.appendChild(outer);
      items.push(outer);
    }
    return items;
  }

  // reveal n stitches of a braid (scrubbed)
  function setCount(items, k) {
    if (items._k === k) return;
    const prev = items._k || 0;
    if (k > prev) for (let i = prev; i < k; i++) items[i].classList.add('on');
    else for (let i = k; i < prev; i++) items[i].classList.remove('on');
    items._k = k;
  }
  function weaveIn(items, delay = 0, every = 14) {
    if (STATIC) { items.forEach(el => el.classList.add('on')); items._k = items.length; return; }
    items.forEach((el, i) => setTimeout(() => el.classList.add('on'), delay + i * every));
    items._k = items.length;
  }

  const scrubbed = []; // {el, braids:[items], lag}

  function buildAll() {
    // hero: braids that wrap the arched mirror
    const hero = document.querySelector('[data-weave="hero"]');
    if (hero) {
      const mob = innerWidth < 860;
      const b1 = braid(hero, 'M96,900 C46,640 40,380 120,220 C200,60 420,10 528,110 C610,190 640,350 612,560', { color: 'ink', L: mob ? 32 : 36, W: mob ? 16 : 18, taper: true });
      const b2 = braid(hero, 'M40,760 C10,520 20,300 96,170 C190,10 470,-40 584,90 C664,180 680,330 664,470', { color: 'honey', L: mob ? 27 : 30, W: mob ? 13.5 : 15, taper: true });
      const b3 = braid(hero, 'M660,610 C600,690 600,800 520,900', { color: 'purple', L: 28, W: 14, taper: true });
      hero._braids = [b1, b2, b3];
    }

    // rows between sections: a single cornrow across the page
    document.querySelectorAll('[data-weave="row"]').forEach(svg => {
      const w = svg.clientWidth || innerWidth, h = svg.clientHeight || 70;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      const m = h / 2, a = h * .32;
      const d = `M-20,${m} C${w*.17},${m-a} ${w*.33},${m+a} ${w*.5},${m} S${w*.83},${m-a} ${w+20},${m}`;
      const sz = h < 60 ? 26 : 32;
      const items = braid(svg, d, { color: svg.dataset.color || 'ink', L: sz, W: sz * .5, part: 'rgba(34,16,59,.25)' });
      scrubbed.push({ el: svg, braids: [items], start: .98, span: .7 });
    });

    // pa' ellos: parallel cornrows, like the top view of her men's braids
    const el = document.querySelector('[data-weave="ellos"]');
    if (el) {
      const w = el.clientWidth || innerWidth;
      const mob = innerWidth < 860;
      const h = mob ? 150 : 230;
      el.setAttribute('viewBox', `0 0 ${w} ${h}`);
      el.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      el.style.height = h + 'px';
      const rows = mob ? 3 : 4;
      const gapY = mob ? 40 : 52;
      const cols = ['honeyD', 'lav', 'honeyD', 'lav'];
      const braids = [];
      for (let j = 0; j < rows; j++) {
        // parallel cornrows that sweep like a design seen from above
        const y = (mob ? 18 : 28) + j * gapY;
        const a = mob ? 26 : 46;
        const d = `M-40,${y + a} C${w*.18},${y + a} ${w*.26},${y - a*.2} ${w*.42},${y - a*.2} S${w*.62},${y + a*1.1} ${w*.78},${y + a*.9} S${w*.95},${y - a*.1} ${w+40},${y - a*.1}`;
        braids.push(braid(el, d, { color: cols[j], L: mob ? 26 : 40, W: mob ? 13 : 20, part: 'rgba(201,178,247,.35)' }));
      }      scrubbed.push({ el: el.parentElement, braids, start: 1.05, span: .75, stagger: .06 });
    }

    // twists panel
    const tw = document.querySelector('[data-weave="twists"]');
    if (tw) {
      const cols = ['honey', 'ink', 'purple', 'honey', 'ink'];
      tw._braids = cols.map((c, j) => {
        const x = 90 + j * 55;
        return braid(tw, `M${x},40 C${x + 26},120 ${x - 26},220 ${x},310 S${x + 10},380 ${x - 6},400`, { color: c, L: 26, W: 13, tilt: 40, gap: .42, sp: .1, twist: true, taper: true });
      });
    }
  }

  function scrub() {
    const vh = innerHeight;
    for (const s of scrubbed) {
      const r = s.el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * s.start - r.top) / (vh * s.span)));
      s.braids.forEach((items, j) => {
        const pj = Math.min(1, Math.max(0, p * (1 + (s.stagger || 0) * s.braids.length) - j * (s.stagger || 0)));
        setCount(items, Math.round(pj * items.length));
      });
    }
  }

  // ---------- init ----------
  function start() {
    buildAll();
    if (STATIC) {
      document.querySelectorAll('.braids g > g').forEach(() => {});
      document.querySelectorAll('svg.braids').forEach(svg => svg.querySelectorAll(':scope > g > g').forEach(g => g.classList.add('on')));
      root.classList.add('ready');
      document.querySelectorAll('[data-reveal]').forEach(e => e.classList.add('in'));
      return;
    }
    requestAnimationFrame(() => {
      root.classList.add('ready');
      const hero = document.querySelector('[data-weave="hero"]');
      if (hero) hero._braids.forEach((b, j) => weaveIn(b, 350 + j * 260, 16));
    });
    let ticking = false;
    const onScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { scrub(); nav.classList.toggle('scrolled', scrollY > 30); ticking = false; });
    };
    addEventListener('scroll', onScroll, { passive: true });
    scrub();

    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); if (e.target.classList.contains('ba')) hintBA(); } });
    }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('[data-reveal]').forEach(e => io.observe(e));
  }

  const nav = document.getElementById('nav');

  // ---------- carta de estilos ----------
  const tabs = [...document.querySelectorAll('.estilo')];
  const shots = [...document.querySelectorAll('.mirror-carta .shot')];
  const stageName = document.querySelector('.stage-name');
  let twistsWoven = false;
  function pick(i) {
    tabs.forEach(t => { const on = +t.dataset.i === i; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); });
    shots.forEach(s => s.classList.toggle('is-on', +s.dataset.i === i));
    stageName.textContent = tabs[i].querySelector('.nm').textContent;
    if (i === 2 && !twistsWoven) {
      const tw = document.querySelector('[data-weave="twists"]');
      if (tw && tw._braids) { tw._braids.forEach((b, j) => weaveIn(b, 150 + j * 120, 22)); twistsWoven = true; }
    }
  }
  tabs.forEach(t => {
    t.addEventListener('click', () => pick(+t.dataset.i));
    t.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) pick(+t.dataset.i); });
    t.addEventListener('keydown', e => {
      const i = +t.dataset.i;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (i + 1) % tabs.length; tabs[n].focus(); pick(n); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (i - 1 + tabs.length) % tabs.length; tabs[n].focus(); pick(n); }
    });
  });

  // ---------- antes / después ----------
  const ba = document.querySelector('.ba');
  const range = ba && ba.querySelector('.ba-range');
  const setPos = v => ba.style.setProperty('--pos', v + '%');
  if (range) range.addEventListener('input', () => setPos(range.value));
  let hinted = false;
  function hintBA() {
    if (hinted || STATIC || !ba) return; hinted = true;
    const keys = [[0, 50], [600, 28], [1300, 70], [1900, 50]];
    const t0 = performance.now() + 300;
    const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    (function step(now) {
      const t = now - t0;
      if (t < 0) return requestAnimationFrame(step);
      let k = 0; while (k < keys.length - 2 && t > keys[k + 1][0]) k++;
      const [ta, va] = keys[k], [tb, vb] = keys[k + 1];
      const u = Math.min(1, Math.max(0, (t - ta) / (tb - ta)));
      const v = va + (vb - va) * ease(u);
      setPos(v.toFixed(2)); range.value = v;
      if (t < keys[keys.length - 1][0]) requestAnimationFrame(step);
    })(performance.now());
  }

  const go = () => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
