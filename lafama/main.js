/* La Fama Street Food · v2 */
(function () {
  'use strict';
  var root = document.documentElement;
  var isStatic = root.classList.contains('static');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Live open / closed (Puerto Rico time) ---------------- */
  // 0 = domingo ... 6 = sábado. [open, close] in 24h. Lunes y martes: cerrado.
  var HOURS = { 0: [15, 21], 3: [11, 22], 4: [11, 22], 5: [11, 23], 6: [15, 23] };
  var DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function prNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: map[o.weekday], mins: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }
  function fmt(h) {
    var ap = h >= 12 ? 'pm' : 'am', hh = h % 12 || 12;
    return hh + ':00 ' + ap;
  }
  function nextOpening(day, mins) {
    // returns {offset, day, open}
    for (var i = 0; i < 8; i++) {
      var d = (day + i) % 7, h = HOURS[d];
      if (!h) continue;
      if (i === 0 && mins >= h[0] * 60) continue;
      return { offset: i, day: d, open: h[0] };
    }
  }
  function whenLabel(n) {
    if (n.offset === 0) return 'hoy';
    if (n.offset === 1) return 'mañana';
    return 'el ' + DAY_NAMES[n.day];
  }

  function status() {
    var t = prNow(), h = HOURS[t.day];
    if (h && t.mins >= h[0] * 60 && t.mins < h[1] * 60) {
      var left = h[1] * 60 - t.mins;
      if (left <= 60) {
        return { cls: 'is-soon', short: 'Cierra pronto', title: 'Cierra pronto',
          sub: 'Último llamado: cerramos a las ' + fmt(h[1]) + '.', cardSub: 'Cerramos a las ' + fmt(h[1]),
          big: 'Sí, pero<br><span class="g">corre.</span>', today: t.day };
      }
      return { cls: 'is-open', short: 'Abierto ahora', title: 'Abierto ahora',
        sub: 'Hoy hasta las ' + fmt(h[1]) + '.', cardSub: 'Hoy hasta las ' + fmt(h[1]),
        big: 'Sí. La plancha<br><span class="g">está prendía.</span>', today: t.day };
    }
    var n = nextOpening(t.day, t.mins), w = whenLabel(n);
    return { cls: 'is-closed', short: 'Cerrado · abre ' + (n.offset === 0 ? 'a las ' + fmt(n.open) : w),
      title: 'Cerrado ahora',
      sub: 'Abrimos ' + w + ' a las ' + fmt(n.open) + '.', cardSub: 'Abre ' + w + ' a las ' + fmt(n.open),
      big: 'Ahora no.<br><span class="g">Abrimos ' + w + '.</span>', today: t.day };
  }

  function paintStatus() {
    var s = status();
    document.querySelectorAll('[data-status-pill], .hero-card').forEach(function (el) {
      el.classList.remove('is-open', 'is-soon', 'is-closed'); el.classList.add(s.cls);
    });
    document.querySelectorAll('[data-status-short]').forEach(function (el) { el.textContent = s.short; });
    document.querySelectorAll('[data-status-title]').forEach(function (el) { el.textContent = s.title; });
    document.querySelectorAll('[data-status-sub]').forEach(function (el) { el.textContent = s.sub; });
    document.querySelectorAll('[data-status-card]').forEach(function (el) { el.textContent = s.cardSub; });
    document.querySelectorAll('[data-status-big]').forEach(function (el) { el.innerHTML = s.big; });
    document.querySelectorAll('[data-hours] li').forEach(function (li) {
      var d = +li.getAttribute('data-day');
      li.classList.toggle('today', d === s.today);
      li.classList.toggle('closed-day', !HOURS[d]);
    });
  }
  try { paintStatus(); setInterval(paintStatus, 60000); } catch (e) { /* keep static fallback text */ }

  /* ---------------- Nav + action bar on scroll ---------------- */
  var nav = document.getElementById('nav');
  var bar = document.querySelector('.actionbar');
  var hero = document.querySelector('.hero');
  var desktop = window.matchMedia('(min-width: 761px)');
  function onScrollUi() {
    var y = window.scrollY;
    nav.classList.toggle('scrolled', y > 40);
    if (!isStatic) bar.classList.toggle('hide', desktop.matches && y < hero.offsetHeight * 0.6);
  }

  /* ---------------- Scroll reveals ---------------- */
  var rvs = document.querySelectorAll('.rv');
  if (isStatic || reduced || !('IntersectionObserver' in window)) {
    rvs.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rvs.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Signature: TUKITUKI assembles on scroll ---------------- */
  var stack = document.querySelector('.stack');
  var layers = Array.prototype.slice.call(document.querySelectorAll('.burger .layer')).reverse(); // bottom bun first
  var chips = document.querySelectorAll('.stack-chips li');
  var countEl = document.querySelector('[data-stack-count]');
  var nameEl = document.querySelector('[data-stack-name]');
  var N = layers.length;
  var live = !isStatic && !reduced;
  if (live) stack.classList.add('live');

  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function paintStack() {
    if (!live) return;
    var r = stack.getBoundingClientRect();
    var span = stack.offsetHeight - window.innerHeight;
    var p = clamp(-r.top / (span * 0.86));             // 0..1 across the pinned scroll
    var seg = 1 / (N + 0.3), landed = 0, lastName = 'Baja pa\' armarla';
    for (var i = 0; i < N; i++) {
      var local = clamp((p - i * seg) / (seg * 1.25));
      var el = layers[i];
      var drop = (1 - ease(local)) * -(window.innerHeight * 0.55 + i * 6);
      var tilt = (1 - ease(local)) * (i % 2 ? 7 : -7);
      el.style.transform = 'translate3d(0,' + drop.toFixed(1) + 'px,0) rotate(' + tilt.toFixed(2) + 'deg)';
      el.classList.toggle('on', local > 0);
      var isLanded = local >= 0.98;
      el.classList.toggle('landed', isLanded);
      if (chips[i]) chips[i].classList.toggle('on', isLanded);
      if (isLanded) { landed = i + 1; lastName = el.getAttribute('data-name'); }
    }
    if (landed === N) lastName = 'Lista pa\' comer';
    countEl.textContent = String(landed).padStart(2, '0');
    nameEl.textContent = lastName;
  }

  /* ---------------- rAF scroll loop ---------------- */
  var ticking = false;
  function frame() { ticking = false; onScrollUi(); paintStack(); }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  frame();

  if (isStatic) {
    var setH = function () { document.title = 'H' + document.documentElement.scrollHeight; };
    setH();
    window.addEventListener('load', setH);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(setH);
  }
})();
