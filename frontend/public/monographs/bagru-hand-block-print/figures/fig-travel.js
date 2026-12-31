BP.figure('fig-travel', function (fig, kit) {
  'use strict';
  var FRAMES = [[286,-320,640],[-787,-1580,3000],[-495,-420,1400],[292,-300,860],[309,-275,560],[436,-5,350],[449,161,74]], KM = 9.0171;
  var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
  var list = function (query) { return Array.prototype.slice.call(fig.querySelectorAll(query)); };
  var stage = one('stage'), map = one('map'), card = one('card'), play = one('play'), scale = one('scale');
  var marks = list('[data-x]').map(function (el) { return { el: el, x: Number(el.getAttribute('data-x')), y: Number(el.getAttribute('data-y')), stops: el.getAttribute('data-stops').split(' ') }; });
  var now = FRAMES[0].slice(), stop = 0, playing = false, timer = 0, run = 0, inView = false, held = null, chart = null, CLOSE = 1500, FAR = 3400;

  function draw() {
    map.setAttribute('viewBox', now.map(function (n) { return n.toFixed(2); }).join(' ').replace(/ (\S+)$/, ' $1 $1'));
    marks.forEach(function (m) {
      var x = (m.x - now[0]) / now[2], y = (m.y - now[1]) / now[2];
      m.el.hidden = m.stops.indexOf(String(now[2] > (stop > 0 ? FAR : CLOSE) ? 'far' : stop > 0 ? stop : 4)) < 0 || x < 0.01 || x > 0.99 || y < 0.01 || y > 0.99;
      m.el.style.left = x * 100 + '%';
      m.el.style.top = y * 100 + '%';
    });
    var fits = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5].filter(function (km) { return km * KM / now[2] < 0.32; })[0] || 0.5;
    scale.style.width = fits * KM / now[2] * 100 + '%';
    scale.firstElementChild.textContent = fits < 1 ? '500 m' : fits + ' km';
    var box = one('box'), dot = one('dot');
    box.setAttribute('x', now[0]); box.setAttribute('y', now[1]); box.setAttribute('width', now[2]); box.setAttribute('height', now[2]);
    dot.setAttribute('cx', now[0] + now[2] / 2); dot.setAttribute('cy', now[1] + now[2] / 2);
    dot.style.display = now[2] > 1800 ? 'none' : '';
  }
  function layers() {
    stage.setAttribute('data-stop', stop);
    list('[data-on]').forEach(function (g) { g.classList.toggle('is-on', g.getAttribute('data-on').split(' ').indexOf(String(stop)) > -1); });
    list('[data-go]').forEach(function (b) { if (Number(b.getAttribute('data-go')) === stop) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (stop >= 5) { var sat = one('sat'); if (!sat.hasAttribute('href')) sat.setAttribute('href', '/monographs/bagru-hand-block-print/img/bagru-from-above-1000.jpg'); }
  }
  function fly(to) {
    if (chart) { chart.fly(to); return; }
    run += 1;
    var mine = run, from = now.slice(), start = 0;
    if (kit.reduced()) { now = to.slice(); draw(); return; }
    var a = [from[0] + from[2] / 2, from[1] + from[2] / 2], b = [to[0] + to[2] / 2, to[1] + to[2] / 2], ratio = to[2] / from[2];
    function frame(time) {
      if (mine !== run) return;
      start = start || time;
      var t = Math.min((time - start) / 1800, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, size = from[2] * Math.pow(ratio, e);
      var along = Math.abs(ratio - 1) < 0.01 ? e : (size - from[2]) / (to[2] - from[2]);
      now = [a[0] + (b[0] - a[0]) * along - size / 2, a[1] + (b[1] - a[1]) * along - size / 2, size];
      draw();
      if (t < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }
  function show(item) {
    list('.tv-pin').forEach(function (pin) { if (pin.tagName === 'BUTTON') pin.setAttribute('aria-pressed', 'false'); });
    card.textContent = '';
    Array.prototype.forEach.call(item.children, function (child) { card.appendChild(child.cloneNode(true)); });
  }
  function go(n) {
    stop = n;
    layers();
    fly(FRAMES[n]);
    if (n) show(fig.querySelector('[data-stop-text="' + n + '"]'));
  }
  function rest() { window.clearTimeout(timer); playing = false; play.textContent = 'Play'; }
  function next() {
    go(stop % 6 + 1);
    window.clearTimeout(timer);
    if (playing) timer = window.setTimeout(function () { if (playing && inView) next(); else if (playing) wait(); }, 7500);
  }
  function wait() { timer = window.setTimeout(function () { if (playing && inView) next(); else if (playing) wait(); }, 800); }
  play.addEventListener('click', function () {
    if (playing) { rest(); return; }
    if (kit.reduced()) { go(stop % 6 + 1); return; }
    playing = true;
    play.textContent = 'Pause';
    next();
  });
  list('[data-go]').forEach(function (b) { b.addEventListener('click', function () { rest(); go(Number(b.getAttribute('data-go'))); }); });
  function roam(x, y, size) {
    if (chart) { chart.set([x, y, size, size]); return; }
    size = Math.max(40, Math.min(3300, size));
    now = [Math.max(-1000, Math.min(2400 - size, x)), Math.max(-1900, Math.min(1700 - size, y)), size];
    draw();
  }
  list('[data-zoom]').forEach(function (b) {
    b.addEventListener('click', function () {
      rest();
      run += 1;
      var size = now[2] * Number(b.getAttribute('data-zoom'));
      roam(now[0] + (now[2] - size) / 2, now[1] + (now[2] - size) / 2, size);
    });
  });
  one('home').addEventListener('click', function () { rest(); stop = 0; layers(); fly(FRAMES[0]); welcome(); });
  stage.addEventListener('pointerdown', function (event) {
    if (chart || event.target.closest('button')) return;
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, at: now.slice(), wide: stage.clientWidth };
    rest();
    run += 1;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-held');
  });
  stage.addEventListener('pointermove', function (event) {
    if (!held || held.id !== event.pointerId) return;
    roam(held.at[0] - (event.clientX - held.x) / held.wide * now[2], held.at[1] - (event.clientY - held.y) / held.wide * now[2], now[2]);
  });
  function drop() { held = null; stage.classList.remove('is-held'); }
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);
  stage.addEventListener('keydown', function (event) {
    if (chart || event.target !== stage) return;
    var by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!by) return;
    event.preventDefault();
    rest();
    run += 1;
    roam(now[0] + by[0] * now[2] * 0.12, now[1] + by[1] * now[2] * 0.12, now[2]);
  });
  list('button.tv-pin').forEach(function (pin) {
    pin.addEventListener('click', function () {
      rest();
      show(fig.querySelector('[data-place="' + pin.getAttribute('data-key') + '"]'));
      pin.setAttribute('aria-pressed', 'true');
    });
  });
  function india(map) {
    var ground = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    Array.prototype.slice.call(map.children).forEach(function (el) { if (!/^(title|desc|defs)$/i.test(el.tagName)) ground.appendChild(el); });
    map.appendChild(ground);
    return window.KVMap.attach(stage, {
      svg: map,
      own: false,
      before: ground,
      after: fig.querySelector('.tv-keys'),
      fades: [ground],
      fade: [5.6, 9],
      geo: [75, 27, 0, 0, 76, 26, 891.8, 1000],
      home: FRAMES[0].concat(FRAMES[0][2]),
      nearest: 16,
      sizes: false,
      place: { name: 'Bagru', at: [75.54231, 26.8088], state: 'Rajasthan' },
      steps: [
        { name: 'Rajasthan', state: 'Rajasthan' },
        { name: 'Jaipur and round about', start: true },
        { name: 'The town', said: 'the town of Bagru', view: FRAMES[6] }
      ],
      camera: {
        get: function () { return now.concat(now[2]); },
        set: function (view) { now = view.slice(0, 3); one('loc').style.display = now[2] > 6000 ? 'none' : ''; draw(); }
      },
      quiet: function (view) { return view[2] <= (stop > 0 ? FAR : CLOSE); },
      taken: rest,
      stepped: function (at, step) {
        if (at < 0) return;
        stop = step.start ? 0 : at === 3 ? 6 : -1;
        layers();
        if (stop > 0) show(fig.querySelector('[data-stop-text="6"]')); else welcome();
      }
    }).then(function (made) {
      var bar = fig.querySelector('.kvm-bar'), sizes = fig.querySelector('.tv-zoom');
      chart = made;
      if (!bar || !sizes) return;
      Array.prototype.forEach.call(bar.children, function (el) { el.setAttribute('data-drawing', 'map'); });
      bar.removeAttribute('data-drawing');
      bar.appendChild(sizes);
    });
  }
  function welcome() {
    card.textContent = '';
    var h = document.createElement('h4'), p = document.createElement('p');
    h.textContent = 'Bagru and its neighbours';
    p.textContent = 'Press Play to travel, a number for one stop, or a place on the map.';
    card.appendChild(h);
    card.appendChild(p);
  }
  kit.seen(function (yes) { inView = yes; });
  stage.classList.add('is-live');
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'The map. Arrow keys move it.');
  list('[data-tools]').forEach(function (box) { box.hidden = false; });
  one('list').hidden = true;
  card.hidden = false;
  welcome();
  layers();
  draw();
  if (window.KV && window.KV.chart) window.KV.chart().then(function () { return india(map); }).catch(function (error) { console.error('KalaVigyan map of India', error); });
});
