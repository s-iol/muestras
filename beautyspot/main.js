(function () {
  var root = document.documentElement;
  var isStatic = root.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Open now, Puerto Rico time (UTC-4, no DST) ---------- */
  // minutes from midnight; day 0 = domingo
  var H = { 0: [], 1: [], 2: [[540, 780]], 3: [[540, 780]], 4: [[540, 780]], 5: [[540, 900], [990, 1170]], 6: [] };
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function fmt(m) {
    var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }
  function prNow() {
    var d = new Date(Date.now() - 4 * 3600 * 1000);
    return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  function status() {
    var n = prNow(), today = H[n.day];
    for (var i = 0; i < today.length; i++) {
      if (n.min >= today[i][0] && n.min < today[i][1]) return { open: true, text: 'Abierto · cierra a las ' + fmt(today[i][1]) };
    }
    for (i = 0; i < today.length; i++) {
      if (n.min < today[i][0]) return { open: false, text: (i > 0 ? 'En pausa' : 'Cerrado') + ' · abre a las ' + fmt(today[i][0]) };
    }
    for (var k = 1; k <= 7; k++) {
      var d = (n.day + k) % 7;
      if (H[d].length) {
        var when = k === 1 ? 'mañana' : 'el ' + DAYS[d];
        return { open: false, text: 'Cerrado · abre ' + when + ' a las ' + fmt(H[d][0][0]) };
      }
    }
  }
  function todayHours() {
    var n = prNow(), t = H[n.day];
    if (!t.length) return 'Hoy ' + DAYS[n.day] + ': cerrado. Citas por Booksy o DM.';
    return 'Hoy: ' + t.map(function (r) { return fmt(r[0]) + ' - ' + fmt(r[1]); }).join(' y ');
  }
  function paint() {
    var s = status();
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.toggle('is-open', s.open);
      el.querySelector('span').textContent = s.text;
    });
    var th = document.querySelector('[data-today-hours]');
    if (th) th.textContent = todayHours();
    var day = prNow().day;
    document.querySelectorAll('.hours tr').forEach(function (tr) {
      tr.classList.toggle('is-today', +tr.getAttribute('data-day') === day);
    });
  }
  paint();
  setInterval(paint, 60000);

  /* ---------- Reveals ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Before / after ---------- */
  var frame = document.querySelector('[data-ba]');
  if (frame) {
    var range = frame.querySelector('.ba-range');
    var after = frame.querySelector('.ba-after');
    var before = frame.querySelector('.ba-before');
    var sweepId = 0;
    function setPos(p) { frame.style.setProperty('--pos', p + '%'); range.value = p; }
    range.addEventListener('input', function () { sweepId++; setPos(+range.value); });
    // pointer drag that follows the finger exactly (the range is invisible on top)
    frame.addEventListener('pointerdown', function () { sweepId++; });

    function sweep(from, to, ms) {
      if (reduce || isStatic) { setPos(to); return; }
      var id = ++sweepId, t0 = performance.now();
      (function step(t) {
        if (id !== sweepId) return;
        var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
        setPos(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    // signature: the line sweeps across once when the photo comes into view
    if ('IntersectionObserver' in window && !isStatic) {
      setPos(96);
      var seen = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { seen.disconnect(); setTimeout(function () { sweep(96, 8, 1300); setTimeout(function () { sweep(8, 50, 900); }, 1350); }, 350); }
      }, { threshold: 0.45 });
      seen.observe(frame);
    }

    var labels = { 9: ['Antes: ceja sin diseñar', 'Después: ceja diseñada y con tinte'], 11: ['Antes: ceja sin tinte', 'Después: ceja diseñada y con tinte'], 6: ['Antes: pestañas naturales', 'Después: pestañas con extensiones'] };
    document.querySelectorAll('.ba-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-selected') === 'true') return;
        document.querySelectorAll('.ba-tabs button').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        var n = b.getAttribute('data-pair');
        frame.classList.add('swap');
        setTimeout(function () {
          before.src = 'img/' + n + '-antes.jpg'; before.alt = labels[n][0];
          after.src = 'img/' + n + '-despues.jpg'; after.alt = labels[n][1];
          var done = function () { frame.classList.remove('swap'); sweep(90, 50, 900); };
          after.decode ? after.decode().then(done, done) : done();
        }, 260);
      });
    });
  }

  /* ---------- Menu index: highlight current group ---------- */
  var links = document.querySelectorAll('.menu-index a');
  if (links.length && 'IntersectionObserver' in window) {
    var mio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.mgroup').forEach(function (g) { mio.observe(g); });
  }

  /* ---------- Gentle parallax on the client strip (desktop) ---------- */
  var strip = document.querySelector('[data-strip]');
  if (strip && !reduce && !isStatic && window.matchMedia('(min-width: 901px)').matches) {
    var items = strip.children, ticking = false;
    var speeds = [-0.06, 0.05, -0.03, 0.07];
    function para() {
      ticking = false;
      var r = strip.getBoundingClientRect(), c = r.top + r.height / 2 - innerHeight / 2;
      for (var i = 0; i < items.length; i++) items[i].style.translate = '0 ' + (c * speeds[i]).toFixed(1) + 'px';
    }
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(para); } }, { passive: true });
    para();
  }
})();
