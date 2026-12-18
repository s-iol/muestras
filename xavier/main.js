(function () {
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var isStatic = root.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Screenshot helper: ?vh=900 pins the hero height so full-page captures keep the first-screen layout.
  var vh = params.get('vh');
  if (vh) root.style.setProperty('--vh', parseInt(vh, 10) + 'px');

  /* ---------- scroll reveals with stagger ---------- */
  var revealEls = [].slice.call(document.querySelectorAll('.reveal, .drop'));
  if (isStatic || reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; });
      batch.forEach(function (e, i) {
        if (e.target.classList.contains('reveal')) e.target.style.setProperty('--sd', (i * 90) + 'ms');
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- before / after slider ---------- */
  var ba = document.getElementById('ba');
  if (ba) {
    var range = ba.querySelector('.ba-range');
    var pos = 50;
    var set = function (p) {
      pos = Math.max(0, Math.min(100, p));
      ba.style.setProperty('--pos', pos + '%');
      range.value = Math.round(pos);
    };
    var fromEvent = function (e) {
      var r = ba.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    };
    var dragging = false;
    var sweeping = false;
    ba.addEventListener('pointerdown', function (e) {
      dragging = true; sweeping = false;
      ba.classList.add('is-drag');
      try { ba.setPointerCapture(e.pointerId); } catch (err) {}
      fromEvent(e);
    });
    ba.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
    var stop = function () { dragging = false; ba.classList.remove('is-drag'); };
    ba.addEventListener('pointerup', stop);
    ba.addEventListener('pointercancel', stop);
    range.addEventListener('input', function () { sweeping = false; set(+range.value); });
    // clicking the slider also gives keyboard focus to the range (arrow keys then work)
    ba.addEventListener('click', function () { range.focus({ preventScroll: true }); });

    // one-time sweep when it first comes into view: shows that it moves
    if (!isStatic && !reduce && 'IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        sio.disconnect();
        sweeping = true;
        var keys = [[0, 50], [700, 22], [1500, 78], [2200, 50]];
        var t0 = null;
        var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
        var step = function (ts) {
          if (!sweeping) return;
          if (t0 === null) t0 = ts;
          var t = ts - t0;
          for (var k = 1; k < keys.length; k++) {
            if (t <= keys[k][0]) {
              var a = keys[k - 1], b = keys[k];
              var f = ease((t - a[0]) / (b[0] - a[0]));
              set(a[1] + (b[1] - a[1]) * f);
              return requestAnimationFrame(step);
            }
          }
          set(50); sweeping = false;
        };
        setTimeout(function () { requestAnimationFrame(step); }, 450);
      }, { threshold: 0.55 });
      sio.observe(ba);
    }
  }

  /* ---------- hero X: slow drift and turn on scroll (transform only) ---------- */
  var heroX = document.querySelector('.hero-x');
  if (heroX && !isStatic && !reduce) {
    var mobile = window.matchMedia('(max-width: 860px)');
    var ticking = false;
    var draw = function () {
      ticking = false;
      var y = window.scrollY;
      if (y > window.innerHeight * 1.4) return;
      var base = mobile.matches ? 'translateY(0)' : 'translateY(-52%)';
      heroX.style.transform = base + ' translate3d(0,' + (y * 0.28) + 'px,0) rotate(' + (y * 0.012) + 'deg)';
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(draw); }
    }, { passive: true });
  }
})();
