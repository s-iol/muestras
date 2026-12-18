(function () {
  'use strict';
  var root = document.documentElement;
  var isStatic = root.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- stable viewport unit ---------- */
  function setVh() { root.style.setProperty('--vh', (window.innerHeight / 100) + 'px'); }
  setVh();
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    // ignore mobile URL-bar height jitter; only react to real resizes
    if (!isStatic && window.innerWidth !== lastW) { lastW = window.innerWidth; setVh(); }
    sizeAperture(); updateStage();
  });

  /* ---------- open / closed, Puerto Rico time ---------- */
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var SLOTS = [[8 * 60, 12 * 60], [13 * 60, 17 * 60]]; // Tue-Sat
  function isOpenDay(d) { return d >= 2 && d <= 6; }
  function prNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    var h = parseInt(o.hour, 10) % 24;
    return { day: day, min: h * 60 + parseInt(o.minute, 10) };
  }
  function fmt(m) {
    var h = Math.floor(m / 60), mm = m % 60;
    var ap = h >= 12 ? 'pm' : 'am';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }
  function status() {
    var n = prNow();
    if (isOpenDay(n.day)) {
      if (n.min >= SLOTS[0][0] && n.min < SLOTS[0][1]) return { c: 'open', s: 'Abierto ahora', l: 'Abierto ahora · hasta las 12:00 pm' };
      if (n.min >= SLOTS[1][0] && n.min < SLOTS[1][1]) return { c: 'open', s: 'Abierto ahora', l: 'Abierto ahora · hasta las 5:00 pm' };
      if (n.min >= SLOTS[0][1] && n.min < SLOTS[1][0]) return { c: 'lunch', s: 'Almuerzo · vuelve 1 pm', l: 'Almuerzo · vuelve a la 1:00 pm' };
      if (n.min < SLOTS[0][0]) return { c: 'closed', s: 'Cerrado · abre 8 am', l: 'Cerrado · abre hoy a las 8:00 am' };
    }
    // find next open day
    for (var i = 1; i <= 7; i++) {
      var d = (n.day + i) % 7;
      if (isOpenDay(d)) {
        var when = i === 1 ? 'mañana' : 'el ' + DAYS[d];
        return { c: 'closed', s: 'Cerrado · abre ' + (i === 1 ? 'mañana' : DAYS[d].slice(0, 3) + '.'), l: 'Cerrado · abre ' + when + ' a las ' + fmt(SLOTS[0][0]) };
      }
    }
  }
  function paintStatus() {
    var st = status(), n = prNow();
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.remove('open', 'closed', 'lunch');
      el.classList.add(st.c);
      var s = el.querySelector('[data-status-short]'); if (s) s.textContent = st.s;
      var l = el.querySelector('[data-status-long]'); if (l) l.textContent = st.l;
    });
    document.querySelectorAll('.hours tr').forEach(function (tr) {
      var d = +tr.getAttribute('data-day');
      tr.classList.toggle('today', d === n.day);
      tr.classList.toggle('off', !isOpenDay(d));
    });
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- hero mirror: fade close-ups ---------- */
  var caps = ['Side-part con skin fade y barba', 'Taper clásico con barba', 'Low fade, flequillo texturizado', 'Slick-back con low taper', 'Comb-over con fade'];
  var imgs = document.querySelectorAll('.m-img');
  var capEl = document.querySelector('[data-cap]');
  var numEl = document.querySelector('.mc-n');
  var cur = 0;
  if (!isStatic && !reduce && imgs.length > 1) {
    setInterval(function () {
      imgs.forEach(function (im) { im.classList.remove('was'); });
      var old = imgs[cur];
      old.classList.add('was');
      old.classList.remove('is-on');
      cur = (cur + 1) % imgs.length;
      imgs[cur].classList.add('is-on');
      setTimeout(function () { old.classList.remove('was'); }, 1400);
      capEl.style.opacity = 0;
      setTimeout(function () {
        capEl.textContent = caps[cur];
        numEl.textContent = '0' + (cur + 1);
        capEl.style.opacity = 1;
      }, 450);
    }, 3800);
  }

  /* ---------- nav glass on scroll + mobile bar ---------- */
  var nav = document.querySelector('.nav');
  var bar = document.querySelector('.bar');
  function onScrollUI() {
    var y = window.scrollY;
    nav.classList.toggle('scrolled', y > 30 || isStatic);
    if (bar) bar.classList.toggle('show', y > 120 || isStatic);
  }
  onScrollUI();
  // the bar shows from the start on phones after the hero entrance
  setTimeout(function () { if (bar) bar.classList.add('show'); }, 1600);

  /* ---------- scroll reveals with stagger ---------- */
  var rv = Array.prototype.slice.call(document.querySelectorAll('[data-rv]'));
  // stagger siblings inside the same parent
  var groups = new Map();
  rv.forEach(function (el) {
    var p = el.parentElement;
    var i = groups.get(p) || 0;
    el.style.setProperty('--d', Math.min(i * 0.08, 0.5) + 's');
    groups.set(p, i + 1);
  });
  var plat = document.querySelector('.plat');
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    rv.forEach(function (el) { el.classList.add('in'); });
    if (plat) plat.classList.add('in');
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
    if (plat) io.observe(plat);
  }

  /* ---------- signature: the mirror opens on scroll ---------- */
  var stage = document.querySelector('.stage');
  var pin = document.querySelector('.stage-pin');
  var mask = document.querySelector('.aperture-mask');
  var ring = document.querySelector('.aperture-ring');
  var photo = mask && mask.querySelector('img');
  var cap = document.querySelector('.stage-cap');
  var D = 0;
  function sizeAperture() {
    var w = pin.clientWidth, h = pin.clientHeight;
    D = Math.ceil(Math.sqrt(w * w + h * h)) + 4; // the circle's diameter that covers the screen
    pin.style.setProperty('--D', D + 'px');
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function setStage(p) {
    var mobile = window.innerWidth <= 860;
    var w = pin.clientWidth, h = pin.clientHeight;
    var e = ease(p);
    var s0 = (mobile ? 0.62 * w : 0.42 * h) / D; // start size of the small mirror
    var s = s0 + (1 - s0) * e;
    var x0 = mobile ? 0 : w * 0.2, y0 = mobile ? h * 0.2 : 0;
    var x = x0 * (1 - e), y = y0 * (1 - e);
    var t = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + s + ')';
    mask.style.transform = t;
    ring.style.transform = t;
    ring.style.borderWidth = (1.5 / s) + 'px';
    ring.style.opacity = String(1 - Math.max(0, (e - .75) * 4));
    photo.style.transform = 'scale(' + (1 / s) + ') translate3d(' + (-x) + 'px,' + (-y) + 'px,0)';
    pin.style.setProperty('--scrim', String(Math.min(1, e * 1.6)));
    cap.style.opacity = String(Math.max(0, (e - .8) * 5));
  }
  function updateStage() {
    if (!stage) return;
    if (reduce) { setStage(1); return; }
    if (isStatic) { setStage(0.5); return; }
    var r = stage.getBoundingClientRect();
    nav.classList.toggle('dark', r.top <= 40 && r.bottom > 40);
    var total = r.height - window.innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / (total || 1)));
    setStage(p);
  }
  if (stage) { sizeAperture(); updateStage(); }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScrollUI(); updateStage(); });
  }, { passive: true });

  /* ---------- menu: round preview follows the cursor ---------- */
  var thumb = document.querySelector('.thumb');
  if (thumb && window.matchMedia('(hover:hover) and (pointer:fine)').matches && !reduce) {
    var timg = thumb.querySelector('img');
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, active = false;
    function loop() {
      cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
      thumb.style.transform = 'translate3d(' + (cx + 28) + 'px,' + (cy - 95) + 'px,0) scale(' + (active ? 1 : .6) + ')';
      if (Math.abs(tx - cx) > .3 || Math.abs(ty - cy) > .3) raf = requestAnimationFrame(loop); else raf = 0;
    }
    document.querySelectorAll('.item[data-thumb]').forEach(function (it) {
      var pre = new Image(); pre.src = it.getAttribute('data-thumb');
      it.addEventListener('mouseenter', function (ev) {
        timg.src = it.getAttribute('data-thumb');
        if (!active) { cx = ev.clientX; cy = ev.clientY; }
        active = true; thumb.classList.add('on');
      });
      it.addEventListener('mouseleave', function () { active = false; thumb.classList.remove('on'); });
      it.addEventListener('mousemove', function (ev) {
        tx = ev.clientX; ty = ev.clientY;
        if (!raf) raf = requestAnimationFrame(loop);
      });
    });
  }

  if (isStatic) root.setAttribute('data-h', String(document.documentElement.scrollHeight));
})();
