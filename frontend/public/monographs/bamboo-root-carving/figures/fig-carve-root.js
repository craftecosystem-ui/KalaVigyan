BP.figure('fig-carve-root', function (fig, kit) {
  'use strict';
  var W = 680, H = 990, CELL = 24, NX = Math.ceil(W / CELL), NY = Math.ceil(H / CELL), R = 40;
  var still = fig.querySelector('.cr-still'), live = fig.querySelector('.cr-live'), turner = fig.querySelector('.cr-turn');
  var canvas = fig.querySelector('canvas'), pen = canvas.getContext('2d'), words = fig.querySelector('.cr-say'), chisel = fig.querySelector('[data-act="chisel"]');
  var pictures = Array.prototype.slice.call(still.querySelectorAll('img'));
  var layers = [document.createElement('canvas'), document.createElement('canvas')];
  layers.forEach(function (layer) { layer.width = W; layer.height = H; });
  var before, cut, part, last, done, slipped, over;
  var PARTS = [[[340, 394, 134, 45]], [[340, 573, 108, 108]], [[340, 806, 100, 152]], [[224, 573, 54, 152], [456, 573, 54, 152]], [[340, 698, 116, 72]], [[279, 524, 45, 32], [401, 524, 45, 32]]];
  function eye(x, y) { return y > 488 && y < 560 && Math.abs(Math.abs(x - W / 2) - 61) < 46; }
  function show() {
    pen.clearRect(0, 0, W, H);
    pen.drawImage(pictures[2], 0, 0, W, H);
    if (done) return;
    pen.drawImage(layers[1], 0, 0);
    pen.drawImage(layers[0], 0, 0);
  }
  function say(key) {
    if (words.getAttribute('data-k') === key) return;
    words.setAttribute('data-k', key);
    var line = words.querySelector('[data-c="' + key + '"]').cloneNode(true);
    line.querySelectorAll('button').forEach(function (n) { n.remove(); });
    kit.say(line.textContent.replace(/\s+/g, ' ').trim());
  }
  function gouge(layer, x, y, r, angle) {
    var c = layer.getContext('2d');
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    for (var i = 0; i < 9; i += 1) {
      var q = angle + i / 9 * 6.283, k = r * (0.86 + 0.24 * Math.abs(Math.sin(i * 2.4 + x * 0.05 + y * 0.03)));
      c.lineTo(x + Math.cos(q) * k * 1.25, y + Math.sin(q) * k * 0.92);
    }
    c.closePath();
    c.fill();
    c.globalCompositeOperation = 'source-over';
  }
  function stamp(x, y, angle, speed) {
    if (done) return;
    var cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), at = before[cy * NX + cx] || 0;
    if (at >= 1 && eye(x, y) && speed > 0.5) { slipped = true; return; }
    if (at >= 1) gouge(layers[1], x, y, R, angle);
    gouge(layers[0], x, y, R + 4, angle);
    for (var j = -2; j <= 2; j += 1) for (var i = -2; i <= 2; i += 1) {
      var X = cx + i, Y = cy + j, mx = (X + 0.5) * CELL, my = (Y + 0.5) * CELL;
      if (X < 0 || Y < 0 || X >= NX || Y >= NY || Math.hypot(mx - x, my - y) > R * 0.95) continue;
      if (speed > 0.5 && at >= 1 && eye(mx, my)) { slipped = true; continue; }
      cut[Y * NX + X] = Math.max(cut[Y * NX + X], Math.min(2, at + 1));
    }
  }
  function look() {
    var all = 0, one = 0, two = 0, eyes = 0, open = 0;
    cut.forEach(function (v, n) {
      var x = (n % NX + 0.5) * CELL, y = (Math.floor(n / NX) + 0.5) * CELL;
      if (Math.pow((x - 340) / 148, 2) + Math.pow((y - 555) / 192, 2) > 1) return;
      all += 1;
      if (v > 0) one += 1;
      if (v > 1) two += 1;
      if (eye(x, y)) { eyes += 1; if (v > 1) open += 1; }
    });
    return { one: one / all, two: two / all, eyes: open / eyes };
  }
  function tell() {
    var f = look();
    if (!done && f.two > 0.8 && f.eyes > 0.75) { done = true; show(); }
    say(done ? 'done' : slipped ? 'slow' : f.two > 0.12 ? 'deep' : f.one > 0.25 ? 'block' : 'up');
  }
  function turn() {
    over = !over;
    turner.classList.toggle('over', over);
    live.classList.toggle('up', !over && !done);
    if (over) say(done ? 'beard' : 'hang'); else tell();
  }
  function fresh() {
    cut = []; for (var i = 0; i < NX * NY; i += 1) cut.push(0);
    before = cut.slice(); part = 0; last = null; done = false; slipped = false; over = true;
    layers.forEach(function (layer, at) { var c = layer.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(pictures[at], 0, 0, W, H); });
    turner.classList.add('over');
    live.classList.remove('up');
    show();
    say('hang');
  }
  function next() {
    if (over) { turn(); if (!done) return; }
    if (done) return;
    var deep = part >= 5, set = PARTS[deep ? Math.min(5, part - 5) : part];
    slipped = false;
    set.forEach(function (z) {
      for (var pass = 0; pass < (deep ? 2 : 1); pass += 1) {
        before = cut.slice();
        for (var y = z[1] - z[3]; y <= z[1] + z[3]; y += 24) for (var x = z[0] - z[2]; x <= z[0] + z[2]; x += 28) stamp(x + (y % 3) * 5, y, x * 0.1, 0);
      }
    });
    part += 1;
    if (part > 10) done = true;
    show();
    tell();
  }
  function spot(event) { var b = canvas.getBoundingClientRect(); return { x: (event.clientX - b.left) / b.width * W, y: (event.clientY - b.top) / b.height * H, t: event.timeStamp }; }
  canvas.addEventListener('pointerdown', function (event) {
    if (over || done || event.button || (event.pointerType === 'touch' && !live.classList.contains('cutting'))) return;
    canvas.setPointerCapture(event.pointerId);
    before = cut.slice(); slipped = false; last = spot(event);
    stamp(last.x, last.y, 0, 0);
    show();
  });
  canvas.addEventListener('pointermove', function (event) {
    if (!last) return;
    var p = spot(event), far = Math.hypot(p.x - last.x, p.y - last.y);
    if (far < 8) return;
    var speed = far / Math.max(1, p.t - last.t), n = Math.ceil(far / 16), angle = Math.atan2(p.y - last.y, p.x - last.x);
    for (var i = 1; i <= n; i += 1) stamp(last.x + (p.x - last.x) * i / n, last.y + (p.y - last.y) * i / n, angle, speed);
    last = p;
    show();
  });
  function up() { if (!last) return; last = null; tell(); }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  fig.querySelector('[data-act="turn"]').addEventListener('click', turn);
  fig.querySelector('[data-act="cut"]').addEventListener('click', next);
  fig.querySelector('[data-act="fresh"]').addEventListener('click', fresh);
  chisel.addEventListener('click', function () {
    var on = live.classList.toggle('cutting');
    chisel.setAttribute('aria-pressed', String(on));
    chisel.textContent = on ? 'Put the chisel down' : 'Take the chisel';
    kit.say(on ? 'The chisel is in your hand: a finger on the root now cuts.' : 'The chisel is down: a finger on the root moves the page again.');
  });
  Promise.all(pictures.map(function (picture) { picture.loading = 'eager'; return picture.decode(); })).then(function () {
    fresh();
    live.hidden = false;
    still.hidden = true;
  }).catch(function () {});
});
