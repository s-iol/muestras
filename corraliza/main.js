(function () {
  var root = document.documentElement;
  var isStatic = root.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (isStatic) {
    window.addEventListener('load', function () {
      setTimeout(function () { root.setAttribute('data-h', document.body.scrollHeight); }, 300);
    });
  }

  // Hero entrance (neon flicker, title rise, photo wipe)
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { root.classList.add('ready'); });
  });

  // Scroll reveals
  var revealEls = [].slice.call(document.querySelectorAll('[data-reveal], .outro-neon'));
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
    // Safety net: anything still hidden after 4s (e.g. headless renders) shows up.
    setTimeout(function () { revealEls.forEach(function (el) { el.classList.add('in'); }); }, 4000);
  }

  // Presidencial: pinned frame follows the active step
  var stage = document.querySelector('.pres-stage');
  var layers = [].slice.call(document.querySelectorAll('.pres-frame .layer'));
  var thumbs = [].slice.call(document.querySelectorAll('.pres-thumbs li'));
  var steps = [].slice.call(document.querySelectorAll('.pres-steps .step'));
  var cur = document.querySelector('.pres-count .cur');
  var active = 0;

  function setStep(i) {
    if (i === active) return;
    active = i;
    layers.forEach(function (l, k) { l.classList.toggle('is-on', k === i); });
    thumbs.forEach(function (t, k) { t.classList.toggle('is-on', k === i); });
    steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    stage.className = 'pres-stage s' + i;
    if (cur) cur.textContent = '0' + (i + 1);
  }

  if (!isStatic) {
    var ticking = false;
    function pick() {
      ticking = false;
      var line = window.innerHeight * 0.62;
      var best = 0;
      steps.forEach(function (s, k) {
        if (s.getBoundingClientRect().top < line) best = k;
      });
      setStep(best);
      parallax();
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(pick); }
    }, { passive: true });
    window.addEventListener('resize', pick);
  }

  // Gentle parallax on the result frames (desktop only)
  var pars = [].slice.call(document.querySelectorAll('[data-par]'));
  function parallax() {
    if (reduce || isStatic || window.innerWidth < 980) return;
    var vh = window.innerHeight;
    pars.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var k = parseFloat(el.getAttribute('data-par'));
      var img = el.querySelector('img');
      img.style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - vh / 2) * k).toFixed(1) + 'px,0)';
    });
  }
})();
