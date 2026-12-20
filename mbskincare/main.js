/* MB Skincare Spa — interactions */
(() => {
  const root = document.documentElement;
  const STATIC = root.classList.contains('static');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CALM = STATIC || REDUCED;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const WA = 'https://wa.me/17875327602?text=';

  if (STATIC) $$('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });

  /* ---------- hero entrance (after fonts, so lines don't jump) ---------- */
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));
  if (CALM) root.classList.add('loaded');
  else if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(go);
  else go();

  /* ---------- scroll reveals ---------- */
  const reveals = $$('[data-reveal]');
  if (CALM || !('IntersectionObserver' in window)) reveals.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(el => io.observe(el));
  }

  /* ---------- manifesto: words light up as it scrolls through ---------- */
  const mf = $('[data-words]');
  if (mf) {
    const wrap = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      });
    };
    wrap(mf);
    const words = $$('.w', mf);
    if (CALM) words.forEach(w => w.classList.add('lit'));
    else {
      let ticking = false;
      const paint = () => {
        ticking = false;
        const r = mf.getBoundingClientRect();
        const vh = innerHeight;
        // 0 when the block's top hits 85% of the viewport, 1 when its bottom reaches 45%
        const start = vh * .85, end = vh * .45;
        const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height)));
        const n = Math.round(p * words.length * 1.1);
        words.forEach((w, i) => w.classList.toggle('lit', i < n));
      };
      addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
      addEventListener('resize', paint);
      paint();
    }
  }

  /* ---------- before / after slider ---------- */
  const ba = $('#ba');
  if (ba) {
    const range = $('.ba-range', ba);
    let pos = 40, hinted = false, user = false;
    const set = v => { pos = Math.min(100, Math.max(0, v)); ba.style.setProperty('--pos', pos + '%'); range.value = pos; };
    range.addEventListener('input', () => { user = true; set(+range.value); });
    // pointer drag anywhere on the photo (input range covers it; this keeps touch smooth)
    let dragging = false;
    const fromEvent = e => { const r = ba.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    ba.addEventListener('pointerdown', e => { dragging = true; user = true; ba.setPointerCapture(e.pointerId); fromEvent(e); });
    ba.addEventListener('pointermove', e => { if (dragging) fromEvent(e); });
    ['pointerup', 'pointercancel'].forEach(t => ba.addEventListener(t, () => { dragging = false; }));

    // one gentle nudge when it first comes into view, so people know it moves
    if (!CALM && 'IntersectionObserver' in window) {
      const tween = (from, to, ms) => new Promise(res => {
        const t0 = performance.now();
        const step = now => {
          if (user) return res();
          const k = Math.min(1, (now - t0) / ms);
          const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          set(from + (to - from) * e);
          k < 1 ? requestAnimationFrame(step) : res();
        };
        requestAnimationFrame(step);
      });
      const io = new IntersectionObserver(async ([e]) => {
        if (!e.isIntersecting || hinted) return;
        hinted = true; io.disconnect();
        await new Promise(r => setTimeout(r, 500));
        await tween(40, 18, 900);
        await tween(18, 74, 1400);
        await tween(74, 40, 900);
      }, { threshold: .55 });
      io.observe(ba);
    }
  }

  /* ---------- gift card: tilt + sheen follow the pointer ---------- */
  const card = $('#gcard');
  if (card && !CALM && matchMedia('(hover: hover)').matches) {
    const wrap = card.parentElement;
    wrap.addEventListener('pointermove', e => {
      const r = wrap.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--ry', ((x - .5) * 16).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((.5 - y) * 12).toFixed(2) + 'deg');
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    });
    wrap.addEventListener('pointerleave', () => {
      card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg'); card.style.setProperty('--mx', '30%');
    });
  } else if (card && !CALM) {
    // touch: let the sheen drift on its own
    let t = 0;
    const loop = () => { t += .006; card.style.setProperty('--mx', (50 + Math.sin(t) * 60).toFixed(1) + '%'); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  /* ---------- message composer ---------- */
  const bubble = $('#bubble'), send = $('#send');
  if (bubble && send) {
    $$('.chip').forEach(chip => chip.addEventListener('click', () => {
      $$('.chip').forEach(c => c.classList.toggle('is-on', c === chip));
      const t = chip.dataset.t;
      const gift = t === 'una gift card';
      const html = gift
        ? `Hola MB, quiero regalar <b>una gift card</b>. ¿Qué opciones tienen?`
        : `Hola MB, quiero reservar <b>${t}</b>. ¿Qué espacios tienen esta semana?`;
      bubble.innerHTML = html;
      bubble.classList.remove('bump'); void bubble.offsetWidth; bubble.classList.add('bump');
      send.href = WA + encodeURIComponent(bubble.textContent);
    }));
  }
})();
