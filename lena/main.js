(function () {
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var isStatic = params.has('static') || !('IntersectionObserver' in window);
  root.classList.add(isStatic ? 'static' : 'js');

  /* ---------- open now (Puerto Rico time, IG hours: Lun-Sáb 9-6) ---------- */
  var OPEN = 9, CLOSE = 18;
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function prNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    return { day: wd, mins: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }
  function status() {
    var n = prNow(), d = n.day, m = n.mins;
    var openDay = d >= 1 && d <= 6;
    if (openDay && m >= OPEN * 60 && m < CLOSE * 60) {
      if (CLOSE * 60 - m <= 60) return { cls: 'soon', label: 'Cierra pronto', sub: 'hasta las 6:00 PM', day: d };
      return { cls: 'open', label: 'Abierto ahora', sub: 'hasta las 6:00 PM', day: d };
    }
    if (openDay && m < OPEN * 60) return { cls: 'closed', label: 'Cerrado', sub: 'abre hoy a las 9:00 AM', day: d };
    // after hours or Sunday: next open day
    var next = (d + 1) % 7;
    if (next === 0) next = 1;
    var when = (next === (d + 1) % 7) ? 'mañana' : 'el ' + DAYS[next];
    return { cls: 'closed', label: 'Cerrado', sub: 'abre ' + when + ' a las 9:00 AM', day: d };
  }
  function paintStatus() {
    var s = status();
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.remove('open', 'soon', 'closed');
      el.classList.add(s.cls);
      var l = el.querySelector('[data-status-label]');
      if (l) l.textContent = el.classList.contains('status-pill') ? s.label : s.label;
      var sub = el.querySelector('[data-status-sub]');
      if (sub) sub.textContent = (el.classList.contains('now') ? '· ' : '') + s.sub;
    });
    var pillSub = document.querySelector('.status-pill b');
    if (pillSub && window.innerWidth > 720) pillSub.textContent = s.label + ' · ' + s.sub;
    var row = document.querySelector('.hours tr[data-day="' + s.day + '"]');
    document.querySelectorAll('.hours tr').forEach(function (r) { r.classList.remove('today'); });
    if (row) row.classList.add('today');
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- scroll reveals ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if (!isStatic) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- elige tu estilo ---------- */
  var strip = document.querySelector('.strip');
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.strip-dots i'));
  var mobile = window.matchMedia('(max-width:720px)');
  function setActive(i) {
    panels.forEach(function (p, k) {
      p.classList.toggle('is-active', k === i);
      p.setAttribute('aria-selected', k === i ? 'true' : 'false');
    });
    dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
  }
  panels.forEach(function (p, i) {
    p.addEventListener('click', function () {
      if (mobile.matches) {
        strip.scrollTo({ left: p.offsetLeft - (strip.clientWidth - p.clientWidth) / 2, behavior: 'smooth' });
      }
      setActive(i);
    });
    p.addEventListener('mouseenter', function () { if (!mobile.matches && window.matchMedia('(hover:hover)').matches) setActive(i); });
    p.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(i); }
      if (e.key === 'ArrowRight') { panels[Math.min(i + 1, panels.length - 1)].focus(); setActive(Math.min(i + 1, panels.length - 1)); }
      if (e.key === 'ArrowLeft') { panels[Math.max(i - 1, 0)].focus(); setActive(Math.max(i - 1, 0)); }
    });
  });
  // on phones the card closest to the center grows
  var ticking = false;
  strip.addEventListener('scroll', function () {
    if (!mobile.matches || ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var c = strip.scrollLeft + strip.clientWidth / 2, best = 0, bd = 1e9;
      panels.forEach(function (p, k) {
        var d = Math.abs(p.offsetLeft + p.clientWidth / 2 - c);
        if (d < bd) { bd = d; best = k; }
      });
      setActive(best);
      ticking = false;
    });
  }, { passive: true });

  /* ---------- flip cards ---------- */
  document.querySelectorAll('.flip').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.classList.toggle('on');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });
})();
