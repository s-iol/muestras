/* Mimosa Studio sample · vanilla JS, transform/opacity only */
(function () {
  var doc = document.documentElement;
  var isStatic = doc.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var calm = isStatic || reduce;

  /* ---------- open / closed in Puerto Rico time (Booksy hours) ---------- */
  // 0 = domingo ... 6 = sábado; minutes from midnight
  var HOURS = { 2: [570, 1080], 3: [570, 1110], 4: [570, 1080], 5: [570, 1080], 6: [600, 1020] };
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function prNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var h = parseInt(o.hour, 10) % 24, m = parseInt(o.minute, 10);
    return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), min: h * 60 + m, h: h, m: m };
  }
  function fmt(t) {
    var h = Math.floor(t / 60), mm = t % 60, ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }
  function status() {
    var n = prNow(), t = HOURS[n.day];
    if (t && n.min >= t[0] && n.min < t[1]) {
      var soon = t[1] - n.min <= 60;
      return { state: soon ? 'soon' : 'open', main: soon ? 'Cierra pronto · a las ' + fmt(t[1]) : 'Abierta ahora',
        sub: 'Hoy hasta las ' + fmt(t[1]) + ' · Recinto Sur' };
    }
    for (var i = 0; i < 8; i++) {
      var d = (n.day + i) % 7, h = HOURS[d];
      if (!h || (i === 0 && n.min >= h[0])) continue;
      var when = i === 0 ? 'hoy' : i === 1 ? 'mañana' : 'el ' + DAYS[d];
      return { state: 'closed', main: 'Cerrada · abre ' + when + ' a las ' + fmt(h[0]), sub: 'Martes a sábado · Recinto Sur' };
    }
  }
  function paint() {
    var s = status(), n = prNow();
    if (!s) return;
    document.querySelectorAll('[data-status]').forEach(function (el) { el.textContent = s.main; });
    document.querySelectorAll('[data-status-sub]').forEach(function (el) { el.textContent = s.sub; });
    document.querySelectorAll('[data-dot]').forEach(function (el) { el.className = 'dot ' + s.state; });
    document.querySelectorAll('.hours tr').forEach(function (tr) {
      tr.classList.toggle('today', tr.getAttribute('data-day').split(',').indexOf(String(n.day)) > -1);
    });
    var c = document.querySelector('[data-clock]');
    if (c) c.textContent = (n.h % 12 || 12) + ':' + (n.m < 10 ? '0' : '') + n.m;
  }
  paint();
  setInterval(paint, 30000);

  if (isStatic) document.querySelectorAll('img[loading=lazy]').forEach(function (i) { i.loading = 'eager'; });

  /* ---------- bubbles (the mimosa fizz) ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var seed = 7;
  function srnd(a, b) { seed = (seed * 9301 + 49297) % 233280; return a + (seed / 233280) * (b - a); }
  function fizz(box, count, inside) {
    if (!box || reduce) return;
    var r = isStatic ? srnd : rnd;
    for (var i = 0; i < count; i++) {
      var b = document.createElement('span');
      b.className = 'bub';
      var s = inside ? r(4, 11) : r(6, narrow ? 16 : 30);
      b.style.setProperty('--s', s.toFixed(1) + 'px');
      b.style.setProperty('--x', r(2, 98).toFixed(1) + '%');
      b.style.setProperty('--dx', r(-18, 18).toFixed(1) + 'px');
      b.style.setProperty('--d', (inside ? r(6, 11) : r(14, 26)).toFixed(1) + 's');
      b.style.setProperty('--delay', (-r(0, 26)).toFixed(1) + 's');
      b.style.setProperty('--o', (s > 22 ? .55 : .9).toFixed(2));
      b.style.setProperty('--y', r(60, inside ? 520 : 820).toFixed(0) + 'px');
      box.appendChild(b);
    }
  }
  var narrow = window.innerWidth < 760;
  fizz(document.querySelector('[data-fizz]'), narrow ? 12 : 30, false);
  var fl = document.querySelector('.flute-img');
  if (fl) {
    var inner = document.createElement('div');
    inner.className = 'fizz-in'; inner.setAttribute('aria-hidden', 'true');
    fl.appendChild(inner);
    fizz(inner, narrow ? 10 : 14, true);
  }

  /* ---------- reveals with stagger ---------- */
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  if (calm || !('IntersectionObserver' in window)) {
    rv.forEach(function (el) { el.classList.add('in'); });
  } else {
    var groups = new Map();
    rv.forEach(function (el) {
      var p = el.closest('section') || document.body, arr = groups.get(p) || [];
      el.style.setProperty('--rd', (Math.min(arr.length, 5) * 0.08) + 's');
      arr.push(el); groups.set(p, arr);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
    // safety: anything still hidden after 5 s (e.g. headless render) shows up
    setTimeout(function () {
      rv.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < innerHeight) el.classList.add('in');
      });
    }, 5000);
  }

  /* ---------- swatch chips reveal real photos ---------- */
  var chips = [].slice.call(document.querySelectorAll('.chip'));
  var shots = [].slice.call(document.querySelectorAll('[data-shot]'));
  var capName = document.querySelector('[data-cap-name]'), capNote = document.querySelector('[data-cap-note]');
  var current = 1, timer = null;
  function show(i, fromEl) {
    if (i === current) return;
    var prev = shots[current], next = shots[i];
    shots.forEach(function (s) { s.classList.remove('was-on'); });
    prev.classList.remove('is-on'); prev.classList.add('was-on');
    if (fromEl) {
      // the new photo opens as a circle from the chip's side
      var f = next.parentNode.getBoundingClientRect(), c = fromEl.getBoundingClientRect();
      var cx = ((c.left + c.width / 2 - f.left) / f.width) * 100, cy = ((c.top + c.height / 2 - f.top) / f.height) * 100;
      next.style.setProperty('--cx', Math.max(-20, Math.min(120, cx)) + '%');
      next.style.setProperty('--cy', Math.max(-20, Math.min(120, cy)) + '%');
    }
    next.loading = 'eager';
    void next.offsetWidth;
    next.classList.add('is-on');
    chips.forEach(function (c, k) { c.classList.toggle('is-on', k === i); c.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    capName.textContent = chips[i].getAttribute('data-name');
    capNote.textContent = chips[i].getAttribute('data-note');
    var pn = document.querySelector('[data-pick-name]'), pt = document.querySelector('[data-pick-note]');
    if (pn) pn.textContent = chips[i].getAttribute('data-name');
    if (pt) pt.textContent = chips[i].getAttribute('data-note');
    current = i;
  }
  chips.forEach(function (c, k) {
    c.addEventListener('click', function () { stopAuto(); show(k, c); });
    c.addEventListener('mouseenter', function () { if (window.matchMedia('(hover: hover)').matches) { stopAuto(); show(k, c); } });
  });
  function stopAuto() { if (timer) { clearInterval(timer); timer = null; } }
  if (!calm && 'IntersectionObserver' in window) {
    var stage = document.querySelector('.swatch-stage');
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !timer && !stage.dataset.touched) {
          timer = setInterval(function () { var n = (current + 1) % chips.length; show(n, chips[n]); }, 3600);
        } else if (!e.isIntersecting) stopAuto();
      });
    }, { threshold: 0.4 }).observe(stage);
    stage.addEventListener('pointerdown', function () { stage.dataset.touched = '1'; stopAuto(); });
  }

  /* ---------- sticky bar + price tabs ---------- */
  var bar = document.querySelector('.bar'), hero = document.querySelector('.hero');
  var tabs = [].slice.call(document.querySelectorAll('.carta-tabs a'));
  var grupos = tabs.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    if (bar) bar.classList.toggle('show', y > hero.offsetHeight * 0.6);
    var on = -1;
    grupos.forEach(function (g, k) { if (g && g.getBoundingClientRect().top < 200) on = k; });
    tabs.forEach(function (a, k) { a.classList.toggle('on', k === on); });
    if (!calm) {
      var img = document.querySelector('[data-parallax]');
      if (img && y < innerHeight) img.style.transform = 'translate3d(0,' + (-y * 0.08).toFixed(1) + 'px,0)';
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();
