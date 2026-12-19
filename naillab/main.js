(function(){
  var root = document.documentElement;
  var isStatic = root.classList.contains('static');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- entrance ---------- */
  function go(){ requestAnimationFrame(function(){
    document.body.classList.add('ready');
    setTimeout(function(){ document.body.classList.add('lines-out'); }, 1480);
  }); }
  if (document.fonts && document.fonts.ready) {
    var done = false;
    document.fonts.ready.then(function(){ if(!done){done=true;go();} });
    setTimeout(function(){ if(!done){done=true;go();} }, 900);
  } else go();

  /* ---------- nav ---------- */
  var nav = document.getElementById('nav');
  function onScroll(){ nav.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();

  /* ---------- open / closed, Puerto Rico time ---------- */
  // minutes from midnight; day 0 = domingo
  var H = {
    2:[[540,900],[930,1020]],
    3:[[525,780]],
    4:[[540,900],[930,1020]],
    5:[[540,900],[930,1020]],
    6:[[540,960]]
  };
  var DAYS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  function fmt(m){
    var h = Math.floor(m/60), mm = m%60, ap = h >= 12 ? 'pm' : 'am';
    var h12 = h % 12 || 12;
    return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }
  function prNow(){
    var parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/Puerto_Rico',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date());
    var o = {}; parts.forEach(function(p){ o[p.type] = p.value; });
    var wd = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(o.weekday);
    return {day: wd, min: (parseInt(o.hour,10) % 24) * 60 + parseInt(o.minute,10)};
  }
  function nextOpen(day, min){
    for (var i = 0; i < 8; i++){
      var d = (day + i) % 7, segs = H[d];
      if (!segs) continue;
      for (var s = 0; s < segs.length; s++){
        if (i > 0 || segs[s][0] > min){
          var when = i === 0 ? 'hoy' : i === 1 ? 'mañana' : 'el ' + DAYS[d];
          return when + ' a las ' + fmt(segs[s][0]);
        }
      }
    }
    return '';
  }
  function status(){
    var n = prNow(), segs = H[n.day] || [], last = segs.length ? segs[segs.length-1][1] : 0;
    for (var s = 0; s < segs.length; s++){
      var a = segs[s][0], b = segs[s][1];
      if (n.min >= a && n.min < b){
        if (b === last && b - n.min <= 30) return {open:true, text:'Cierra pronto · a las ' + fmt(b), short:'Cierra pronto'};
        if (b !== last && b - n.min <= 30) return {open:true, text:'Abierto · pausa a las ' + fmt(b), short:'Abierto ahora'};
        return {open:true, text:'Abierto ahora · hasta las ' + fmt(last), short:'Abierto ahora'};
      }
      if (s > 0 && n.min >= segs[s-1][1] && n.min < a){
        return {open:false, text:'En pausa · vuelve a las ' + fmt(a), short:'En pausa'};
      }
    }
    return {open:false, text:'Cerrado · abre ' + nextOpen(n.day, n.min), short:'Cerrado'};
  }
  function paintStatus(){
    var st = status(), n = prNow();
    document.querySelectorAll('[data-status]').forEach(function(el){ el.textContent = st.text; el.parentNode.classList.toggle('is-open', st.open); });
    var mini = document.querySelector('[data-status-short]');
    if (mini){ mini.querySelector('span').textContent = st.short; mini.classList.toggle('is-open', st.open); }
    var today = document.querySelector('[data-today]');
    if (today){
      var segs = H[n.day];
      today.textContent = segs ? 'Hoy: ' + fmt(segs[0][0]) + ' – ' + fmt(segs[segs.length-1][1]) : 'Hoy cerrado · mar a sáb con cita';
    }
    document.querySelectorAll('.hours tr').forEach(function(tr){
      tr.classList.toggle('today', tr.getAttribute('data-days').split(',').indexOf(String(n.day)) > -1);
    });
  }
  paintStatus(); setInterval(paintStatus, 60000);

  /* ---------- color shelf ---------- */
  if (isStatic) document.querySelectorAll('img[loading="lazy"]').forEach(function(im){ im.loading = 'eager'; });
  var SHELF = {a:['img/shelf-a.jpg',640/150], b:['img/shelf-b.jpg',690/150], c:['img/shelf-c.jpg',664/150]};
  function buildShelf(){
    document.querySelectorAll('.row').forEach(function(row){
      var r = row.getAttribute('data-row'), track = row.querySelector('.track');
      var order = {a:['a','c','b'], b:['b','a','c'], c:['c','b','a']}[r];
      var h = Math.round(row.getBoundingClientRect().height || 172);
      var set = [], width = 0, k = 0;
      while (width < window.innerWidth * 1.2 || set.length % 3){
        var cfg = SHELF[order[k % 3]], w = Math.round(h * cfg[1]);
        set.push('<img src="' + cfg[0] + '" alt="" width="' + w + '" height="' + h + '" draggable="false">');
        width += w; k++;
      }
      track.innerHTML = set.join('') + set.join('');
    });
  }
  buildShelf();
  var rw = window.innerWidth;
  window.addEventListener('resize', function(){ if (Math.abs(window.innerWidth - rw) > 60){ rw = window.innerWidth; buildShelf(); } });

  /* shelf rows also slide a little with scroll, in opposite directions */
  if (!isStatic && !reduce){
    var shelfSec = document.getElementById('pared'), rowsEls = shelfSec.querySelectorAll('.row'), ticking = false;
    var shift = function(){
      ticking = false;
      var r = shelfSec.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var p = (vh - r.top) / (vh + r.height) - .5;
      rowsEls.forEach(function(el, i){ el.style.transform = 'translate3d(' + (p * (i % 2 ? 160 : -160)) + 'px,0,0)'; });
    };
    window.addEventListener('scroll', function(){ if (!ticking){ ticking = true; requestAnimationFrame(shift); } }, {passive:true});
    shift();
  }

  /* ---------- reveal ---------- */
  var rvs = document.querySelectorAll('.rv');
  if (isStatic || reduce || !('IntersectionObserver' in window)){
    rvs.forEach(function(el){ el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, {rootMargin:'0px 0px -8% 0px', threshold:.12});
    rvs.forEach(function(el){ io.observe(el); });
  }

  /* ---------- formulas: numbering + tabs ---------- */
  document.querySelectorAll('.panel').forEach(function(p){
    var c = p.getAttribute('data-code');
    p.querySelectorAll('li').forEach(function(li, i){
      li.setAttribute('data-c', c + '-' + (i < 9 ? '0' : '') + (i + 1));
      li.style.setProperty('--i', i);
    });
  });
  var CAPS = {manos:'Rojo laca.', pies:'Gel, para manos y pies.', combos:'La mesa, lista.', arte:'Rojo con glitter dorado.', extras:'Cejas hechas en el lab.'};
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function select(t, focus){
    var key = t.getAttribute('data-tab');
    tabs.forEach(function(b){
      var on = b === t;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      var p = document.getElementById(b.getAttribute('aria-controls'));
      p.hidden = !on;
      if (on){ p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap'); }
    });
    document.querySelectorAll('.form-frame img').forEach(function(im){ im.classList.toggle('on', im.getAttribute('data-for') === key); });
    var cap = document.querySelector('[data-cap]'); if (cap) cap.textContent = CAPS[key];
    if (focus) t.focus();
  }
  tabs.forEach(function(t, i){
    t.addEventListener('click', function(){ select(t); });
    t.addEventListener('keydown', function(e){
      var j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      if (j !== null){ e.preventDefault(); select(tabs[j], true); }
    });
  });

  /* ---------- the red drop that floods the price list ---------- */
  var form = document.getElementById('formulas');
  function aim(){
    var h = form.querySelector('.form-head h2');
    var fr = form.getBoundingClientRect(), hr = h.getBoundingClientRect();
    var x = hr.right - fr.left + 22, y = hr.bottom - fr.top - 14;
    if (window.innerWidth < 820){ x = Math.min(hr.right - fr.left + 20, fr.width - 30); }
    form.style.setProperty('--fx', x + 'px');
    form.style.setProperty('--fy', y + 'px');
    form.style.setProperty('--fyp', y + 'px');
  }
  aim();
  if (isStatic || reduce || !('IntersectionObserver' in window)){
    form.classList.add('red');
  } else {
    var fio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (e.isIntersecting){
          fio.disconnect(); aim();
          form.classList.add('drop');
          setTimeout(function(){ form.classList.add('red'); }, 700);
        }
      });
    }, {threshold:.22});
    fio.observe(form);
  }
})();
