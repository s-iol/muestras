/* Mosky Barber: hexagon ceiling that lights up tube by tube, reveals, marquee. */
(function () {
  var doc = document.documentElement;
  var isStatic = doc.classList.contains('static');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  if (isStatic) [].forEach.call(document.querySelectorAll('img[loading=lazy]'), function (im) { im.loading = 'eager'; });

  /* ---------- hex grid ---------- */
  var cfg = {
    hero: { r: 74, rm: 44, ox: 0.28, oy: 0.0, speed: 2.2 },
    board: { r: 64, rm: 40, ox: 0.5, oy: 0.0, speed: 2.6 },
    foot: { r: 58, rm: 40, ox: 0.22, oy: 0.5, speed: 3.0 }
  };

  function hexPath(cx, cy, r) {
    var d = '';
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 180 * (60 * i - 90);
      d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
    }
    return d + 'Z';
  }

  // tiny seeded random so the "dim tubes" stay the same on every render
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function buildHex(svg) {
    var c = cfg[svg.getAttribute('data-hex')] || cfg.hero;
    var w = svg.clientWidth || svg.getBoundingClientRect().width;
    var h = svg.clientHeight || svg.getBoundingClientRect().height;
    if (!w || !h) return;
    var mobile = window.innerWidth < 700;
    var r = mobile ? c.rm : c.r;
    var hw = Math.sqrt(3) * r, vs = 1.5 * r;
    var gap = 0.86; // tubes sit a bit inside each cell, like the LED frames
    var rand = rng(7 + Math.round(w));
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var base = document.createElementNS(NS, 'path');
    base.setAttribute('class', 'hx-base');
    var gGlow = document.createElementNS(NS, 'g');
    var gTube = document.createElementNS(NS, 'g');
    var baseD = '';
    var ox = w * c.ox, oy = h * c.oy;
    var maxDist = Math.sqrt(w * w + h * h);

    for (var row = -1; row * vs < h + r; row++) {
      for (var col = -1; col * hw < w + hw; col++) {
        var cx = col * hw + (row % 2 ? hw / 2 : 0);
        var cy = row * vs;
        var d = hexPath(cx, cy, r * gap);
        baseD += d;
        var dist = Math.sqrt((cx - ox) * (cx - ox) + (cy - oy) * (cy - oy));
        var o = rand() < 0.14 ? 0.28 : (0.62 + rand() * 0.38);
        var delay = Math.round((dist / maxDist) * 1000 * c.speed * 0.6 + rand() * 260) + 'ms';
        [gGlow, gTube].forEach(function (g, k) {
          var p = document.createElementNS(NS, 'path');
          p.setAttribute('d', d);
          p.setAttribute('class', k ? 'hx' : 'hx-glow');
          p.style.setProperty('--d', delay);
          p.style.setProperty('--o', o.toFixed(2));
          g.appendChild(p);
        });
      }
    }
    base.setAttribute('d', baseD);
    svg.appendChild(base);
    svg.appendChild(gGlow);
    svg.appendChild(gTube);
  }

  var hexes = [].slice.call(document.querySelectorAll('svg[data-hex]'));
  hexes.forEach(buildHex);

  var lastW = window.innerWidth, rt;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(function () { hexes.forEach(buildHex); }, 180);
  });

  /* ---------- entrance ---------- */
  function go() {
    doc.classList.add('ready');
    var hero = document.querySelector('.hex-hero');
    if (hero) setTimeout(function () { hero.classList.add('on'); }, isStatic ? 0 : 250);
  }
  if (isStatic || reduce) { go(); }
  else {
    var started = false;
    var start = function () { if (!started) { started = true; requestAnimationFrame(function () { requestAnimationFrame(go); }); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
    setTimeout(start, 700);
  }

  /* ---------- reveals + scroll-lit ceilings ---------- */
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  var lazyHex = hexes.filter(function (s) { return s.getAttribute('data-hex') !== 'hero'; });

  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    rv.forEach(function (el) { el.classList.add('seen'); });
    lazyHex.forEach(function (s) { s.classList.add('on'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add(e.target.tagName.toLowerCase() === 'svg' ? 'on' : 'seen'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
    lazyHex.forEach(function (s) { io.observe(s); });
  }

  /* ---------- light parallax on the hero ceiling ---------- */
  if (!isStatic && !reduce) {
    var heroHex = document.querySelector('.hex-hero');
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking || !heroHex) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = Math.min(window.scrollY, 1000);
        heroHex.style.transform = 'translate3d(0,' + (y * 0.25).toFixed(1) + 'px,0)';
        ticking = false;
      });
    }, { passive: true });
  }
})();
