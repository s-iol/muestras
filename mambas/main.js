(function () {
  'use strict';
  var root = document.documentElement;
  var STATIC = root.classList.contains('static');

  /* ---------- neon ignition order (hero sign) ---------- */
  var order = [0.35, 0.55, 0.7, 0.95, 1.1, 1.25, 1.5, 1.62, 1.8, 1.92, 2.05];
  document.querySelectorAll('.hero .sign .ch').forEach(function (el, i) {
    el.style.setProperty('--d', (order[i] || 1) + 's');
  });

  /* ---------- Puerto Rico time ---------- */
  function prNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric',
      hour12: false, year: 'numeric', month: 'numeric', day: 'numeric'
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var h = parseInt(o.hour, 10) % 24;
    return { day: days[o.weekday], mins: h * 60 + parseInt(o.minute, 10), y: +o.year, m: +o.month, d: +o.day };
  }
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fmt(h) {
    var ap = h >= 12 ? 'pm' : 'am';
    var hh = h % 12 || 12;
    return hh + ':00 ' + ap;
  }

  // [open hour, close hour] per weekday (0 = domingo)
  var TRUJILLO = { 2: [17, 21], 3: [11, 21], 4: [11, 21], 5: [11, 21], 6: [11, 21] };
  var HATOREY_KNOWN = { 2: [17, 21] }; // Taco Tuesday; other nights: see Instagram

  function trujilloStatus(now) {
    var t = TRUJILLO[now.day];
    if (t && now.mins >= t[0] * 60 && now.mins < t[1] * 60) {
      var left = t[1] * 60 - now.mins;
      if (left <= 60) return { cls: 'is-soon', text: 'Cierra pronto · ' + fmt(t[1]), short: 'Cierra pronto' };
      return { cls: 'is-open', text: 'Abierto · cierra ' + fmt(t[1]), short: 'Abierto ahora' };
    }
    for (var k = 0; k < 8; k++) {
      var day = (now.day + k) % 7;
      var s = TRUJILLO[day];
      if (!s) continue;
      if (k === 0 && now.mins >= s[0] * 60) continue;
      var when = k === 0 ? 'hoy' : k === 1 ? 'mañana' : 'el ' + DAYS[day];
      return { cls: 'is-closed', text: 'Cerrado · abre ' + when + ' ' + fmt(s[0]), short: 'Cerrado' };
    }
    return { cls: 'is-closed', text: 'Cerrado', short: 'Cerrado' };
  }
  function hatoReyStatus(now) {
    var t = HATOREY_KNOWN[now.day];
    if (t && now.mins >= t[0] * 60 && now.mins < t[1] * 60) {
      return { cls: 'is-open', text: 'Abierto · Taco Tuesday hasta las 9' };
    }
    return { cls: 'is-night', text: 'De noche · horario en IG' };
  }

  var now = prNow();
  var st = { trujillo: trujilloStatus(now), hatorey: hatoReyStatus(now) };

  document.querySelectorAll('[data-status]').forEach(function (el) {
    var key = el.getAttribute('data-status');
    var s = key === 'trujillo-short' ? st.trujillo : st[key];
    if (!s) return;
    el.classList.add(s.cls);
    var span = el.querySelector('span');
    if (key === 'trujillo-short') {
      el.setAttribute('title', 'Trujillo Alto: ' + s.text);
      el.insertAdjacentText('beforeend', ' · ' + s.short);
    } else if (span) span.textContent = s.text;
  });
  document.querySelectorAll('[data-status-text]').forEach(function (el) {
    el.textContent = st[el.getAttribute('data-status-text')].text;
  });

  // highlight today's row in hours lists
  document.querySelectorAll('.hours li[data-days]').forEach(function (li) {
    var days = li.getAttribute('data-days').split(',').map(Number);
    if (days.indexOf(now.day) > -1) li.classList.add('is-today');
  });

  /* ---------- Taco Tuesday countdown ---------- */
  (function () {
    var big = document.querySelector('[data-taco-big]');
    var small = document.querySelector('[data-taco-small]');
    var short = document.querySelector('[data-taco-short]');
    var diff = (2 - now.day + 7) % 7;
    if (diff === 0 && now.mins >= 21 * 60) diff = 7;
    var date = new Date(Date.UTC(now.y, now.m - 1, now.d + diff));
    var label = 'martes ' + date.getUTCDate() + ' de ' + MONTHS[date.getUTCMonth()];
    if (diff === 0) {
      var live = now.mins >= 17 * 60;
      big.textContent = live ? 'Ahora mismo' : 'Hoy';
      small.textContent = live ? 'Hasta las 9:00 pm en los dos locales' : 'De 5:00 a 9:00 pm en los dos locales';
      if (short) short.textContent = live ? 'Taco Tuesday: ahora, hasta las 9 pm' : 'Taco Tuesday: hoy, 5 a 9 pm';
    } else {
      big.textContent = diff === 1 ? 'Mañana' : 'En ' + diff + ' días';
      small.textContent = label.charAt(0).toUpperCase() + label.slice(1) + ' · 5:00 a 9:00 pm';
      if (short) short.textContent = 'Próximo Taco Tuesday: ' + label;
    }
  })();

  /* ---------- footer sign: lit only when Trujillo Alto is open ---------- */
  (function () {
    var sign = document.querySelector('[data-footer-sign]');
    var line = document.querySelector('[data-footer-line]');
    var t = st.trujillo;
    if (t.cls === 'is-open' || t.cls === 'is-soon') {
      sign.classList.add('is-lit');
      line.textContent = 'El letrero está prendido. Trujillo Alto: ' + t.text.toLowerCase() + '.';
    } else {
      line.textContent = 'Se apagó el letrero. Trujillo Alto ' + t.text.replace('Cerrado · ', '') + '.';
    }
  })();

  /* ---------- nav background on scroll ---------- */
  var nav = document.querySelector('.nav');
  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile sheet ---------- */
  var sheet = document.querySelector('[data-sheet]');
  document.querySelectorAll('[data-open-sheet]').forEach(function (b) {
    b.addEventListener('click', function () { sheet.hidden = false; });
  });
  document.querySelectorAll('[data-close-sheet]').forEach(function (b) {
    b.addEventListener('click', function () { sheet.hidden = true; });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sheet.hidden = true; });

  /* ---------- menu frame swap ---------- */
  var dishes = Array.prototype.slice.call(document.querySelectorAll('.dish'));
  var frames = document.querySelectorAll('.frame img');
  function setDish(i) {
    dishes.forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
    frames.forEach(function (f, k) { f.classList.toggle('is-on', k === i); });
  }
  dishes.forEach(function (d, i) {
    d.addEventListener('mouseenter', function () { setDish(i); });
    d.addEventListener('focusin', function () { setDish(i); });
  });
  setDish(0);

  if (STATIC) document.querySelectorAll('img[loading=lazy]').forEach(function (i) { i.loading = 'eager'; });

  if (STATIC || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
    document.querySelectorAll('.ep').forEach(function (el) { el.classList.add('is-lit'); });
    return;
  }

  /* ---------- reveals with stagger ---------- */
  var io = new IntersectionObserver(function (entries) {
    var batch = entries.filter(function (e) { return e.isIntersecting; });
    batch.forEach(function (e, i) {
      e.target.style.setProperty('--sd', (i * 0.09) + 's');
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

  /* ---------- episodes light up ---------- */
  var epio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-lit'); epio.unobserve(e.target); }
    });
  }, { threshold: 0.35 });
  document.querySelectorAll('.ep').forEach(function (el) { epio.observe(el); });

  /* ---------- menu: active dish follows scroll on desktop ---------- */
  if (matchMedia('(min-width:1000px)').matches) {
    var mio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) setDish(dishes.indexOf(e.target));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    dishes.forEach(function (d) { mio.observe(d); });
  }
})();
