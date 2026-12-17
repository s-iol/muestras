/* Bakery Box sample · vanilla JS, transform/opacity only */
(function () {
  var doc = document.documentElement;
  var isStatic = doc.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var calm = isStatic || reduce;

  /* ---------- live open / closed, Puerto Rico time ---------- */
  // 0 = domingo ... 6 = sábado; minutes from midnight
  var HOURS = { 2: [480, 960], 3: [480, 960], 4: [480, 960], 5: [480, 960], 6: [540, 960] };
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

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
    var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }
  function status() {
    var n = prNow(), t = HOURS[n.day];
    if (t && n.min >= t[0] && n.min < t[1]) {
      var left = t[1] - n.min;
      return {
        state: left <= 60 ? 'soon' : 'open',
        main: left <= 60 ? 'Cierra pronto · a las ' + fmt(t[1]) : 'Abierto ahora',
        short: left <= 60 ? 'Cierra a las ' + fmt(t[1]).replace(':00', '') : 'Abierto · hasta las ' + fmt(t[1]).replace(':00', ''),
        sub: 'Hoy hasta las ' + fmt(t[1]) + ' · Mousse, café y brunch'
      };
    }
    // find next opening
    for (var i = 0; i < 8; i++) {
      var d = (n.day + i) % 7, h = HOURS[d];
      if (!h) continue;
      if (i === 0 && n.min >= h[0]) continue;
      var when = i === 0 ? 'hoy' : i === 1 ? 'mañana' : 'el ' + DAYS[d];
      return {
        state: 'closed',
        main: 'Cerrado · abre ' + when + ' a las ' + fmt(h[0]),
        short: 'Cerrado · abre ' + when + ' ' + fmt(h[0]).replace(':00', ''),
        sub: 'Martes a viernes 8:00 am – 4:00 pm · Sábado 9:00 am – 4:00 pm'
      };
    }
  }
  function paintStatus() {
    var s = status(); if (!s) return;
    document.querySelectorAll('[data-status]').forEach(function (el) { el.textContent = s.main; });
    document.querySelectorAll('[data-status-short]').forEach(function (el) { el.textContent = s.short; });
    document.querySelectorAll('[data-status-sub]').forEach(function (el) { el.textContent = s.sub; });
    document.querySelectorAll('[data-dot]').forEach(function (el) { el.className = 'dot ' + s.state; });
    var today = prNow().day;
    document.querySelectorAll('.hours tr').forEach(function (tr) {
      tr.classList.toggle('today', tr.getAttribute('data-days').split(',').indexOf(String(today)) > -1);
    });
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  if (isStatic) document.querySelectorAll("img[loading=lazy]").forEach(function (i) { i.loading = "eager"; });

  /* ---------- lids on photo boxes ---------- */
  document.querySelectorAll('.pbox').forEach(function (b) {
    var l = document.createElement('span');
    l.className = 'lid'; l.setAttribute('aria-hidden', 'true');
    b.appendChild(l);
  });

  /* ---------- reveals with stagger ---------- */
  var groups = new Map();
  document.querySelectorAll('.rv, .pbox').forEach(function (el) {
    var parent = el.closest('.rv-group, section, .hero') || document.body;
    var arr = groups.get(parent) || [];
    arr.push(el); groups.set(parent, arr);
  });
  groups.forEach(function (arr) {
    arr.forEach(function (el, i) {
      if (!el.closest('.hero')) el.style.setProperty('--d', Math.min(i % 6, 5) * 0.08 + 's');
    });
  });

  function show(el) { el.classList.add(el.classList.contains('pbox') ? 'open' : 'in'); }

  if (calm || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.rv, .pbox').forEach(show);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    document.querySelectorAll('.rv, .pbox').forEach(function (el) {
      if (!el.closest('.hero')) io.observe(el);
    });
    // horizontal-rail boxes on phones: observe within the rail too
    var rail = document.querySelector('[data-rail]');
    if (rail) {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io2.unobserve(e.target); } });
      }, { root: rail, threshold: 0.2 });
      rail.querySelectorAll('.pbox').forEach(function (el) { io2.observe(el); });
    }
  }

  /* ---------- hero entrance ---------- */
  var heroBits = document.querySelectorAll('.hero .rv');
  var lines = document.querySelectorAll('.hero .ln > span');
  var base = calm ? 0 : 1.55;
  lines.forEach(function (s, i) { s.style.setProperty('--d', (base + i * 0.12) + 's'); });
  heroBits.forEach(function (el, i) { el.style.setProperty('--d', (base + 0.25 + i * 0.12) + 's'); });
  function start() {
    doc.classList.add('loaded');
    heroBits.forEach(show);
  }
  if (calm) start();
  else {
    var img = document.querySelector('.box--hero img');
    var go = function () { requestAnimationFrame(function () { requestAnimationFrame(start); }); };
    if (img.complete) go(); else { img.addEventListener('load', go); setTimeout(start, 1800); }
  }

  /* ---------- scroll-driven: parallax, pinned horizontal temporada, nav, bar ---------- */
  var nav = document.querySelector('.nav');
  var bar = document.querySelector('.actionbar');
  var hero = document.querySelector('.hero');
  var para = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var season = document.querySelector('[data-hscroll]');
  var track = document.querySelector('[data-track]');
  var pinOn = false, travel = 0;
  var darks = [].slice.call(document.querySelectorAll('.season, .foot, .marquee'));

  function layoutPin() {
    var want = !calm && window.innerWidth >= 1000;
    if (!season) return;
    season.classList.toggle('pinned', want);
    pinOn = want;
    if (!want) { season.style.height = ''; track.style.transform = ''; return; }
    travel = Math.max(0, track.scrollWidth - window.innerWidth);
    season.style.height = (window.innerHeight + travel) + 'px';
  }

  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    if (nav) {
      nav.classList.toggle('scrolled', y > 40);
      var overDark = darks.some(function (s) { var r = s.getBoundingClientRect(); return r.top < 50 && r.bottom > 50; });
      nav.classList.toggle('on-dark', overDark);
    }
    if (bar && hero) bar.classList.toggle('show', y > hero.offsetHeight * 0.55);
    if (!calm) {
      para.forEach(function (img) {
        var r = img.parentNode.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var c = (r.top + r.height / 2 - vh / 2);
        img.style.transform = 'translate3d(0,' + (-c * parseFloat(img.dataset.parallax)).toFixed(1) + 'px,0)';
      });
    }
    if (pinOn) {
      var top = season.getBoundingClientRect().top;
      var p = Math.min(1, Math.max(0, -top / (travel || 1)));
      track.style.transform = 'translate3d(' + (-p * travel).toFixed(1) + 'px,0,0)';
      if (p > 0) track.querySelectorAll('.pbox:not(.open)').forEach(function (b) {
        if (b.getBoundingClientRect().left < window.innerWidth * 0.92) show(b);
      });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { layoutPin(); onScroll(); });
  window.addEventListener('load', function () { layoutPin(); onScroll(); });
  layoutPin(); frame();
  window.addEventListener("load", function () { doc.setAttribute("data-h", document.documentElement.scrollHeight); });

  /* ---------- vitrina display case: hover/focus a dish to see it ---------- */
  var cap = document.querySelector("[data-case-cap]");
  var caseImgs = document.querySelectorAll("[data-case]");
  function showCase(src, name) {
    caseImgs.forEach(function (i) { i.classList.toggle("on", i.getAttribute("data-case") === src); });
    if (cap) cap.textContent = name;
  }
  document.querySelectorAll(".dish[data-peek]").forEach(function (d) {
    d.setAttribute("tabindex", "0");
    var name = d.querySelector(".dish-name").textContent;
    ["mouseenter", "focus", "click"].forEach(function (ev) {
      d.addEventListener(ev, function () { showCase(d.dataset.peek, name); });
    });
  });
})();
