(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = document.querySelectorAll('.reveal, .sheen');

  // Stagger: siblings revealed together get increasing delays.
  const groups = new Map();
  document.querySelectorAll('.reveal').forEach(el => {
    if (el.style.getPropertyValue('--d')) return;
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    groups.set(p, i + 1);
    el.style.setProperty('--d', Math.min(i * 0.08, 0.5) + 's');
  });

  const showAll = () => targets.forEach(el => el.classList.add('in'));

  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    // Hero photo reveals on load.
    requestAnimationFrame(() => document.querySelectorAll('.sheen--load').forEach(el => el.classList.add('in')));
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    targets.forEach(el => { if (!el.classList.contains('sheen--load')) io.observe(el); });
    // Safety net: never leave content hidden.
    setTimeout(() => document.querySelectorAll('.reveal:not(.in)').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight) el.classList.add('in');
    }), 2500);
  }

  // Glass nav after leaving the cover.
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 40);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  // Gentle drift of the "Cortes" spread columns (transform only).
  const cols = [...document.querySelectorAll('[data-drift]')];
  if (!isStatic && !reduce && cols.length && matchMedia('(min-width: 861px)').matches) {
    const spread = document.querySelector('.spread');
    let ticking = false;
    const drift = () => {
      const r = spread.getBoundingClientRect();
      const p = (innerHeight - r.top) / (innerHeight + r.height); // 0..1 while on screen
      if (p > -0.2 && p < 1.2) {
        cols.forEach(c => { c.style.transform = `translate3d(0, ${((p - 0.5) * c.dataset.drift * 2).toFixed(1)}px, 0)`; });
      }
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
    drift();
  }

  // For screenshot tooling: expose full page height.
  if (isStatic) {
    const setH = () => {
      const h = Math.ceil(document.body.getBoundingClientRect().height);
      root.setAttribute('data-h', h);
      if (parent !== window) parent.postMessage({ pageHeight: h }, '*');
    };
    addEventListener('load', setH);
    setTimeout(setH, 1500);
  }
})();
