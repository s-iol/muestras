(function () {
  var root = document.documentElement;
  var isStatic = root.classList.contains('is-static');

  /* ---------- Abierto ahora / Cerrado (hora de Puerto Rico) ---------- */
  // Martes a sábado, 9:00am a 5:00pm. Domingo (0) y lunes (1) cerrado.
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function prNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
      return { day: wd, mins: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
    } catch (e) {
      // Puerto Rico is UTC-4 all year (no DST).
      var d = new Date(Date.now() - 4 * 3600 * 1000);
      return { day: d.getUTCDay(), mins: d.getUTCHours() * 60 + d.getUTCMinutes() };
    }
  }
  function isOpenDay(d) { return d >= 2 && d <= 6; }
  function status() {
    var n = prNow(), OPEN = 9 * 60, CLOSE = 17 * 60;
    if (isOpenDay(n.day) && n.mins >= OPEN && n.mins < CLOSE) {
      var left = CLOSE - n.mins;
      return { open: true, text: 'Abierto ahora', sub: left <= 60 ? 'Cierra pronto, a las 5pm' : 'Hasta las 5pm · hoy ' + DAYS[n.day], short: 'Abierto ahora', day: n.day };
    }
    if (isOpenDay(n.day) && n.mins < OPEN) {
      return { open: false, text: 'Cerrado · abre hoy a las 9', sub: 'Hoy ' + DAYS[n.day] + ', de 9am a 5pm', short: 'Abre hoy a las 9', day: n.day };
    }
    var next = (n.day + 1) % 7, k = 1;
    while (!isOpenDay(next)) { next = (next + 1) % 7; k++; }
    var when = k === 1 ? 'mañana' : 'el ' + DAYS[next];
    return { open: false, text: 'Cerrado · abre ' + when + ' a las 9', sub: 'Martes a sábado, 9am a 5pm', short: 'Abre ' + when + ' a las 9', day: n.day };
  }
  function paintStatus() {
    var s = status();
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.toggle('is-open', s.open); el.classList.toggle('is-closed', !s.open);
      el.querySelector('b').textContent = s.text;
    });
    document.querySelectorAll('[data-status-sub]').forEach(function (el) { el.textContent = s.sub + ' · hora de PR'; });
    document.querySelectorAll('[data-status-short]').forEach(function (el) {
      el.classList.toggle('is-open', s.open); el.classList.toggle('is-closed', !s.open);
      el.querySelector('span').textContent = s.short;
    });
    document.querySelectorAll('.week li').forEach(function (li) {
      li.classList.toggle('today', +li.getAttribute('data-day') === s.day);
    });
  }
  paintStatus();
  setInterval(paintStatus, 60 * 1000);

  /* ---------- Precios: Básico / Full Groom x Small / Medium / Large ---------- */
  var MENU = {
    basico: {
      label: 'básico',
      prices: { s: ['$45', '1h30'], m: ['$55', '2h'], l: ['$65', '2h30'] },
      inc: ['Limpieza de oídos', 'Corte de uñas', 'Afeitado de underpaws', 'Corte sanitario',
            'Revisión de glándulas anales', 'Revisión de encías', 'Doble baño con acondicionador',
            'Secado a mano', 'Perfume y accesorio', 'No incluye recorte']
    },
    full: {
      label: 'Full Groom',
      prices: { s: ['$55', '2h'], m: ['$75', '2h30'], l: ['$95', '3h'] },
      inc: ['Todo lo del básico', 'Texturizado', 'Recorte según el estándar de la raza',
            'O el recorte como tú lo pidas, luego de hablarlo']
    }
  };
  var SIZE = { s: 'Small', m: 'Medium', l: 'Large' };
  var svc = 'basico', size = 'm';
  var tabs = document.querySelector('.tabs');
  var list = document.querySelector('[data-inc]');
  function renderMenu(animate) {
    var m = MENU[svc];
    tabs.setAttribute('data-on', svc);
    tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.svc === svc); });
    document.querySelectorAll('.size').forEach(function (b) {
      var p = m.prices[b.dataset.size];
      b.querySelector('[data-p]').textContent = p[0];
      b.querySelector('[data-t]').textContent = p[1];
      b.setAttribute('aria-checked', b.dataset.size === size);
    });
    var p = m.prices[size];
    document.querySelector('[data-inc-title]').textContent =
      (svc === 'basico' ? 'Qué incluye el básico' : 'Qué incluye el Full Groom') + ' · ' + SIZE[size] + ' ' + p[0] + ' · ' + p[1];
    list.innerHTML = m.inc.map(function (t, i) { return '<li style="--i:' + i + '">' + t + '</li>'; }).join('');
    list.classList.remove('anim');
    if (animate) { void list.offsetWidth; list.classList.add('anim'); }
    document.querySelector('[data-book]').textContent = 'Reservar ' + m.label + ' en Booksy';
  }
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    svc = b.dataset.svc; renderMenu(true);
  });
  document.querySelector('.sizes').addEventListener('click', function (e) {
    var b = e.target.closest('.size'); if (!b) return;
    size = b.dataset.size; renderMenu(true);
  });
  renderMenu(false);

  /* ---------- Entrance + scroll reveals ---------- */
  if (!isStatic) {
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('loaded'); }); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = en.target;
        if (t.hasAttribute('data-tub')) t.classList.add('clean');
        else t.classList.add('in');
        io.unobserve(t);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.reveal-up, .pop, .draw-bone').forEach(function (el) { io.observe(el); });
    var tub = document.querySelector('[data-tub]');
    var tubIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { tub.classList.add('clean'); tubIo.disconnect(); } });
    }, { threshold: 0.45 });
    tubIo.observe(tub);
  } else {
    root.classList.add('loaded');
  }

  /* page height, read by the screenshot script */
  window.addEventListener('load', function () {
    setTimeout(function () { root.setAttribute('data-h', Math.ceil(document.documentElement.scrollHeight)); }, 300);
  });
})();
