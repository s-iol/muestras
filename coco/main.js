(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* nav glass on scroll */
  const nav = document.querySelector('.nav');
  const onNav = () => nav.classList.toggle('scrolled', scrollY > 40);

  /* reveals */
  const rv = document.querySelectorAll('.rv');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    rv.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach(el => io.observe(el));
  }

  /* crispy lines: a razor-thin gold line drawn across each section as you scroll */
  const crisps = [...document.querySelectorAll('.crisp')].map(c => ({ el: c.firstElementChild, sec: c.parentElement }));
  const drawCrisps = () => {
    const vh = innerHeight;
    crisps.forEach(({ el, sec }) => {
      const top = sec.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.75)));
      el.style.setProperty('--p', p.toFixed(4));
    });
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onNav(); if (!isStatic && !reduce) drawCrisps(); ticking = false; });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onNav();
  if (reduce) crisps.forEach(({ el }) => el.style.setProperty('--p', 1));
  else if (!isStatic) drawCrisps();

  /* fresh-cuts strip: drag with mouse, swipe on touch, counter + progress */
  const strip = document.getElementById('strip');
  const bar = document.getElementById('stripBar');
  const now = document.getElementById('cutNow');
  const cards = strip.querySelectorAll('figure.cut');
  document.getElementById('cutAll').textContent = String(cards.length).padStart(2, '0');
  const update = () => {
    const max = strip.scrollWidth - strip.clientWidth;
    const p = max > 0 ? strip.scrollLeft / max : 0;
    bar.style.setProperty('--s', (0.12 + p * 0.88).toFixed(4));
    const step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
    const i = Math.min(cards.length, Math.round(strip.scrollLeft / step) + 1);
    now.textContent = String(i).padStart(2, '0');
  };
  strip.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  update();

  let down = false, startX = 0, startL = 0, moved = 0, vel = 0, lastX = 0, raf;
  strip.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = 0; startX = lastX = e.clientX; startL = strip.scrollLeft; vel = 0;
    cancelAnimationFrame(raf);
    strip.setPointerCapture(e.pointerId);
  });
  strip.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 4) strip.classList.add('dragging');
    vel = e.clientX - lastX; lastX = e.clientX;
    strip.scrollLeft = startL - dx;
  });
  const end = () => {
    if (!down) return;
    down = false;
    const glide = () => {
      vel *= 0.92;
      strip.scrollLeft -= vel;
      if (Math.abs(vel) > 0.5) raf = requestAnimationFrame(glide);
      else strip.classList.remove('dragging');
    };
    if (!reduce && Math.abs(vel) > 1) glide(); else strip.classList.remove('dragging');
  };
  strip.addEventListener('pointerup', end);
  strip.addEventListener('pointercancel', end);
  strip.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
  strip.addEventListener('keydown', e => {
    const step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 300;
    if (e.key === 'ArrowRight') { strip.scrollBy({ left: step, behavior: 'smooth' }); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { strip.scrollBy({ left: -step, behavior: 'smooth' }); e.preventDefault(); }
  });

  /* static mode: report page height for full-page screenshots */
  if (isStatic) {
    document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager');
    const report = () => { const h = Math.ceil(document.documentElement.scrollHeight); root.setAttribute('data-h', h); if (parent !== window) parent.postMessage({ cocoH: h }, '*'); };
    addEventListener('load', report);
    if (document.fonts) document.fonts.ready.then(report);
  }
})();
