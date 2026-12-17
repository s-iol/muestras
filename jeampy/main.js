/* Jeampy Barber v2: entrance, reveals, stripe wipes, scroll-reactive pole */
(() => {
  const root = document.documentElement;
  const isStatic = root.classList.contains('static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Screenshot helper: ?vh=844 pins the "viewport height" used by svh layouts inside frames
  const vh = new URLSearchParams(location.search).get('vh');
  if (vh) document.querySelector('.hero').style.minHeight = vh + 'px';

  // Hero entrance: stagger the title lines, then the rest
  document.querySelectorAll('.hero .rv-line').forEach((el, i) => el.style.setProperty('--d', (0.35 + i * 0.11) + 's'));
  const heroRv = document.querySelectorAll('.hero .rv');
  heroRv.forEach((el, i) => el.style.setProperty('--d', (i === 0 ? 0.1 : 0.6 + i * 0.1) + 's'));

  // Stagger groups of siblings
  const stagger = (sel, step) => document.querySelectorAll(sel).forEach((el, i) => el.style.setProperty('--d', (i * step) + 's'));
  stagger('.board .row', 0.06);
  stagger('.quotes .quote', 0.12);
  stagger('.visit__cards .vcard', 0.12);

  const showAll = () => {
    root.classList.add('loaded');
    document.querySelectorAll('.rv,.wipe,.rv-frame,.row').forEach(el => el.classList.add('in'));
  };

  if (isStatic || reduce || !('IntersectionObserver' in window)) { showAll(); return pole(); }

  const start = () => requestAnimationFrame(() => {
    root.classList.add('loaded');
    heroRv.forEach(el => el.classList.add('in'));
  });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  setTimeout(start, 1200); // never wait forever on fonts

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

  document.querySelectorAll('.rv:not(.hero .rv),.wipe,.rv-frame:not(.hero .rv-frame),.row').forEach((el, i) => {
    if (el.classList.contains('wipe')) {
      const idx = [...document.querySelectorAll('.wipe')].indexOf(el);
      el.querySelector('.wipe__cover').style.transitionDelay = (idx * 0.14) + 's';
    }
    io.observe(el);
  });

  pole();

  // The pole spins faster while you scroll (Web Animations playbackRate, transform-only)
  function pole() {
    if (reduce || !document.getAnimations) return;
    const runs = () => document.querySelectorAll('.pole .stripes__run, .frame--hero .stripes__run');
    let anims = [];
    const collect = () => { anims = []; runs().forEach(r => r.getAnimations().forEach(a => anims.push(a))); };
    requestAnimationFrame(collect);
    let lastY = scrollY, rate = 1, target = 1, ticking = false;
    addEventListener('scroll', () => {
      const dy = Math.abs(scrollY - lastY); lastY = scrollY;
      target = Math.min(6, 1 + dy / 14);
      if (!ticking) { ticking = true; requestAnimationFrame(loop); }
    }, { passive: true });
    function loop() {
      rate += (target - rate) * 0.18;
      target += (1 - target) * 0.08;
      if (!anims.length) collect();
      anims.forEach(a => { a.playbackRate = rate; });
      if (Math.abs(rate - 1) > 0.02 || Math.abs(target - 1) > 0.02) requestAnimationFrame(loop);
      else { anims.forEach(a => { a.playbackRate = 1; }); ticking = false; }
    }
  }
})();
