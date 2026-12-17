(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('is-static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = document.querySelector('.hero');
  const nav = document.getElementById('nav');

  // Static mode (screenshots): load everything, show everything.
  if (isStatic) {
    document.querySelectorAll('img[loading="lazy"]').forEach(i => i.loading = 'eager');
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
    return;
  }

  // Hero entrance + first gloss sweep.
  if (!reduce) hero.classList.add('shine');

  // Gloss sweep again when you come back up to the hero.
  let heroOut = false;
  let lastShine = performance.now();
  const reshine = () => {
    if (reduce || performance.now() - lastShine < 1600) return;
    lastShine = performance.now();
    hero.classList.remove('shine', 'reshine');
    void hero.offsetWidth;
    hero.classList.add('reshine');
  };

  // Staggered reveals.
  const groups = new Map();
  document.querySelectorAll('.reveal').forEach(el => {
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    el.style.setProperty('--d', (Math.min(i, 6) * 0.08) + 's');
    groups.set(p, i + 1);
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.matches('.sp, .svc-photo')) setTimeout(() => e.target.classList.add('swept'), 350);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Scroll: nav state, hero re-gloss, squeegee wipe.
  const wipe = document.getElementById('wipe');
  const stage = wipe && wipe.querySelector('.wipe-stage');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 40);

    const h = hero.offsetHeight;
    if (y > h * 0.6) heroOut = true;
    else if (heroOut && y < h * 0.25) { heroOut = false; reshine(); }

    if (stage) {
      const r = stage.getBoundingClientRect();
      const vh = innerHeight;
      // 0 when the photo's top reaches 85% of the screen, 1 when its middle passes 40%.
      const start = vh * 0.85, end = vh * 0.4 - r.height / 2;
      let p = (start - r.top) / (start - end);
      p = Math.max(0, Math.min(1, p));
      if (reduce) p = 1;
      stage.style.setProperty('--w', (p * 100).toFixed(2) + '%');
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
})();
