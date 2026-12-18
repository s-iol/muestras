/* Kprichosas · hero entrance, reveals, gloss shine, flickable nail deck, price tabs */
(function () {
  var d = document.documentElement;
  var isStatic = d.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (isStatic) [].forEach.call(document.querySelectorAll('img[loading=lazy]'), function (i) { i.loading = 'eager'; });

  // ---------- hero entrance ----------
  requestAnimationFrame(function () { d.classList.add('loaded'); });

  // ---------- shine ----------
  function shine(el) {
    if (!el || isStatic || reduce) return;
    el.classList.remove('shined');
    void el.offsetWidth;
    el.classList.add('shined');
  }
  var arch = document.getElementById('heroArch');
  setTimeout(function () { shine(arch); }, 900);
  if (arch) {
    setInterval(function () { if (!document.hidden) shine(arch); }, 7000);
    arch.addEventListener('pointerenter', function () { shine(arch); });
  }

  // ---------- reveals with stagger + shine on enter ----------
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  var groups = new Map();
  reveals.forEach(function (el) {
    var p = el.parentElement, i = groups.get(p) || 0;
    el.style.setProperty('--d', (i * 0.09) + 's');
    groups.set(p, i + 1);
  });
  var shineHosts = [].slice.call(document.querySelectorAll('.close-photo, .mp.is-on'));

  if (isStatic || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });

    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        setTimeout(function () { shine(e.target); }, 250);
        sio.unobserve(e.target);
      });
    }, { threshold: 0.45 });
    shineHosts.forEach(function (el) { sio.observe(el); });
  }

  // ---------- deck ----------
  var deck = document.getElementById('deck');
  if (deck) {
    var cards = [].slice.call(deck.querySelectorAll('.card'));
    var order = cards.map(function (_, i) { return i; }); // order[0] = top card index
    var tilt = [-3, 4, -6, 5, -2, 7];
    var num = document.getElementById('deckNum');
    var total = cards.length;
    var shownIdx = 0;
    var tw = document.getElementById('thumbs');
    var thumbs = cards.map(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Ver ' + c.dataset.name);
      var im = document.createElement('img');
      im.src = c.querySelector('img').getAttribute('src'); im.alt = '';
      b.appendChild(im);
      b.addEventListener('click', function () { goTo(i); });
      if (tw) tw.appendChild(b);
      return b;
    });
    function goTo(i) {
      if (order[0] === i) return;
      while (order[0] !== i) order.push(order.shift());
      layout();
      shine(cards[i]);
    }

    function layout() {
      order.forEach(function (ci, pos) {
        var c = cards[ci];
        var depth = Math.min(pos, 3);
        c.style.zIndex = String(total - pos);
        c.style.opacity = pos > 3 ? '0' : '1';
        c.style.transform = pos === 0
          ? 'translate3d(0,0,0) rotate(0deg)'
          : 'translate3d(' + (depth * 18) + 'px,' + (depth * 10) + 'px,0) rotate(' + tilt[ci] + 'deg) scale(' + (1 - depth * 0.045) + ')';
        c.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
      });
      shownIdx = order[0];
      if (num) num.textContent = ('0' + (shownIdx + 1)).slice(-2);
      thumbs.forEach(function (t, i) { t.setAttribute('aria-current', i === shownIdx); });
    }
    function next(dir) {
      var top = cards[order[0]];
      var out = dir || 1;
      top.style.transform = 'translate3d(' + (out * 120) + '%,-6%,0) rotate(' + (out * 18) + 'deg)';
      top.style.opacity = '0';
      setTimeout(function () {
        order.push(order.shift());
        layout();
        shine(cards[order[0]]);
      }, 260);
    }
    function prev() {
      order.unshift(order.pop());
      var c = cards[order[0]];
      c.style.transition = 'none';
      c.style.transform = 'translate3d(-120%,-6%,0) rotate(-18deg)';
      c.style.opacity = '0';
      c.style.zIndex = String(total + 1);
      void c.offsetWidth;
      c.style.transition = '';
      layout();
      shine(c);
    }
    layout();

    document.getElementById('deckNext').addEventListener('click', function () { next(1); });
    document.getElementById('deckPrev').addEventListener('click', prev);
    deck.tabIndex = 0;
    deck.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') next(1);
      if (e.key === 'ArrowLeft') prev();
    });

    // drag / flick
    var sx = 0, sy = 0, dx = 0, dragging = false, startT = 0, active = null;
    deck.addEventListener('pointerdown', function (e) {
      active = cards[order[0]];
      if (!active.contains(e.target)) return;
      dragging = true; sx = e.clientX; sy = e.clientY; dx = 0; startT = Date.now();
      active.classList.add('dragging');
      active.setPointerCapture(e.pointerId);
    });
    deck.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      dx = e.clientX - sx;
      var dy = (e.clientY - sy) * 0.25;
      active.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) rotate(' + (dx / 18) + 'deg)';
    });
    function end() {
      if (!dragging) return;
      dragging = false;
      active.classList.remove('dragging');
      var v = Math.abs(dx) / Math.max(1, Date.now() - startT);
      if (Math.abs(dx) > 90 || v > 0.6) next(dx > 0 ? 1 : -1);
      else layout();
    }
    deck.addEventListener('pointerup', end);
    deck.addEventListener('pointercancel', end);

    // first shine when the deck comes into view
    if (!isStatic && 'IntersectionObserver' in window) {
      var dio = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { setTimeout(function () { shine(cards[order[0]]); }, 400); dio.disconnect(); }
      }, { threshold: 0.5 });
      dio.observe(deck);
    }
  }

  // ---------- tabs ----------
  var tabs = [].slice.call(document.querySelectorAll('[role=tab]'));
  var ink = document.querySelector('.tab-ink');
  var photos = [].slice.call(document.querySelectorAll('.mp'));
  function moveInk(t) {
    if (!ink || !t) return;
    ink.style.width = t.offsetWidth + 'px';
    ink.style.transform = 'translateX(' + t.offsetLeft + 'px)';
  }
  function select(t, focus) {
    tabs.forEach(function (b) {
      var on = b === t;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
    });
    photos.forEach(function (p, i) { p.classList.toggle('is-on', String(i) === t.dataset.photo); });
    shine(photos[+t.dataset.photo]);
    moveInk(t);
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
      if (j === null) return;
      select(tabs[(j + tabs.length) % tabs.length], true);
    });
  });
  var sel = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveInk(sel); });
  moveInk(sel);
  window.addEventListener('resize', function () {
    moveInk(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0]);
  });
})();
