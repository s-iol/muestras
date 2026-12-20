/* JVegaStylist · interactions (vanilla, no libraries) */
(function () {
  'use strict';
  var root = document.documentElement;
  var STATIC = root.classList.contains('static');
  var IG_DM = 'https://ig.me/m/jvegastylist';

  /* ---------- hero intro: starts once the fonts are in ---------- */
  function go() { root.classList.add('go'); }
  if (STATIC) { go(); }
  else if (document.fonts && document.fonts.ready) {
    var started = false;
    var start = function () { if (!started) { started = true; requestAnimationFrame(go); } };
    document.fonts.ready.then(start);
    setTimeout(start, 900);
  } else { go(); }

  /* ---------- live status in Puerto Rico time (AST, no DST) ---------- */
  var OPEN_DAYS = [2, 3, 4, 5, 6]; // martes a sábado
  var OPEN = 10 * 60, CLOSE = 20 * 60;
  var DAY = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function prNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[o.weekday];
    var h = parseInt(o.hour, 10) % 24, m = parseInt(o.minute, 10);
    return { day: wd, min: h * 60 + m };
  }
  function fmt(min) {
    var h = Math.floor(min / 60), m = min % 60;
    var ap = h >= 12 ? 'pm' : 'am';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  }
  function status() {
    var n = prNow();
    var openToday = OPEN_DAYS.indexOf(n.day) > -1;
    if (openToday && n.min >= OPEN && n.min < CLOSE) {
      return { open: true, long: 'Abierto ahora · cierra a las 8:00 pm', short: 'Abierto · hasta 8 pm', tiny: 'Abierto', state: 'Abierto', n: n };
    }
    if (openToday && n.min < OPEN) {
      return { open: false, long: 'Cerrado · abre hoy a las 10:00 am', short: 'Cerrado · abre 10 am', tiny: 'Abre 10 am', state: 'Cerrado', n: n };
    }
    var d = n.day, k = 0;
    do { d = (d + 1) % 7; k++; } while (OPEN_DAYS.indexOf(d) === -1);
    var when = k === 1 ? 'mañana' : 'el ' + DAY[d];
    var shortWhen = k === 1 ? 'mañana' : DAY[d];
    return { open: false, long: 'Cerrado · abre ' + when + ' a las 10:00 am', short: 'Cerrado · abre ' + shortWhen, tiny: k === 1 ? 'Abre mañana' : 'Abre ' + DAY[d], state: 'Cerrado', n: n };
  }
  function paintStatus() {
    var s = status();
    document.querySelectorAll('[data-status]').forEach(function (el) { el.textContent = s.long; });
    document.querySelectorAll('[data-status-short]').forEach(function (el) { el.textContent = s.short; });
    document.querySelectorAll('[data-status-tiny]').forEach(function (el) { el.textContent = s.tiny; });
    document.querySelectorAll('[data-dot]').forEach(function (el) {
      el.classList.toggle('open', s.open); el.classList.toggle('closed', !s.open);
    });
    var st = document.querySelector('[data-state]'); if (st) st.textContent = s.state;
    var ck = document.querySelector('[data-clock]'); if (ck) ck.textContent = 'Son las ' + fmt(s.n.min);
    document.querySelectorAll('[data-week] li').forEach(function (li) {
      li.classList.toggle('today', parseInt(li.getAttribute('data-d'), 10) === s.n.day);
    });
    var hand = document.querySelector('[data-hand]');
    if (hand) hand.style.transform = 'rotate(' + (s.n.min / 1440 * 360) + 'deg)';
  }

  /* ---------- 24 h dial: ticks + the open arc (10 am – 8 pm) ---------- */
  (function buildDial() {
    var g = document.querySelector('[data-ticks]'); if (!g) return;
    var ns = 'http://www.w3.org/2000/svg', cx = 200, cy = 200;
    for (var i = 0; i < 96; i++) {
      var a = i / 96 * Math.PI * 2 - Math.PI / 2;
      var major = i % 4 === 0;
      var r1 = major ? 160 : 166, r2 = 172;
      var l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', cx + Math.cos(a) * r1); l.setAttribute('y1', cy + Math.sin(a) * r1);
      l.setAttribute('x2', cx + Math.cos(a) * r2); l.setAttribute('y2', cy + Math.sin(a) * r2);
      l.setAttribute('stroke', major ? 'rgba(244,241,235,.5)' : 'rgba(244,241,235,.18)');
      l.setAttribute('stroke-width', major ? 2 : 1);
      g.appendChild(l);
    }
    var arc = document.querySelector('[data-open-arc]');
    var r = 146;
    function pt(min) { var a = min / 1440 * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    var p1 = pt(OPEN), p2 = pt(CLOSE);
    arc.setAttribute('d', 'M' + p1[0] + ' ' + p1[1] + ' A' + r + ' ' + r + ' 0 0 1 ' + p2[0] + ' ' + p2[1]);
  })();

  paintStatus();
  setInterval(paintStatus, 30000);

  /* ---------- scroll reveals with stagger ---------- */
  var rvs = document.querySelectorAll('.rv');
  if (STATIC || !('IntersectionObserver' in window)) {
    rvs.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rvs.forEach(function (el) { io.observe(el); });
  }

  /* ---------- the sign turns on ---------- */
  var hogar = document.querySelector('[data-hogar]');
  function countUp(el) {
    var to = parseInt(el.getAttribute('data-count'), 10), t0 = null;
    el.textContent = '0';
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1600);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (hogar) {
    if (STATIC || !('IntersectionObserver' in window)) { hogar.classList.add('on'); }
    else {
      var hio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            hogar.classList.add('on');
            var n = hogar.querySelector('[data-count]');
            if (n) setTimeout(function () { countUp(n); }, 500);
            hio.disconnect();
          }
        });
      }, { threshold: 0.4 });
      hio.observe(hogar);
    }
  }

  /* ---------- nav background on scroll ---------- */
  var nav = document.querySelector('.nav');

  /* ---------- swatch ring sways with scroll speed; parallax ---------- */
  var ring = document.querySelector('.ring');
  var pars = Array.prototype.slice.call(document.querySelectorAll('[data-par]'));
  var lastY = window.scrollY, vel = 0, sway = 0, swayV = 0, ticking = false, raf = null;
  var desktop = window.matchMedia('(min-width: 761px)');

  function frame() {
    raf = null;
    var y = window.scrollY;
    var dy = y - lastY; lastY = y;
    vel = dy;
    if (nav) nav.classList.toggle('scrolled', y > 40);
    // spring: strands get pushed by scroll, then settle
    swayV += (-vel * 0.06 - sway) * 0.08;
    swayV *= 0.86;
    sway += swayV;
    sway = Math.max(-14, Math.min(14, sway));
    if (ring) ring.style.setProperty('--sway', sway.toFixed(2) + 'deg');
    if (desktop.matches) {
      var vh = window.innerHeight;
      pars.forEach(function (img) {
        var r = img.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var c = (r.top + r.height / 2 - vh / 2);
        img.style.transform = 'translate3d(0,' + (c * parseFloat(img.getAttribute('data-par'))).toFixed(1) + 'px,0)';
      });
    }
    if (Math.abs(swayV) > 0.01 || Math.abs(sway) > 0.01 || dy !== 0) raf = requestAnimationFrame(frame);
  }
  if (!STATIC) {
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(frame); }, { passive: true });
    frame();
  }

  /* ---------- look hover lifts its strand on the ring ---------- */
  var map = { ceniza: 'ceniza', bronde: 'bronde', cobrizo: 'cobrizo', castano: 'castano' };
  document.querySelectorAll('[data-look]').forEach(function (card) {
    var sw = document.querySelector('[data-sw="' + map[card.getAttribute('data-look')] + '"]');
    if (!sw) return;
    card.addEventListener('mouseenter', function () { sw.classList.add('lift'); });
    card.addEventListener('mouseleave', function () { sw.classList.remove('lift'); });
  });

  /* ---------- mobile lookbook progress ---------- */
  var looks = document.querySelector('[data-looks]'), bar = document.querySelector('[data-looks-bar]');
  if (looks && bar) {
    var upd = function () {
      var max = looks.scrollWidth - looks.clientWidth;
      var p = max > 0 ? looks.scrollLeft / max : 0;
      bar.style.transform = 'translateX(' + (p * 300) + '%)';
    };
    looks.addEventListener('scroll', upd, { passive: true });
    upd();
  }

  /* ---------- DM composer ---------- */
  var msgEl = document.querySelector('[data-msg]');
  function lower(s) { return s === 'Corte de caballero' ? 'un corte de caballero' : s.toLowerCase(); }
  function joinEs(a) {
    if (a.length <= 1) return a.join('');
    return a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
  }
  function compose() {
    var svc = Array.prototype.map.call(document.querySelectorAll('[data-group="svc"] .pk.on'), function (b) { return lower(b.textContent.trim()); });
    var day = document.querySelector('[data-group="day"] .pk.on');
    var txt = '¡Hola! Quiero una cita';
    if (svc.length) txt += ' para ' + joinEs(svc);
    txt += '.';
    txt += day ? ' ¿Tienen espacio el ' + day.textContent.trim().toLowerCase() + '?' : ' ¿Qué días tienen disponibles?';
    if (msgEl) {
      msgEl.classList.add('swap');
      setTimeout(function () { msgEl.textContent = txt; msgEl.classList.remove('swap'); }, 120);
    }
    return txt;
  }
  document.querySelectorAll('.chips').forEach(function (grp) {
    var single = grp.hasAttribute('data-single');
    grp.addEventListener('click', function (e) {
      var b = e.target.closest('.pk'); if (!b) return;
      if (single) {
        var was = b.classList.contains('on');
        grp.querySelectorAll('.pk').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
        if (!was) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }
      } else {
        b.classList.toggle('on');
        b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false');
      }
      compose();
    });
  });
  var send = document.querySelector('[data-send]'), help = document.querySelector('[data-help]');
  if (send) send.addEventListener('click', function () {
    var txt = msgEl ? msgEl.textContent : '';
    var open = function () { window.open(IG_DM, '_blank', 'noopener'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        if (help) help.textContent = 'Mensaje copiado. Pégalo en el DM y envíalo.';
        open();
      }, open);
    } else { open(); }
  });
})();
