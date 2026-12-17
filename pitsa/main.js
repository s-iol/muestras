/* Pítsa Artesanal · sample site */
(function () {
  var root = document.documentElement;
  var STATIC = root.classList.contains('static');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- live status, Puerto Rico time. Flyer hours: Mon–Fri 11:00–15:00 ---------- */
  function prNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var h = parseInt(o.hour, 10) % 24;
    return { day: days[o.weekday], mins: h * 60 + parseInt(o.minute, 10) };
  }
  function status() {
    var n = prNow(), wk = n.day >= 1 && n.day <= 5, OPEN = 11 * 60, CLOSE = 15 * 60;
    if (wk && n.mins >= OPEN && n.mins < CLOSE) {
      if (CLOSE - n.mins <= 30) return { s: 'soon', title: 'Cierra pronto', sub: 'Cerramos a las 3:00 pm', short: 'Cierra a las 3 pm' };
      return { s: 'open', title: 'Abierto ahora', sub: 'Hasta las 3:00 pm · confirma en Instagram', short: 'Abierto · hasta 3 pm' };
    }
    if (wk && n.mins < OPEN) return { s: 'closed', title: 'Abre hoy a las 11:00 am', sub: 'Lunes a viernes · 11:00 am – 3:00 pm', short: 'Abre hoy 11 am' };
    if (n.day >= 1 && n.day <= 4) return { s: 'closed', title: 'Cerrado · abre mañana', sub: 'Mañana desde las 11:00 am · lunes a viernes', short: 'Abre mañana 11 am' };
    return { s: 'closed', title: 'Cerrado · abre el lunes', sub: 'Lunes a viernes · 11:00 am – 3:00 pm', short: 'Abre el lunes 11 am' };
  }
  function paintStatus() {
    var st = status(), day = prNow().day;
    $$('[data-status-title]').forEach(function (el) { el.textContent = st.title; });
    $$('[data-status-sub]').forEach(function (el) { el.textContent = st.sub; });
    $$('.status-line, [data-status-short]').forEach(function (el) { el.setAttribute('data-state', st.s); });
    var sh = $('[data-status-short]');
    if (sh) { sh.setAttribute('data-state', st.s); sh.querySelector('span').textContent = st.short; }
    $$('[data-week] li').forEach(function (li) { li.classList.toggle('today', +li.getAttribute('data-d') === day); });
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- the pie: four quarters, one per thing they make ---------- */
  var pie = $('[data-pie]'), quarters = [], pieRot;
  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function pt(r, deg) { var a = deg * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; }
  var R = 100, BIS = function (k) { return -45 + k * 90; };
  if (pie) {
    el('circle', { cx: 0, cy: 0, r: 114, fill: 'none', stroke: '#0B4A3A', 'stroke-width': 2, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round', opacity: .55 }, pie);
    pieRot = el('g', {}, pie);
    var labels = ['01', '02', '03', '04'];
    for (var k = 0; k < 4; k++) {
      var a0 = BIS(k) - 45, a1 = BIS(k) + 45;
      var g = el('g', { 'class': 'q' }, pieRot);
      var p0 = pt(R, a0), p1 = pt(R, a1), c0 = pt(84, a0 + 2), c1 = pt(84, a1 - 2);
      el('path', { 'class': 'q-base', d: 'M0 0 L' + p0 + ' A' + R + ' ' + R + ' 0 0 1 ' + p1 + ' Z' }, g);
      el('path', { 'class': 'q-crust', d: 'M' + c0 + ' A84 84 0 0 1 ' + c1 }, g);
      [[76, 16, 7.5], [75, 73, 6.5], [27, 20, 5], [86, 45, 0]].forEach(function (d) {
        if (!d[2]) return; var c = pt(d[0], a0 + d[1]);
        el('circle', { 'class': 'q-pep', cx: c[0].toFixed(1), cy: c[1].toFixed(1), r: d[2] }, g);
      });
      var lp = pt(52, BIS(k));
      var lg = el('g', { transform: 'translate(' + lp + ')' }, g);
      var lt = el('text', { 'class': 'q-num', x: 0, y: 0 }, lg);
      lt.textContent = labels[k];
      quarters.push({ g: g, label: lg, lp: lp });
    }
  }
  var items = $$('.mi'), countEl = $('[data-pie-n]'), lastActive = -1;
  function renderPie(p, explodeAll) {
    if (!pie) return;
    var desktop = window.innerWidth >= 980;
    var target = desktop ? 0 : 90;
    var rot = target + 45 - p * 90;
    pieRot.setAttribute('transform', 'rotate(' + rot.toFixed(2) + ')');
    var active = Math.round(p);
    quarters.forEach(function (q, k) {
      var d = explodeAll ? .55 : Math.max(0, 1 - Math.abs(p - k) * 1.6);
      d = d * d * (3 - 2 * d);
      var o = pt(4 + 16 * d, BIS(k));
      q.g.setAttribute('transform', 'translate(' + o[0].toFixed(2) + ' ' + o[1].toFixed(2) + ')');
      q.label.setAttribute('transform', 'translate(' + q.lp[0].toFixed(1) + ' ' + q.lp[1].toFixed(1) + ') rotate(' + (-rot).toFixed(2) + ')');
      q.g.classList.toggle('on', k === active);
    });
    if (active !== lastActive) {
      lastActive = active;
      items.forEach(function (it, k) { it.classList.toggle('on', k === active); });
      if (countEl) countEl.textContent = '0' + (active + 1);
    }
  }
  function pieProgress() {
    if (!items.length) return 0;
    var vh = window.innerHeight, line;
    if (window.innerWidth >= 980) line = vh * .5;
    else {
      var sb = $('.pie-sticky').getBoundingClientRect().bottom;
      line = sb + (vh - sb) * .55;
    }
    var cs = items.map(function (it) { var r = it.getBoundingClientRect(); return r.top + r.height / 2; });
    if (line <= cs[0]) return 0;
    for (var i = 0; i < cs.length - 1; i++) {
      if (line < cs[i + 1]) return i + (line - cs[i]) / (cs[i + 1] - cs[i]);
    }
    return cs.length - 1;
  }

  /* ---------- static mode (screenshots / reduced motion): everything shown, no scroll links ---------- */
  if (STATIC) {
    $$('.rv, .rv-photo, .statement').forEach(function (e) { e.classList.add('in'); });
    $('.bar') && $('.bar').classList.add('show');
    renderPie(0, true);
    items.forEach(function (it) { it.classList.add('on'); });
    items.forEach(function (it, k) { if (k) it.classList.add('quiet'); });
    return;
  }

  /* ---------- entrance ---------- */
  var started = false;
  function start() {
    if (started) return; started = true;
    requestAnimationFrame(function () { root.classList.add('in-hero'); });
    setTimeout(function () { root.classList.add('scrolling'); }, 2300);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  setTimeout(start, 900);

  /* ---------- reveals ---------- */
  $$('.statement .w').forEach(function (w, i) { w.style.transitionDelay = (i * 0.045) + 's'; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .05 });
    $$('.rv, .rv-photo, .statement').forEach(function (e) { io.observe(e); });
  } else {
    $$('.rv, .rv-photo, .statement').forEach(function (e) { e.classList.add('in'); });
  }

  /* ---------- scroll-linked motion ---------- */
  var slice = $('.wm-slice'), lvs = $$('.lv'), bar = $('.bar'), hero = $('.hero');
  var drive = $('[data-drive] .ev-truck-in'), driveSec = $('[data-drive]');
  var nav = $('.nav'), lights = $$('.intro, .menu, .eventos, .foot');
  var factors = lvs.map(function (_, i) { return [.18, -.12, .25, -.2, .1, .3, -.16, .22][i % 8]; });
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    if (y < vh * 1.2) {
      if (slice) slice.style.transform = 'rotate(' + (y * .22).toFixed(1) + 'deg)';
      lvs.forEach(function (l, i) { l.style.setProperty('--py', (y * factors[i]).toFixed(1) + 'px'); });
    }
    if (bar) bar.classList.toggle('show', y > hero.offsetHeight * .45);
    var navL = false, barL = false;
    lights.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.top <= 40 && r.bottom > 40) navL = true;
      if (r.top <= vh - 40 && r.bottom > vh - 40) barL = true;
    });
    nav.classList.toggle('on-light', navL);
    if (bar) bar.classList.toggle('on-light', barL);
    renderPie(pieProgress());
    if (drive) {
      var r = driveSec.getBoundingClientRect();
      var t = clamp((vh - r.top) / (vh * .85), 0, 1);
      var e = 1 - Math.pow(1 - t, 3);
      var dx = (1 - e) * Math.min(window.innerWidth * .7, 900);
      var tilt = Math.sin(e * Math.PI) * (t < 1 ? -1.4 : 0);
      drive.style.setProperty('--drive', dx.toFixed(1) + 'px');
      drive.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();
})();
