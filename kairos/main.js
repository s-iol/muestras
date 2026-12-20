(function () {
  var root = document.documentElement;
  var STATIC = root.classList.contains('static');
  if (STATIC) document.querySelectorAll("img[loading=lazy]").forEach(function (i) { i.loading = "eager"; });
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- gold arcs: an arch outline offset around a box, legs running down ---------- */
  function archPath(w, h, off, legs) {
    var r = w / 2 + off, cx = w / 2, cy = w / 2;
    var x0 = -off, x1 = w + off, yb = h + legs;
    return 'M' + x0 + ' ' + yb + ' L' + x0 + ' ' + cy +
      ' A' + r + ' ' + r + ' 0 0 1 ' + x1 + ' ' + cy + ' L' + x1 + ' ' + yb;
  }
  function fitArc(svg, box, offsets, legs) {
    var w = box.clientWidth, h = box.clientHeight;
    svg.setAttribute('width', w); svg.setAttribute('height', h);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.style.left = box.offsetLeft + 'px'; svg.style.top = box.offsetTop + 'px';
    var paths = svg.querySelectorAll('path');
    for (var i = 0; i < paths.length; i++) {
      paths[i].setAttribute('d', archPath(w, h, offsets[i], typeof legs === 'function' ? legs(i) : legs));
    }
  }
  var hero = document.querySelector('.hero');
  var heroArch = document.querySelector('.arch-hero');
  var heroArc = document.querySelector('.arc-hero');
  var ritArch = document.querySelector('.arch-ritual');
  var ritArc = document.querySelector('.arc-ritual');
  function layoutArcs() {
    var small = window.innerWidth < 700;
    if (heroArch && heroArc) {
      var legs = hero.getBoundingClientRect().bottom - heroArch.getBoundingClientRect().bottom + 40;
      fitArc(heroArc, heroArch, small ? [14, 26] : [22, 40], window.innerWidth <= 1000 ? 0 : Math.max(legs, 0));
    }
    if (ritArch && ritArc) fitArc(ritArc, ritArch, [20, 40, 60], 0);
  }
  layoutArcs();
  window.addEventListener('resize', layoutArcs);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutArcs);

  /* ---------- hero entrance ---------- */
  var title = document.querySelector('.hero-title');
  if (title && !STATIC) {
    var n = 0;
    title.querySelectorAll('.w').forEach(function (w) {
      var t = w.textContent; w.textContent = '';
      for (var i = 0; i < t.length; i++) {
        var s = document.createElement('span'); s.className = 'ch'; s.textContent = t[i];
        s.style.transitionDelay = (0.15 + n * 0.055) + 's'; n++;
        w.appendChild(s);
      }
    });
  }
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      hero && hero.classList.add('in');
      heroArc && heroArc.classList.add('drawn');
    });
  });

  /* ---------- nav state ---------- */
  var nav = document.querySelector('.nav');
  function onScrollNav() { nav.classList.toggle('scrolled', window.scrollY > 40); }
  onScrollNav();
  window.addEventListener('scroll', onScrollNav, { passive: true });

  /* ---------- reveals with stagger ---------- */
  if (!STATIC) {
    var groups = new Map();
    document.querySelectorAll('.reveal').forEach(function (el) {
      var p = el.parentElement; var k = groups.get(p) || 0;
      el.style.setProperty('--d', k); groups.set(p, k + 1);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

    var arcIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('drawn'); arcIO.unobserve(e.target); }
      });
    }, { threshold: 0.3 });
    document.querySelectorAll('.band-arc, .visit-arc').forEach(function (el) { arcIO.observe(el); });
  }

  /* ---------- ritual: arcs draw one by one as you scroll (pies, cuerpo, cabello) ---------- */
  var steps = [].slice.call(document.querySelectorAll('.r-step'));
  var imgs = [].slice.call(document.querySelectorAll('.r-img'));
  var rings = ritArc ? [].slice.call(ritArc.querySelectorAll('.arc-line')) : [];
  var count = document.querySelector('.rc-n');
  var current = -1;
  function setStep(i) {
    if (i === current) return; current = i;
    steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    imgs.forEach(function (m, k) { m.classList.toggle('is-on', k === i); });
    if (count) count.textContent = '0' + (i + 1);
  }
  var ticking = false;
  function ritualTick() {
    ticking = false;
    if (STATIC || window.innerWidth <= 1000 || !steps.length) return;
    var mid = window.innerHeight * 0.5;
    var a = steps[0].getBoundingClientRect().top + steps[0].offsetHeight * 0.15;
    var b = steps[steps.length - 1].getBoundingClientRect().top + steps[steps.length - 1].offsetHeight * 0.55;
    var p = Math.min(Math.max((mid - a) / (b - a), 0), 1); // 0..1 across the three steps
    var seg = p * steps.length;
    rings.forEach(function (r, k) {
      var f = Math.min(Math.max(seg - k + 0.25, 0), 1);
      r.style.strokeDashoffset = REDUCED ? 0 : (1 - f);
    });
    var active = 0;
    steps.forEach(function (s, k) { if (s.getBoundingClientRect().top < mid) active = k; });
    setStep(active);
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(ritualTick); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  ritualTick();

  /* mobile: each mini-arch gets its own arc drawn when it enters */
  document.querySelectorAll('.arch-mini').forEach(function (box) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'arc arc-mini'); svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'arc-line'); p.setAttribute('pathLength', '1');
    svg.appendChild(p); box.parentElement.insertBefore(svg, box.nextSibling);
    box.parentElement.style.position = 'relative';
    function fit() { if (box.clientWidth) fitArc(svg, box, [12], -box.clientHeight * 0.35); }
    fit(); window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    if (!STATIC) {
      var o = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { svg.classList.add('drawn'); o.disconnect(); } });
      }, { threshold: 0.35 });
      o.observe(box);
    }
  });

  /* ---------- quote band parallax ---------- */
  var band = document.querySelector('.band'), bandBg = document.querySelector('.band-bg');
  if (band && bandBg && !REDUCED && !STATIC) {
    var bt = false;
    function bandTick() {
      bt = false;
      var r = band.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      bandBg.style.transform = 'translate3d(0,' + (p * -60).toFixed(1) + 'px,0)';
    }
    window.addEventListener('scroll', function () { if (!bt) { bt = true; requestAnimationFrame(bandTick); } }, { passive: true });
    bandTick();
  }

  /* ---------- before / after ---------- */
  document.querySelectorAll('.ba').forEach(function (ba) {
    var range = ba.querySelector('.ba-range');
    function set(v) { ba.style.setProperty('--pos', v + '%'); }
    range.addEventListener('input', function () { set(range.value); });
    if (!STATIC && !REDUCED) {
      // a small hint sweep the first time it shows up
      var o = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return; o.disconnect();
          var t0 = null;
          function anim(t) {
            if (!t0) t0 = t; var k = Math.min((t - t0) / 1800, 1);
            var v = 50 + Math.sin(k * Math.PI * 2) * 18 * (1 - k);
            set(v.toFixed(2)); range.value = v;
            if (k < 1) requestAnimationFrame(anim);
          }
          setTimeout(function () { requestAnimationFrame(anim); }, 500);
        });
      }, { threshold: 0.6 });
      o.observe(ba);
    }
  });

  /* ---------- days until Reyes (Jan 6), Puerto Rico time ---------- */
  var chip = document.querySelector('[data-reyes]');
  if (chip) {
    var pr = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Puerto_Rico' }));
    var y = pr.getMonth() === 0 ? pr.getFullYear() : pr.getFullYear() + 1;
    var today = new Date(pr.getFullYear(), pr.getMonth(), pr.getDate());
    var navidad = new Date(pr.getFullYear(), 11, 25);
    var reyes = new Date(y, 0, 6);
    var day = 86400000, txt = '';
    var dN = Math.round((navidad - today) / day), dR = Math.round((reyes - today) / day);
    if (pr.getMonth() === 11 && dN > 0) txt = 'Faltan ' + dN + (dN === 1 ? ' día' : ' días') + ' para Navidad';
    else if (dR > 0 && dR <= 12) txt = 'Faltan ' + dR + (dR === 1 ? ' día' : ' días') + ' para Reyes';
    else if (dR === 0) txt = 'Hoy es Día de Reyes';
    if (txt) { chip.textContent = txt; chip.hidden = false; }
  }
})();
