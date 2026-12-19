/* House of Color Hair Studio · sample v2 */
(function () {
  'use strict';
  var root = document.documentElement;
  var STATIC = root.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- color families (their own IG highlight names) ---------- */
  var SWATCHES = [
    { key: 'rubio',       name: 'Rubio',       img: 'img/rubio-balayage.jpg', alt: 'Rubio balayage largo y liso, de espalda',
      desc: 'Rubio con raíz suave, liso y con brillo.',            acc: '#d2b27a', ink: '#8a6526', lite: '#e3c78f', on: '#151214' },
    { key: 'money-piece', name: 'Money Piece', img: 'img/caramelo.jpg',       alt: 'Pelo caramelo en capas, de espalda',
      desc: 'Caramelo en capas, con la luz donde más se ve.',      acc: '#b8743b', ink: '#8f5222', lite: '#dc9a5c', on: '#ffffff' },
    { key: 'chocolate',   name: 'Chocolate',   img: 'img/chocolate.jpg',      alt: 'Pelo chocolate oscuro, largo y liso',
      desc: 'Chocolate oscuro, largo, con brillo de espejo.',      acc: '#5a3426', ink: '#5a3426', lite: '#c99377', on: '#ffffff' },
    { key: 'rojo',        name: 'Rojo',        img: 'img/rojo-bob.jpg',       alt: 'Bob borgoña de perfil',
      desc: 'Borgoña en bob, con movimiento.',                     acc: '#8e2c45', ink: '#8e2c45', lite: '#e5809a', on: '#ffffff' },
    { key: 'violeta',     name: 'Violeta',     img: 'img/violeta.jpg',        alt: 'Clienta con pelo largo violeta',
      desc: 'Violeta largo, con mechas que prenden con la luz.',   acc: '#6b2f8a', ink: '#6b2f8a', lite: '#c69ae0', on: '#ffffff' },
    { key: 'arena',       name: 'Arena',       img: 'img/arena-studio.jpg',   alt: 'Rubio arena largo y liso, con pinturas del studio al fondo',
      desc: 'Rubio arena, frío y largo. Detrás, las pinturas del studio.', acc: '#cfc4b0', ink: '#776b55', lite: '#ddd3c1', on: '#151214' },
    { key: 'cobre',       name: 'Cobre',       img: 'img/cobre.jpg',          alt: 'Pelo cobre largo y liso',
      desc: 'Cobre intenso, de la raíz a las puntas.',             acc: '#b8532a', ink: '#a3461f', lite: '#ee8c5e', on: '#ffffff' },
    { key: 'fantasia',    name: 'Fantasía',    img: 'img/fantasia-rosa.jpg',  alt: 'Clienta mayor con pelo rosa lila y espejuelos',
      desc: 'Rosa lila. Aquí el color no tiene edad.',             acc: '#e4a6c6', ink: '#a2457a', lite: '#f0bcd6', on: '#151214' }
  ];
  var START = 6; // Cobre: the hero already shows Violeta

  function setAccent(s) {
    root.style.setProperty('--acc', s.acc);
    root.style.setProperty('--acc-ink', s.ink);
    root.style.setProperty('--acc-lite', s.lite);
    root.style.setProperty('--acc-on', s.on);
  }

  /* ---------- build fan deck + stage ---------- */
  var fan = document.getElementById('fan');
  var stage = document.getElementById('stage');
  var stageName = document.getElementById('stageName');
  var pickNo = document.getElementById('pickNo');
  var pickDesc = document.getElementById('pickDesc');
  var imgs = {};
  var chips = [];
  var current = START;

  if (fan && stage) {
    stage.innerHTML = '';
    SWATCHES.forEach(function (s, i) {
      var im = new Image();
      im.className = 'stage__img' + (i === START ? ' is-on' : '');
      im.src = s.img; im.alt = s.alt;
      if (i !== START) im.loading = 'lazy';
      stage.appendChild(im);
      imgs[i] = im;

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (i === START ? ' is-on' : '');
      b.style.setProperty('--i', i);
      b.setAttribute('aria-pressed', i === START ? 'true' : 'false');
      b.setAttribute('aria-label', s.name);
      b.innerHTML = '<img src="img/sw-' + s.key + '.jpg" alt="" loading="lazy"><span class="chip__tab"><small>' +
        String(i + 1).padStart(2, '0') + '</small>' + s.name + '</span>';
      b.addEventListener('click', function () { pick(i, true); });
      fan.appendChild(b);
      chips.push(b);
    });

    fan.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var n = (current + (e.key === 'ArrowRight' ? 1 : -1) + SWATCHES.length) % SWATCHES.length;
      pick(n, true); chips[n].focus();
    });
  }

  function pick(i, user) {
    if (i === current) return;
    var s = SWATCHES[i];
    Object.keys(imgs).forEach(function (k) { imgs[k].classList.remove('was-on'); });
    imgs[current].classList.remove('is-on');
    imgs[current].classList.add('was-on');
    // force the wipe to restart
    void imgs[i].offsetWidth;
    imgs[i].classList.add('is-on');
    chips.forEach(function (c, n) {
      c.classList.toggle('is-on', n === i);
      c.setAttribute('aria-pressed', n === i ? 'true' : 'false');
    });
    var span = stageName.querySelector('span');
    stageName.classList.add('is-swap');
    span.textContent = s.name;
    void span.offsetWidth;
    stageName.classList.remove('is-swap');
    pickNo.textContent = 'Nº ' + String(i + 1).padStart(2, '0');
    pickDesc.textContent = s.desc;
    setAccent(s);
    current = i;
    if (user) stopAuto();
  }

  /* gentle auto-advance while the deck is on screen, until someone taps */
  var auto = null;
  function startAuto() {
    if (auto || reduce || STATIC || userTouched) return;
    auto = setInterval(function () { pick((current + 1) % SWATCHES.length, false); }, 3800);
  }
  var userTouched = false;
  function stopAuto() { userTouched = true; clearInterval(auto); auto = null; }
  function pauseAuto() { clearInterval(auto); auto = null; }

  /* ---------- scroll reveals ---------- */
  var revealEls = [].slice.call(document.querySelectorAll('.reveal'));
  // stagger siblings
  var groups = new Map();
  revealEls.forEach(function (el) {
    var p = el.parentElement;
    var n = groups.get(p) || 0;
    el.style.setProperty('--sd', Math.min(n * 0.07, 0.6) + 's');
    groups.set(p, n + 1);
  });

  if (STATIC || reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
    if (fan) { fan.classList.add('is-open'); if (STATIC) setAccent(SWATCHES[current]); }
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });

    if (fan) {
      var fio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            if (!fan.classList.contains('is-open')) setAccent(SWATCHES[current]);
            fan.classList.add('is-open');
            setTimeout(startAuto, 2400);
          } else { pauseAuto(); }
        });
      }, { threshold: 0.35 });
      fio.observe(fan);
    }
    // safety net: anything still hidden after 4s near the viewport gets shown
    setTimeout(function () {
      revealEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < innerHeight * 1.2) el.classList.add('is-in');
      });
    }, 4000);
  }

  /* ---------- nav + sticky bar ---------- */
  var nav = document.getElementById('nav');
  var bar = document.getElementById('bar');
  var hero = document.querySelector('.hero');
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 30);
    bar.classList.add('is-on');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- hover photo on color services (desktop) ---------- */
  var peek = document.getElementById('peek');
  if (peek && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var pimg = peek.querySelector('img');
    var px = 0, py = 0, tx = 0, ty = 0, raf = null;
    function loop() {
      px += (tx - px) * 0.18; py += (ty - py) * 0.18;
      peek.style.transform = 'translate3d(' + (px + 28) + 'px,' + (py - 150) + 'px,0) rotate(' + ((tx - px) * 0.04) + 'deg)';
      raf = Math.abs(tx - px) + Math.abs(ty - py) > 0.3 ? requestAnimationFrame(loop) : null;
    }
    document.querySelectorAll('.row[data-img]').forEach(function (row) {
      row.addEventListener('mouseenter', function (e) {
        pimg.src = row.getAttribute('data-img');
        if (!peek.classList.contains('is-on')) { px = tx = e.clientX; py = ty = e.clientY; }
        peek.classList.add('is-on');
        if (!raf) raf = requestAnimationFrame(loop);
      });
      row.addEventListener('mousemove', function (e) {
        tx = e.clientX; ty = e.clientY;
        if (!raf) raf = requestAnimationFrame(loop);
      });
      row.addEventListener('mouseleave', function () { peek.classList.remove('is-on'); });
    });
  }

  /* ---------- live open / closed (Puerto Rico time) ---------- */
  // Martes a sábado 9:00 am – 6:00 pm. Domingo y lunes cerrado.
  var OPEN = 9 * 60, CLOSE = 18 * 60;
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function isWorkday(d) { return d >= 2 && d <= 6; }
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
  function status() {
    var n = prNow();
    if (isWorkday(n.day) && n.min >= OPEN && n.min < CLOSE) {
      if (CLOSE - n.min <= 60) return { cls: 'is-soon', txt: 'Cierra pronto · a las 6:00 pm', day: n.day };
      return { cls: 'is-open', txt: 'Abierto ahora · hasta las 6:00 pm', day: n.day };
    }
    if (isWorkday(n.day) && n.min < OPEN) return { cls: 'is-closed', txt: 'Cerrado · abre hoy a las 9:00 am', day: n.day };
    for (var k = 1; k <= 7; k++) {
      var d = (n.day + k) % 7;
      if (isWorkday(d)) {
        return { cls: 'is-closed', txt: 'Cerrado · abre ' + (k === 1 ? 'mañana' : 'el ' + DAYS[d]) + ' a las 9:00 am', day: n.day };
      }
    }
  }
  function paintStatus() {
    var s = status();
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.remove('is-open', 'is-soon', 'is-closed');
      el.classList.add(s.cls);
      var t = el.querySelector('.status__txt');
      if (t) t.textContent = el.classList.contains('status--sm') ? s.txt.split(' · ')[0] : s.txt;
    });
    document.querySelectorAll('#hours li').forEach(function (li) {
      li.classList.toggle('is-today', +li.getAttribute('data-day') === s.day);
    });
  }
  paintStatus();
  setInterval(paintStatus, 60000);
})();
