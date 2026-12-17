(function () {
  var root = document.documentElement;
  var isStatic = root.classList.contains('static');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- doors open, then the hero plays ---------- */
  var hero = document.querySelector('.hero');
  var doors = document.querySelector('.doors');

  function playHero() { hero.classList.add('live'); }

  if (isStatic || reduced) {
    if (doors) doors.classList.add('gone');
    playHero();
  } else {
    var opened = false;
    var openDoors = function () {
      if (opened) return;
      opened = true;
      doors.classList.add('open');
      setTimeout(playHero, 520);
      setTimeout(function () { doors.classList.add('gone'); }, 1500);
    };
    // open once fonts are in (so the title is set before it rises), with a safety timeout
    var start = function () { setTimeout(openDoors, 450); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
    setTimeout(openDoors, 1800);
  }

  /* ---------- sticky bar shows after the doors ---------- */
  var bar = document.querySelector('.bar');
  if (bar) setTimeout(function () { bar.classList.add('show'); }, isStatic ? 0 : 1600);

  /* ---------- scroll reveals ---------- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  if (isStatic || reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var sibs = [].slice.call(el.parentNode.children).filter(function (c) { return c.classList.contains('reveal'); });
        el.style.transitionDelay = (sibs.indexOf(el) * 0.09) + 's';
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- the two doors: salón / barbería toggle ---------- */
  var section = document.querySelector('.puertas');
  var btns = [].slice.call(document.querySelectorAll('[data-side-btn]'));
  var panels = { salon: document.getElementById('side-salon'), barberia: document.getElementById('side-barberia') };

  function setSide(side) {
    if (!panels[side]) return;
    section.setAttribute('data-side', side);
    btns.forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.sideBtn === side)); });
    Object.keys(panels).forEach(function (k) {
      panels[k].classList.toggle('is-on', k === side);
      panels[k].toggleAttribute('inert', k !== side);
    });
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () { setSide(b.dataset.sideBtn); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var next = b.dataset.sideBtn === 'salon' ? 'barberia' : 'salon';
        setSide(next);
        document.querySelector('[data-side-btn="' + next + '"]').focus();
      }
    });
  });
  document.querySelectorAll('[data-side-link]').forEach(function (a) {
    a.addEventListener('click', function () { setSide(a.dataset.sideLink); });
  });
  var q = new URLSearchParams(location.search);
  setSide(q.get('side') === 'barberia' ? 'barberia' : 'salon');
})();
/* screenshots: load every image right away */
if (document.documentElement.classList.contains('static')) {
  document.querySelectorAll('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; });
}
