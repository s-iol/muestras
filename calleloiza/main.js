/* Barbería Calle Loíza · v2 */
(function () {
  'use strict';
  var root = document.documentElement;
  var q = new URLSearchParams(location.search);
  var isStatic = root.classList.contains('static');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Live open / closed, Puerto Rico time ---------------- */
  // 0 = domingo ... 6 = sábado. [open, close] in minutes from midnight.
  // From their Instagram bio: Lun-Sáb 9:00am-5:00pm, Dom 10:00am-3:00pm (auto-reply 2026-12-17).
  var HOURS = { 0: [600, 900], 1: [540, 1020], 2: [540, 1020], 3: [540, 1020], 4: [540, 1020], 5: [540, 1020], 6: [540, 1020] };
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function prNow() {
    // ?at=2026-12-17T18:30 lets us check any moment (screenshots / QA).
    var at = q.get('at');
    if (at) {
      var m = at.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
      if (m) {
        var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
        return { day: d.getUTCDay(), min: (+m[4]) * 60 + (+m[5]) };
      }
    }
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    return { day: WD[o.weekday], min: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }

  function fmt(min) {
    var h = Math.floor(min / 60), m = min % 60, ap = h >= 12 ? 'pm' : 'am';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  }

  function status() {
    var n = prNow(), h = HOURS[n.day];
    if (n.min >= h[0] && n.min < h[1]) {
      var left = h[1] - n.min;
      if (left <= 60) return { state: 'soon', text: 'Cierra pronto', sub: 'Hoy cerramos a las ' + fmt(h[1]) + '. Todavía llegas.', short: 'Cierra a las ' + fmt(h[1]), day: n.day };
      return { state: 'open', text: 'Abierto ahora', sub: 'Llega sin cita · hoy hasta las ' + fmt(h[1]), short: 'Abierto · hasta las ' + fmt(h[1]), day: n.day };
    }
    if (n.min < h[0]) {
      return { state: 'closed', text: 'Cerrado · abre a las ' + fmt(h[0]), sub: 'Hoy ' + DAYS[n.day] + ' de ' + fmt(h[0]) + ' a ' + fmt(h[1]), short: 'Abre hoy a las ' + fmt(h[0]), day: n.day };
    }
    var nd = (n.day + 1) % 7, nh = HOURS[nd];
    return { state: 'closed', text: 'Cerrado · abre mañana a las ' + fmt(nh[0]), sub: 'Mañana ' + DAYS[nd] + ', de nuevo sin cita', short: 'Abre mañana ' + fmt(nh[0]), day: n.day };
  }

  function paint() {
    var s = status();
    document.querySelectorAll('[data-status-card], [data-status-pill]').forEach(function (el) { el.setAttribute('data-state', s.state); });
    document.querySelectorAll('[data-status-text]').forEach(function (el) { el.textContent = s.text; });
    document.querySelectorAll('[data-status-sub]').forEach(function (el) { el.textContent = s.sub; });
    document.querySelectorAll('[data-status-short]').forEach(function (el) { el.textContent = s.short; });
    document.querySelectorAll('[data-week] li').forEach(function (li) { li.classList.toggle('today', +li.getAttribute('data-day') === s.day); });
    document.querySelectorAll('.hours tr').forEach(function (tr) {
      var r = +tr.getAttribute('data-row');
      tr.classList.toggle('today', s.day === 0 ? r === 0 : r === 1);
    });
    var pole = document.querySelector('[data-pole]'), note = document.querySelector('[data-pole-note]');
    if (pole) {
      var on = s.state !== 'closed';
      pole.classList.toggle('on', on);
      pole.classList.toggle('off', !on);
      if (note) note.textContent = on ? 'El poste está girando: estamos abiertos.' : 'Poste apagado. Vuelve a girar cuando abrimos.';
    }
  }
  try { paint(); setInterval(paint, 60000); } catch (e) { /* keep the static hours text */ }

  /* ---------------- Hero letters: stagger ---------------- */
  document.querySelectorAll('.hero-word b').forEach(function (b, i) {
    b.style.animationDelay = (0.35 + i * 0.045) + 's';
  });

  /* ---------------- Nav background on scroll ---------------- */
  var nav = document.getElementById('nav');
  var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- Year roll: Est. 2015 ---------------- */
  document.querySelectorAll('[data-roll]').forEach(function (el) {
    var target = el.getAttribute('data-roll');
    target.split('').forEach(function (ch, i) {
      var col = document.createElement('span');
      col.className = 'col';
      var digit = parseInt(ch, 10);
      var spins = 10 + digit; // roll through a full round, then land on the digit
      for (var k = 0; k <= spins; k++) {
        var s = document.createElement('span');
        s.textContent = k % 10;
        col.appendChild(s);
      }
      col.style.transitionDelay = (i * 0.12) + 's';
      col.dataset.final = spins;
      el.appendChild(col);
      if (isStatic || reduced) col.style.transform = 'translateY(' + (-spins * 0.82) + 'em)';
    });
  });
  // each column is as wide as the digit it lands on, so "2015" sits tight
  function sizeRoll() {
    document.querySelectorAll('[data-roll] .col').forEach(function (col) {
      var last = col.lastChild, w = last.getBoundingClientRect().width;
      var probe = document.createElement('span');
      probe.textContent = last.textContent; probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
      col.parentNode.appendChild(probe);
      col.style.width = probe.getBoundingClientRect().width + 'px';
      probe.remove();
    });
  }
  sizeRoll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeRoll);
  function landRoll(el) {
    el.querySelectorAll('.col').forEach(function (col) {
      col.style.transform = 'translateY(' + (-col.dataset.final * 0.82) + 'em)';
    });
  }

  /* ---------------- Scroll reveals ---------------- */
  var targets = document.querySelectorAll('.rv, .fr');
  // photo wall: stagger per tile
  document.querySelectorAll('.wall .fr').forEach(function (t, i) { t.style.setProperty('--d', (i % 3) * 0.14 + 's'); });

  function reveal(el) {
    el.classList.add('in');
    var r = el.querySelector('[data-roll]') || (el.hasAttribute('data-roll') ? el : null);
    if (r) landRoll(r);
  }

  if (isStatic || reduced || !('IntersectionObserver' in window)) {
    targets.forEach(reveal);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* ---------------- Screenshot helper: report page height ---------------- */
  if (q.has('measure')) {
    var report = function () {
      var h = Math.ceil(document.documentElement.scrollHeight);
      root.setAttribute('data-h', h);
      try { parent.postMessage({ h: h }, '*'); } catch (e) {}
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(report, 300); });
  }
})();
