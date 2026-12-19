/* Xio's NailBar sample site */
(function () {
  'use strict';
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var STATIC = root.classList.contains('static');
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero entrance ---------- */
  function start() { root.classList.add('loaded'); }
  if (STATIC) start();
  else if (document.readyState === 'complete') requestAnimationFrame(start);
  else window.addEventListener('load', function () { requestAnimationFrame(start); });
  setTimeout(start, 1800); // never stay hidden if an image is slow

  /* ---------- open now / citas esta noche (America/Puerto_Rico) ---------- */
  // Booksy hours: lun, mar, jue, vie 6:30 PM - 10:00 PM. 0 = domingo.
  var OPEN = { 1: true, 2: true, 4: true, 5: true };
  var START = 18 * 60 + 30, END = 22 * 60;
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function prNow() {
    var d = params.get('at') ? new Date(params.get('at')) : new Date();
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(d);
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    return { day: wd, min: (+o.hour % 24) * 60 + (+o.minute) };
  }

  function nextNight(day) {
    for (var i = 1; i <= 7; i++) {
      var d = (day + i) % 7;
      if (OPEN[d]) return i === 1 ? 'mañana' : 'el ' + DAYS[d];
    }
  }

  function status() {
    var n = prNow();
    var main, sub, cls;
    if (OPEN[n.day] && n.min < START) {
      main = 'Citas esta noche';
      sub = 'Hoy de 6:30 a 10:00 PM';
      cls = 'is-tonight';
    } else if (OPEN[n.day] && n.min < END) {
      main = 'En horario de citas';
      sub = 'Citas hasta las 10:00 PM';
      cls = 'is-open';
    } else {
      main = OPEN[n.day] ? 'Por hoy terminó' : 'Hoy no hay citas';
      sub = 'Próxima noche: ' + nextNight(n.day) + ' a las 6:30 PM';
      cls = 'is-closed';
    }
    document.querySelectorAll('[data-status-main]').forEach(function (el) {
      el.textContent = main;
      var host = el.closest('.status, .hor-status');
      if (host) { host.classList.remove('is-open', 'is-tonight', 'is-closed'); host.classList.add(cls); }
    });
    document.querySelectorAll('[data-status-sub]').forEach(function (el) {
      el.textContent = sub;
    });
    document.querySelectorAll('.hours tr').forEach(function (tr) {
      tr.classList.toggle('today', +tr.dataset.day === n.day);
    });
  }
  status();
  setInterval(status, 60000);

  /* ---------- length picker (signature) ---------- */
  var LEVELS = [
    { name: 'Natural Look', full: '$40', ret: '$30' },
    { name: 'Medida #1', full: '$45', ret: '$35' },
    { name: 'Medida #2', full: '$50', ret: '$40' },
    { name: 'Medida #3', full: '$55', ret: '$45' },
    { name: 'Medida #4', full: '$60', ret: '$50' },
    { name: 'Medida #5', full: '$65', ret: '$55' },
    { name: 'Medida #6', full: '$70', ret: '$60' },
    { name: 'Medida #7', full: 'desde $75', ret: 'desde $65' }
  ];
  var STEP = 25;           // svg units of extension per medida
  var BASE = 206;          // where the natural free edge ends (just past the fingertip)
  function extFor(i) { return i === 0 ? 8 : 8 + i * STEP; }

  // nail outline: cuticle at y=300, sides taper as it grows, soft rounded tip
  function nailPath(ext) {
    var T = BASE - ext;
    var half = 37 - Math.min(ext, 190) * 0.085;          // half width at the tip
    var r = Math.min(40, 16 + ext * 0.14);               // tip roundness
    var L = 100 - half, R = 100 + half;
    return 'M62 300' +
      ' C58 268 ' + L + ' ' + (T + r + 34) + ' ' + L + ' ' + (T + r) +
      ' C' + L + ' ' + (T + r * 0.25) + ' ' + (100 - half * 0.45) + ' ' + T + ' 100 ' + T +
      ' C' + (100 + half * 0.45) + ' ' + T + ' ' + R + ' ' + (T + r * 0.25) + ' ' + R + ' ' + (T + r) +
      ' C' + R + ' ' + (T + r + 34) + ' 142 268 138 300' +
      ' Q100 334 62 300Z';
  }
  function glossPath(ext) {
    var T = BASE - ext;
    var top = T + 20;
    return 'M74 288 C70 258 72 ' + (top + 28) + ' 78 ' + top + ' C81 ' + (top + 24) + ' 80 262 78 288Z';
  }

  var nailEl = document.getElementById('nailPath');
  var glossEl = document.getElementById('glossPath');
  var lengths = document.getElementById('lengths');
  var range = document.getElementById('lenRange');
  var nameEl = document.querySelector('[data-medida-name]');
  var fullEl = document.querySelector('[data-full]');
  var retEl = document.querySelector('[data-ret]');
  var ruler = document.querySelector('.ruler');

  if (nailEl && lengths) {
    var current = 3, shownExt = extFor(3), anim = null;

    // ruler ticks for each medida
    var ns = 'http://www.w3.org/2000/svg';
    LEVELS.forEach(function (lv, i) {
      var y = BASE - extFor(i);
      var ln = document.createElementNS(ns, 'line');
      ln.setAttribute('x1', 172); ln.setAttribute('x2', i === 0 ? 182 : 186);
      ln.setAttribute('y1', y); ln.setAttribute('y2', y);
      ruler.appendChild(ln);
      var tx = document.createElementNS(ns, 'text');
      tx.setAttribute('x', 192); tx.setAttribute('y', y + 3.5);
      tx.textContent = i === 0 ? 'N' : '#' + i;
      ruler.appendChild(tx);
    });

    // small silhouettes row
    LEVELS.forEach(function (lv, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'len';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', lv.name + ': full set ' + lv.full + ', retoque ' + lv.ret);
      b.dataset.i = i;
      b.innerHTML = '<svg viewBox="50 16 100 324" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="' + nailPath(extFor(i)) + '"/></svg><span>' + (i === 0 ? 'Natural' : '#' + i) + '</span>';
      b.addEventListener('click', function () { select(i, true); });
      lengths.appendChild(b);
    });

    lengths.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); select(Math.min(7, current + 1), true, true); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); select(Math.max(0, current - 1), true, true); }
    });
    range.addEventListener('input', function () { select(+range.value, true); });

    function draw(ext) {
      nailEl.setAttribute('d', nailPath(ext));
      glossEl.setAttribute('d', glossPath(ext));
    }

    function roll(el, val, animate) {
      if (el.dataset.v === val) return;
      el.dataset.v = val;
      var html = '<small>' + (val.indexOf('desde') === 0 ? 'desde' : '&nbsp;') + '</small>' + val.replace('desde ', '');
      if (!animate || REDUCED) { el.innerHTML = html; return; }
      el.classList.add('out');
      setTimeout(function () {
        el.innerHTML = html;
        el.classList.remove('out'); el.classList.add('in');
        void el.offsetWidth;
        el.classList.remove('in');
      }, 200);
    }

    function select(i, animate, focus) {
      current = i;
      range.value = i;
      var lv = LEVELS[i];
      nameEl.textContent = lv.name;
      roll(fullEl, lv.full, animate);
      roll(retEl, lv.ret, animate);
      lengths.querySelectorAll('.len').forEach(function (b, k) {
        b.setAttribute('aria-checked', k === i ? 'true' : 'false');
        b.tabIndex = k === i ? 0 : -1;
        if (k === i && focus) b.focus();
      });
      ruler.querySelectorAll('line').forEach(function (l, k) { l.classList.toggle('on', k === i); });

      var target = extFor(i);
      if (!animate || REDUCED) { shownExt = target; draw(target); return; }
      cancelAnimationFrame(anim);
      var from = shownExt, t0 = performance.now(), dur = 700;
      (function tick(t) {
        var p = Math.min(1, (t - t0) / dur);
        var e = 1 - Math.pow(1 - p, 4);
        shownExt = from + (target - from) * e;
        draw(shownExt);
        if (p < 1) anim = requestAnimationFrame(tick);
      })(t0);
    }
    select(3, false);

    // signature intro: the nail grows from Natural to #3 the first time it is seen
    if (!STATIC && !REDUCED && 'IntersectionObserver' in window) {
      select(0, false);
      var played = false;
      new IntersectionObserver(function (ents, obs) {
        ents.forEach(function (en) {
          if (en.isIntersecting && !played) {
            played = true; obs.disconnect();
            setTimeout(function () { select(3, true); }, 500);
          }
        });
      }, { threshold: 0.5 }).observe(document.getElementById('picker'));
    }
  }

  /* ---------- scroll reveals with stagger ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (STATIC || REDUCED || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
    if (STATIC) document.querySelectorAll('img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
  } else {
    var io = new IntersectionObserver(function (ents) {
      var batch = ents.filter(function (e) { return e.isIntersecting; });
      batch.forEach(function (en, k) {
        en.target.style.transitionDelay = (k * 0.09) + 's';
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- slow parallax (transform only) ---------- */
  if (!STATIC && !REDUCED) {
    var items = [].slice.call(document.querySelectorAll('[data-parallax]'));
    var cols = [].slice.call(document.querySelectorAll('[data-parallax-col]'));
    var colSpeed = [0.0, -0.07, 0.035];
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      items.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var mid = r.top + r.height / 2 - vh / 2;
        el.style.transform = 'translate3d(0,' + (mid * -parseFloat(el.dataset.parallax)).toFixed(1) + 'px,0)';
      });
      if (window.innerWidth >= 720) {
        cols.forEach(function (c) {
          var r = c.parentElement.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) return;
          var s = colSpeed[+c.dataset.parallaxCol] || 0;
          c.style.transform = 'translate3d(0,' + ((r.top - vh / 2) * s).toFixed(1) + 'px,0)';
        });
      } else cols.forEach(function (c) { c.style.transform = ''; });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
})();
