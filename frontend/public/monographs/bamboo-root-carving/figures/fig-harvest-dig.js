BP.figure('fig-harvest-dig', function (fig, kit) {
  'use strict';
  var live = fig.querySelector('.dg-live'), canvas = live.querySelector('canvas'), pen = canvas.getContext('2d'), words = live.querySelector('.dg-say');
  var rack = Array.prototype.slice.call(live.querySelectorAll('[data-tool]')), doIt = live.querySelector('[data-act="next"]'), fresh = live.querySelector('[data-act="fresh"]');
  var H = 667, narrow = window.matchMedia('(max-width: 767px)'), left = 0, W = 1280, CELL = 32;
  var PIT = [[250, 250], [312, 510], [405, 588], [600, 618], [850, 590], [962, 470], [1035, 330], [1056, 252]], NECK = [965, 400];
  var hole = document.createElement('canvas'), open = document.createElement('canvas'), pictures = [], stage = 0, tool = 'spade', last = null, dug = {}, cells = [], turning = 0;
  [hole, open].forEach(function (layer) { layer.width = 1280; layer.height = H; });
  function inside(x, y) {
    var odd = false;
    for (var i = 0, j = PIT.length - 1; i < PIT.length; j = i, i += 1) {
      var a = PIT[i], b = PIT[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd;
    }
    return odd;
  }
  function near(x, y) { return Math.pow((x - 690) / 300, 2) + Math.pow((y - 455) / 170, 2) < 1; }
  function draw(over, share) {
    pen.globalAlpha = 1;
    pen.drawImage(pictures[stage], -left, 0, 1280, H);
    if (!stage) {
      var c = open.getContext('2d');
      c.globalCompositeOperation = 'copy';
      c.drawImage(hole, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.drawImage(pictures[1], 0, 0, 1280, H);
      pen.drawImage(open, -left, 0);
    }
    if (over) { pen.globalAlpha = share; pen.drawImage(pictures[over], -left, 0, 1280, H); pen.globalAlpha = 1; }
  }
  function size() {
    left = narrow.matches ? 300 : 0;
    W = narrow.matches ? H + 60 : 1280;
    canvas.width = W; canvas.height = H;
    draw();
  }
  function say(key) {
    if (words.getAttribute('data-k') === key) return;
    words.setAttribute('data-k', key);
    var line = words.querySelector('[data-c="' + key + '"]').cloneNode(true);
    line.querySelectorAll('button').forEach(function (mark) { mark.remove(); });
    kit.say(line.textContent.replace(/\s+/g, ' ').trim());
  }
  function take(name) {
    tool = name;
    rack.forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-tool') === name)); });
  }
  function go(to, key) {
    cancelAnimationFrame(turning);
    if (kit.reduced()) { stage = to; draw(); say(key); set(); return; }
    var start = 0;
    (function frame(now) {
      if (!start) start = now || 0;
      var t = start ? Math.min(1, (now - start) / 900) : 0;
      if (t < 1) { draw(to, t); turning = requestAnimationFrame(frame); return; }
      stage = to; draw(); say(key); set();
    }());
  }
  function set() {
    canvas.setAttribute('aria-label', ['The ground over the root, still closed', 'The pit open, the root still joined to its neighbour', 'The neck cut through', 'The root lifted, the pit empty'][stage]);
    doIt.disabled = stage === 3;
    doIt.textContent = stage === 0 ? 'Dig for me' : stage === 1 ? 'Cut the neck for me' : 'Lift the root';
    if (stage === 1) take('axe');
  }
  function bite(x, y) {
    var c = hole.getContext('2d'), r = tool === 'hoe' ? 34 : 52;
    if (!inside(x, y)) return;
    c.save();
    c.beginPath();
    PIT.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
    c.clip();
    c.beginPath();
    for (var i = 0; i < 11; i += 1) { var q = i / 11 * 6.283, k = r * (0.8 + 0.3 * Math.abs(Math.sin(i * 1.9 + x * 0.07 + y * 0.05))); c.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); }
    c.closePath();
    c.fill();
    c.restore();
    cells.forEach(function (cell, n) { if (Math.hypot(cell[0] - x, cell[1] - y) < r) dug[n] = true; });
  }
  function share(close) {
    var all = 0, done = 0;
    cells.forEach(function (cell, n) { if (cell[2] === close) { all += 1; if (dug[n]) done += 1; } });
    return done / all;
  }
  function work(x, y) {
    if (stage === 0) {
      if (tool === 'axe') { say('early'); return; }
      if (tool === 'spade' && near(x, y)) { say('close'); return; }
      bite(x, y);
      draw();
      if (share(true) > 0.72 && share(false) > 0.5) go(1, 'neck');
      else if (tool === 'spade' && share(false) > 0.55) say('hoe');
    }
  }
  function spot(event) { var b = canvas.getBoundingClientRect(); return { x: (event.clientX - b.left) / b.width * W + left, y: (event.clientY - b.top) / b.height * H }; }
  canvas.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    var p = spot(event);
    if (stage === 1) {
      if (tool !== 'axe') { say('axe'); return; }
      if (Math.hypot(p.x - NECK[0], p.y - NECK[1]) < 85) go(2, 'cut'); else say('miss');
      return;
    }
    if (stage === 2) { go(3, 'up'); return; }
    if (stage === 3) return;
    canvas.setPointerCapture(event.pointerId);
    last = p;
    work(p.x, p.y);
  });
  canvas.addEventListener('pointermove', function (event) {
    if (!last || stage) return;
    var p = spot(event), n = Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / 22);
    for (var i = 1; i <= n && !stage; i += 1) work(last.x + (p.x - last.x) * i / n, last.y + (p.y - last.y) * i / n);
    last = p;
  });
  function up() { last = null; }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  rack.forEach(function (button) { button.addEventListener('click', function () { take(button.getAttribute('data-tool')); if (tool === 'axe' && !stage) say('early'); else if (tool === 'hoe' && !stage) say('hoe'); else if (tool === 'spade' && !stage) say('start'); }); });
  doIt.addEventListener('click', function () { go(stage + 1, ['neck', 'cut', 'up'][stage]); });
  function begin() {
    cancelAnimationFrame(turning);
    stage = 0; dug = {}; last = null;
    hole.getContext('2d').clearRect(0, 0, 1280, H);
    take('spade');
    words.setAttribute('data-k', 'start');
    set();
    draw();
  }
  fresh.addEventListener('click', begin);
  for (var y = 250 + CELL / 2; y < H; y += CELL) for (var x = CELL / 2; x < 1280; x += CELL) if (inside(x, y)) cells.push([x, y, near(x, y)]);
  Promise.all([1, 2, 3, 4].map(function (n) { var picture = new Image(); picture.src = '/monographs/bamboo-root-carving/drawings/dig-' + n + '-1280.webp'; pictures.push(picture); return picture.decode(); })).then(function () {
    live.hidden = false;
    size();
    begin();
    narrow.addEventListener('change', size);
  }).catch(function () {});
});
