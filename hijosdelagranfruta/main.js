/* Hijos de la Gran Fruta: wall tiles, shuffles and the "11" that assembles on scroll */
(function () {
  var html = document.documentElement;
  var STATIC = html.classList.contains('static');
  var REDUCED = html.classList.contains('reduced');
  var CALM = STATIC || REDUCED;
  var COLORS = ['var(--g)', 'var(--y)', 'var(--o)', 'var(--r)', 'var(--p)', 'var(--b)'];

  // seeded random so every render looks the same (and screenshots are stable)
  var seed = 11;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  /* in static (screenshot) mode load every image up front */
  if (STATIC) document.querySelectorAll("img[loading=lazy]").forEach(function (i) { i.loading = "eager"; });

  /* ---------- reveals ---------- */
  var rv = document.querySelectorAll('.rv');
  if (!CALM && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- shuffling strips of wall squares ---------- */
  var strips = [].slice.call(document.querySelectorAll('[data-strip]'));
  strips.forEach(function (s) {
    var n = 40;
    for (var i = 0; i < n; i++) {
      var t = document.createElement('span');
      t.style.background = (i % 4 === 3) ? 'var(--tile)' : COLORS[Math.floor(rnd() * COLORS.length)];
      s.appendChild(t);
    }
  });
  function shuffleStrip(s) {
    var kids = [].slice.call(s.children);
    var vw = window.innerWidth;
    var first = new Map();
    var visible = [];
    kids.forEach(function (k, i) {
      var x = k.getBoundingClientRect().left;
      first.set(k, x);
      if (x > -60 && x < vw) visible.push(k);
    });
    if (visible.length < 2) return;
    function swap(a, b) {
      var t = document.createElement("span");
      s.replaceChild(t, a); s.replaceChild(a, b); s.replaceChild(b, t);
    }
    for (var i = 0; i < 6; i++) {
      var a = visible[Math.floor(Math.random() * visible.length)];
      var b = visible[Math.floor(Math.random() * visible.length)];
      if (a !== b) swap(a, b);
    }
    // FLIP: jump each tile back to where it was, then let it hop to its new slot
    var moved = [];
    visible.forEach(function (k) {
      var dx = first.get(k) - k.getBoundingClientRect().left;
      if (Math.abs(dx) > 1) {
        k.style.transition = "none";
        k.style.transform = "translate(" + dx.toFixed(1) + "px," + (dx > 0 ? -14 : 14) + "px)";
        moved.push(k);
      }
    });
    s.offsetWidth;
    moved.forEach(function (k) { k.style.transition = ""; k.style.transform = ""; });
  }

  /* ---------- the "11" built from wall squares ---------- */
  var ONE = [
    "..XX.",
    ".XXX.",
    "XXXX.",
    "..XX.",
    "..XX.",
    "..XX.",
    ".XXXX"
  ];
  var eleven = document.querySelector('[data-eleven]');
  var pieces = [];
  if (eleven) {
    var palette = ['var(--g)', 'var(--y)', 'var(--o)', 'var(--r)', 'var(--p)', 'var(--b)', 'var(--ink)'];
    for (var r = 0; r < 7; r++) {
      for (var c = 0; c < 11; c++) {
        var cell = document.createElement('i');
        if (c === 5) { cell.className = 'sp'; eleven.appendChild(cell); continue; }
        var col = c < 5 ? c : c - 6;
        if (ONE[r][col] === 'X') {
          cell.className = 'on';
          cell.style.background = palette[Math.floor(rnd() * palette.length)];
          var ang = rnd() * Math.PI * 2, dist = 220 + rnd() * 380;
          pieces.push({
            el: cell,
            dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist * 0.7 - 120,
            rot: (rnd() - 0.5) * 220,
            delay: (6 - r) * 0.045 + rnd() * 0.12
          });
        }
        eleven.appendChild(cell);
      }
    }
  }
  function placeEleven(p) {
    for (var i = 0; i < pieces.length; i++) {
      var k = pieces[i];
      var q = Math.min(1, Math.max(0, (p - k.delay) / 0.55));
      var e = 1 - Math.pow(1 - q, 3);
      var inv = 1 - e;
      k.el.style.transform = inv < 0.001 ? '' :
        'translate(' + (k.dx * inv).toFixed(1) + 'px,' + (k.dy * inv).toFixed(1) + 'px) rotate(' + (k.rot * inv).toFixed(1) + 'deg) scale(' + (0.4 + 0.6 * e).toFixed(3) + ')';
      k.el.style.opacity = Math.min(1, q * 2.5).toFixed(3);
    }
  }

  /* ---------- scroll loop ---------- */
  var photo = document.querySelector('.photo-block');
  var hero = document.querySelector('.hero');
  var onceSec = document.getElementById('once');
  var lastShuffleY = window.scrollY;
  var ticking = false;

  function frame() {
    ticking = false;
    var vh = window.innerHeight, y = window.scrollY;
    if (photo && hero) {
      var s = Math.min(1, Math.max(0, y / (hero.offsetHeight * 0.9)));
      photo.style.setProperty('--s', s.toFixed(3));
    }
    if (eleven) {
      var rect = eleven.getBoundingClientRect();
      var p = (vh * 0.98 - rect.top) / (vh * 0.62);
      placeEleven(Math.min(1, Math.max(0, p)));
    }
    if (Math.abs(y - lastShuffleY) > 150) {
      lastShuffleY = y;
      strips.forEach(function (s) {
        var r = s.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) shuffleStrip(s);
      });
    }
  }

  if (CALM) {
    placeEleven(1);
  } else {
    frame();
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(frame); }
    }, { passive: true });
    window.addEventListener('resize', frame);
    // a gentle idle shuffle so the wall feels alive even when nobody scrolls
    setInterval(function () {
      strips.forEach(function (s) {
        var r = s.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) shuffleStrip(s);
      });
    }, 3200);
  }

  /* ---------- gift card tilt ---------- */
  var card = document.querySelector('[data-tilt]');
  if (card && !CALM && window.matchMedia('(hover: hover)').matches) {
    var stage = card.closest('.blk') || card;
    stage.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / r.width;
      var y = (e.clientY - (r.top + r.height / 2)) / r.height;
      x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
      card.style.transform = 'rotate(-3deg) rotateY(' + (x * 16).toFixed(1) + 'deg) rotateX(' + (-y * 14).toFixed(1) + 'deg) translateZ(0)';
    });
    stage.addEventListener('pointerleave', function () { card.style.transform = ''; });
  }
})();
