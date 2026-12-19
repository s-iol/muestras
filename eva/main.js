(function () {
  var root = document.documentElement;
  var isStatic = root.classList.contains('static');
  if (isStatic) document.querySelectorAll('img[loading=lazy]').forEach(function (i) { i.loading = 'eager'; });

  /* ---------- Open now, Puerto Rico time (hours from Booksy) ---------- */
  // minutes from midnight; 0 = domingo
  var HOURS = {
    0: null, 1: null,
    2: [960, 1215], 3: [960, 1215], 4: [960, 1335], 5: [960, 1215],
    6: null
  };
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function fmt(min) {
    var h = Math.floor(min / 60), m = min % 60, ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  }

  function prNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Puerto_Rico', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    var h = parseInt(o.hour, 10) % 24;
    return { day: d, min: h * 60 + parseInt(o.minute, 10) };
  }

  function status() {
    var n = prNow(), today = HOURS[n.day];
    if (today && n.min >= today[0] && n.min < today[1]) {
      return { open: true, text: 'Abierta ahora · hasta las ' + fmt(today[1]) };
    }
    if (today && n.min < today[0]) {
      return { open: false, text: 'Cerrada · abre hoy a las ' + fmt(today[0]) };
    }
    for (var i = 1; i <= 7; i++) {
      var d = (n.day + i) % 7;
      if (HOURS[d]) {
        var when = i === 1 ? 'mañana' : 'el ' + DAYS[d];
        return { open: false, text: 'Cerrada · abre ' + when + ' a las ' + fmt(HOURS[d][0]) };
      }
    }
    return { open: false, text: 'Horario en Booksy' };
  }

  function paintStatus() {
    var s = status();
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.toggle('open', s.open);
      el.classList.toggle('closed', !s.open);
      el.querySelector('.status-text').textContent = s.text;
    });
    var day = prNow().day;
    document.querySelectorAll('#week li').forEach(function (li) {
      var d = +li.getAttribute('data-d');
      li.classList.toggle('today', d === day);
      li.classList.toggle('off', !HOURS[d]);
    });
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- Press-on picker: set + size -> message ---------- */
  var chosenSet = null, chosenSize = 'S';
  var msg = document.getElementById('msg');
  var swatches = document.querySelectorAll('.swatch');
  var chips = document.querySelectorAll('.chip');

  function writeMsg() {
    var what = chosenSet ? 'el set ' + chosenSet : 'tus sets press-on';
    var size = chosenSize === '?' ? '. No sé mi talla, ¿cómo la sé?' : ' en talla ' + chosenSize + '.';
    msg.textContent = 'Hola Eva, me interesa' + (chosenSet ? ' ' : 'n ') + what + size + ' ¿Qué precio tiene' + (chosenSet ? '' : 'n') + '?';
    msg.classList.remove('pop'); void msg.offsetWidth; msg.classList.add('pop');
  }

  swatches.forEach(function (b) {
    b.addEventListener('click', function () {
      var was = b.getAttribute('aria-pressed') === 'true';
      swatches.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', was ? 'false' : 'true');
      chosenSet = was ? null : b.getAttribute('data-set');
      var mark = b.querySelector('.size-chip').textContent.trim();
      if (!was && mark !== '?') setSize(mark);
      else writeMsg();
    });
  });

  function setSize(sz) {
    chosenSize = sz;
    chips.forEach(function (c) { c.setAttribute('aria-checked', c.getAttribute('data-size') === sz ? 'true' : 'false'); });
    writeMsg();
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () { setSize(c.getAttribute('data-size')); });
  });

  var copy = document.getElementById('copy');
  copy.addEventListener('click', function () {
    var t = msg.textContent;
    var done = function () { copy.textContent = '¡Copiado!'; setTimeout(function () { copy.textContent = 'Copiar mensaje'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, done); else done();
  });

  /* ---------- Rail arrows ---------- */
  var rail = document.getElementById('rail');
  document.querySelectorAll('.arrow').forEach(function (a) {
    a.addEventListener('click', function () {
      rail.scrollBy({ left: +a.getAttribute('data-dir') * 302 * 2, behavior: 'smooth' });
    });
  });

  /* ---------- Reveals ---------- */
  var reveals = document.querySelectorAll('.reveal');
  var railWrap = document.querySelector('.rail');
  if (isStatic || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
    railWrap.classList.add('in', 'drawn');
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        if (el === railWrap) {
          el.classList.add('in');
          setTimeout(function () { el.classList.add('drawn'); }, 350);
        } else {
          // stagger siblings that enter together
          var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); });
          el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 80 + 'ms';
          el.classList.add('in');
        }
        io.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
    io.observe(railWrap);
  }

  /* ---------- Sticky bar (mobile) ---------- */
  var bar = document.getElementById('bar');
  function onScroll() {
    bar.classList.toggle('show', isStatic || window.scrollY > 380);
    // safety net: anything already scrolled past gets revealed (fast flings can skip the observer)
    document.querySelectorAll('.reveal:not(.in)').forEach(function (el) { if (el.getBoundingClientRect().top < 0) el.classList.add('in'); });
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
})();
