(function () {
  'use strict';
  var root = document.documentElement;
  var isStatic = root.classList.contains('static');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var OPEN = 8 * 60, CLOSE = 15 * 60, SOON = CLOSE - 30;
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  /* ---------- Puerto Rico time (America/Puerto_Rico, no DST) ---------- */
  function prNow() {
    var o = /[?&]hora=(\d{1,2}):(\d{2})/.exec(location.search); // testing override
    var d = new Date();
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Puerto_Rico', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' })
        .formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
    } catch (e) {
      var u = new Date(d.getTime() - 4 * 3600 * 1000);
      parts = { hour: String(u.getUTCHours()), minute: String(u.getUTCMinutes()), weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][u.getUTCDay()] };
    }
    var h = parseInt(parts.hour, 10) % 24, m = parseInt(parts.minute, 10);
    if (o) { h = +o[1]; m = +o[2]; }
    var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
    return { h: h, m: m, mins: h * 60 + m, day: day < 0 ? 0 : day };
  }
  function fmt(h, m) {
    var ap = h < 12 ? 'am' : 'pm', hh = h % 12 || 12;
    return hh + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  }

  function paintStatus() {
    var t = prNow(), state, long, short, word, detail;
    if (t.mins < OPEN) { state = 'closed'; long = 'Cerrado · abre hoy a las 8:00 am'; short = 'Abre hoy 8am'; word = 'Cerrado ahora'; detail = 'Abre hoy a las 8:00 am'; }
    else if (t.mins < SOON) { state = 'open'; long = 'Abierto ahora · hasta las 3:00 pm'; short = 'Abierto · hasta 3pm'; word = 'Abierto ahora'; detail = 'Hasta las 3:00 pm'; }
    else if (t.mins < CLOSE) { state = 'soon'; long = 'Cierra pronto · a las 3:00 pm'; short = 'Cierra a las 3pm'; word = 'Cierra pronto'; detail = 'A las 3:00 pm'; }
    else { state = 'closed'; long = 'Cerrado · abre mañana a las 8:00 am'; short = 'Cerrado · abre 8am'; word = 'Cerrado ahora'; detail = 'Abre mañana a las 8:00 am'; }
    $$('[data-status]').forEach(function (el) { el.textContent = long; });
    $$('[data-state-word]').forEach(function (el) { el.textContent = word; });
    $$('[data-state-detail]').forEach(function (el) { el.textContent = detail; });
    $$('[data-status-short]').forEach(function (el) { el.textContent = short; });
    $$('[data-dot]').forEach(function (el) {
      el.classList.remove('is-open', 'is-soon', 'is-closed');
      el.classList.add('is-' + state);
    });
    var ct = $('[data-clock-text]');
    if (ct) ct.textContent = 'Ahora en San Juan: ' + DAYS[t.day] + ', ' + fmt(t.h, t.m);
    $$('.week li').forEach(function (li) { li.classList.toggle('is-today', +li.getAttribute('data-day') === t.day); });
    var hand = $('.clock__hand'), min = $('.clock__min');
    if (hand) hand.style.transform = 'rotate(' + (((t.h % 12) + t.m / 60) * 30) + 'deg)';
    if (min) min.style.transform = 'rotate(' + (t.m * 6) + 'deg)';
  }

  /* ---------- clock face ---------- */
  function buildClock() {
    var svg = $('.clock'); if (!svg) return;
    var NS = 'http://www.w3.org/2000/svg', cx = 160, cy = 160;
    function pt(deg, r) { var a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    // open window 8 -> 3 (clockwise through 12)
    var r = 110, a0 = pt(8 * 30, r), a1 = pt(15 * 30, r);
    $('.clock__arc').setAttribute('d', 'M' + a0[0].toFixed(1) + ' ' + a0[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 1 1 ' + a1[0].toFixed(1) + ' ' + a1[1].toFixed(1));
    var ticks = $('.clock__ticks'), nums = $('.clock__nums');
    for (var i = 0; i < 12; i++) {
      var p0 = pt(i * 30, 131), p1 = pt(i * 30, i % 3 === 0 ? 142 : 138);
      var l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', p0[0]); l.setAttribute('y1', p0[1]); l.setAttribute('x2', p1[0]); l.setAttribute('y2', p1[1]);
      ticks.appendChild(l);
      var n = i === 0 ? 12 : i, q = pt(i * 30, 72);
      var tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', q[0].toFixed(1)); tx.setAttribute('y', (q[1] + 8).toFixed(1)); tx.setAttribute('text-anchor', 'middle');
      if (n === 8 || n === 3) tx.style.fill = '#db4d25';
      tx.textContent = n; nums.appendChild(tx);
    }
  }

  /* ---------- reveals ---------- */
  function reveal() {
    $$('.wall .wipe').forEach(function (el, i) { el.style.setProperty('--wd', (i * 0.12) + 's'); });
    $$('.loclist .loc').forEach(function (el, i) { el.style.setProperty('--rd', (i * 0.06) + 's'); });
    $$('.toastwin__crumbs circle').forEach(function (c, i) { c.style.setProperty('--c', i); });
    var targets = $$('.reveal, .draw, .wipe, .stampw, .cold__title, .pullprint, .clock, .loc__art');
    if (isStatic || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    targets.forEach(function (el) { if (!el.closest('.hero')) io.observe(el); });
  }

  function heroIn() {
    var hero = $('.hero'); if (!hero) return;
    var go = function () { requestAnimationFrame(function () { hero.classList.add('is-in'); }); };
    if (isStatic) { hero.classList.add('is-in'); return; }
    if (document.fonts && document.fonts.ready) {
      var done = false, fire = function () { if (!done) { done = true; go(); } };
      document.fonts.ready.then(fire); setTimeout(fire, 900);
    } else go();
  }

  /* ---------- poster blade distance ---------- */
  function sizeBlade() {
    var sheet = $('.pullprint__sheet'), fig = $('.pullprint');
    if (sheet && fig) fig.style.setProperty('--blade-y', (sheet.offsetHeight - 8) + 'px');
  }

  /* ---------- the map: route draws, stops light up ---------- */
  function map() {
    var svg = $('.map'), list = $('.loclist'); if (!svg || !list) return;
    var route = $('.map__route'), stops = $$('.stop', svg);
    var marks = [0.0, 0.2, 0.56, 0.985];
    function set(p) {
      route.style.setProperty('--route', (1 - p).toFixed(4));
      stops.forEach(function (s) { var i = +s.getAttribute('data-stop') - 1; s.classList.toggle('is-on', p >= marks[i]); });
    }
    if (isStatic) { set(1); return; }
    var desktop = window.matchMedia('(min-width: 1000px)');
    var ticking = false;
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var vh = window.innerHeight, r;
        if (desktop.matches) {
          r = list.getBoundingClientRect();
          set(Math.max(0, Math.min(1, (vh * 0.62 - r.top) / (r.height - vh * 0.25))));
        } else {
          r = svg.getBoundingClientRect();
          var lr = list.getBoundingClientRect();
          // starts as the map enters, completes as the list's last row passes mid-screen
          set(Math.max(0, Math.min(1, (vh * 0.85 - r.top) / ((lr.bottom - vh * 0.5) - r.top + vh * 0.85))));
        }
      });
    }
    $$('.loclist .loc').forEach(function (li) {
      var n = li.getAttribute('data-loc'), st = $('.stop[data-stop="' + n + '"]', svg);
      if (!st) return;
      li.addEventListener('mouseenter', function () { st.classList.add('is-hover'); });
      li.addEventListener('mouseleave', function () { st.classList.remove('is-hover'); });
    });
    set(0);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* ---------- nav shadow on scroll ---------- */
  function nav() {
    var n = $('.nav'); if (!n) return;
    var f = function () { n.classList.toggle('is-scrolled', window.scrollY > 30); };
    window.addEventListener('scroll', f, { passive: true }); f();
  }

  buildClock();
  try { paintStatus(); setInterval(paintStatus, 30000); } catch (e) { /* keep static text */ }
  reveal();
  heroIn();
  map();
  nav();
  sizeBlade();
  window.addEventListener('load', sizeBlade);
  window.addEventListener('resize', sizeBlade);
})();
