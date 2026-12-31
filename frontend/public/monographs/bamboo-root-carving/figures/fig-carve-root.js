BP.figure('fig-carve-root', function (fig, kit) {
  'use strict';
  var W = 680, H = 990, CELL = 24, NX = Math.ceil(W / CELL), NY = Math.ceil(H / CELL), R = 40;
  var still = fig.querySelector('.cr-still'), live = fig.querySelector('.cr-live'), turner = fig.querySelector('.cr-turn');
  var canvas = fig.querySelector('canvas'), pen = canvas.getContext('2d'), words = fig.querySelector('.cr-say'), chisel = fig.querySelector('[data-act="chisel"]');
  var pictures = Array.prototype.slice.call(still.querySelectorAll('img'));
  var layers = [document.createElement('canvas'), document.createElement('canvas'), document.createElement('canvas')], marks = document.createElement('canvas');
  layers.concat(marks).forEach(function (layer) { layer.width = W; layer.height = H; });
  var TOOLS = { plain: { level: 0, r: 44, step: 30 }, rock: { level: 1, r: 40, step: 34 }, khail: { level: 2, r: 32, step: 18 } }, rack = Array.prototype.slice.call(fig.querySelectorAll('[data-tool]')), tool = 'plain', right, wrong, since;
  var before, cut, part, last, done, slipped, way, turned = fig.querySelector('[data-act="turn"]');
  var EDGE = [[300, 130], [360, 180], [440, 204], [600, 207], [650, 195], [710, 172], [763, 156], [831, 143], [960, 132], [990, 128]];
  var SEEN = { hang: 'The dug root, lying, its roots hanging down', laid: 'The half carved root, lying', up: 'The root set on its cut end, its roots standing up', block: 'The root, partly cut to a rough block', deep: 'The block, with a face coming out of it', slow: 'The block, with a face coming out of it', neck: 'A laughing face on a neck that is still rough', fine: 'A roughed out face, its wrinkles, moustache and eyes still to be cut', plain: 'The root, with flat marks across it', rock: 'The root, with rough bites in it', khail: 'The root, with thin grooves in it', done: 'A laughing face, the roots standing up as its hair', beard: 'The carved head upside down, its hair hanging as a beard' };
  var PARTS = [[[340, 394, 134, 45]], [[340, 573, 108, 108]], [[340, 816, 160, 172]], [[206, 573, 76, 170], [474, 573, 76, 170]], [[340, 698, 116, 72]], [[279, 524, 45, 32], [401, 524, 45, 32]]];
  function edge(y) {
    for (var i = 1; i < EDGE.length; i += 1) if (y <= EDGE[i][0]) { var a = EDGE[i - 1], b = EDGE[i]; return a[1] + (b[1] - a[1]) * Math.max(0, y - a[0]) / (b[0] - a[0]); }
    return EDGE[EDGE.length - 1][1];
  }
  function eye(x, y) { return y > 488 && y < 560 && Math.abs(Math.abs(x - W / 2) - 61) < 46; }
  function show() {
    pen.clearRect(0, 0, W, H);
    pen.drawImage(pictures[3], 0, 0, W, H);
    if (done) return;
    pen.drawImage(layers[2], 0, 0);
    pen.drawImage(layers[1], 0, 0);
    pen.drawImage(layers[0], 0, 0);
    pen.globalCompositeOperation = 'source-atop';
    pen.drawImage(marks, 0, 0);
    pen.globalCompositeOperation = 'source-over';
  }
  function say(key) {
    if (words.getAttribute('data-k') === key) return;
    words.setAttribute('data-k', key);
    var line = words.querySelector('[data-c="' + key + '"]').cloneNode(true);
    line.querySelectorAll('button').forEach(function (n) { n.remove(); });
    var shown = getComputedStyle(words.querySelector('.by-hand')).display !== 'none';
    line.querySelectorAll(shown ? '.by-finger' : '.by-hand').forEach(function (n) { n.remove(); });
    canvas.setAttribute('aria-label', SEEN[key]);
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
  function clear(x, y) {
    var side = x < W / 2 ? -1 : 1, out = edge(y) - 6, c = layers[0].getContext('2d');
    if (y < 420 || Math.abs(x - W / 2) + R < out) return;
    c.clearRect(side < 0 ? 0 : W / 2 + out, y - R * 0.9, W / 2 - out, R * 1.8);
  }
  function mark(x, y, angle, name) {
    if (y < 400 || Math.abs(x - W / 2) > edge(y) + 24) return;
    var c = marks.getContext('2d'), light = 'rgba(255, 236, 190, ', dark = 'rgba(58, 32, 14, ', shade;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    if (name === 'plain') {
      shade = c.createLinearGradient(-26, 0, 26, 0);
      shade.addColorStop(0, light + '0.55)'); shade.addColorStop(0.75, light + '0.12)'); shade.addColorStop(1, dark + '0.5)');
      c.fillStyle = shade;
      c.fillRect(-26, -34, 52, 68);
      c.strokeStyle = dark + '0.45)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-26, -34); c.lineTo(26, -34); c.moveTo(-26, 34); c.lineTo(26, 34); c.stroke();
    } else if (name === 'rock') {
      shade = c.createRadialGradient(-7, -8, 3, 0, 0, 27);
      shade.addColorStop(0, dark + '0.5)'); shade.addColorStop(0.7, dark + '0.14)'); shade.addColorStop(1, light + '0.6)');
      c.fillStyle = shade;
      c.beginPath();
      for (var i = 0; i < 8; i += 1) { var q = i / 8 * 6.283, k = 20 + 9 * Math.abs(Math.sin(i * 2.1 + x * 0.11 + y * 0.07)); c.lineTo(Math.cos(q) * k, Math.sin(q) * k); }
      c.closePath(); c.fill();
    } else {
      c.lineCap = 'round';
      c.lineWidth = 9; c.strokeStyle = dark + '0.5)';
      c.beginPath(); c.moveTo(-15, 0); c.quadraticCurveTo(0, 4, 15, 0); c.stroke();
      c.lineWidth = 2.5; c.strokeStyle = light + '0.75)';
      c.beginPath(); c.moveTo(-15, 5.5); c.quadraticCurveTo(0, 9.5, 15, 5.5); c.stroke();
    }
    c.restore();
  }
  function stamp(x, y, angle, speed, plainly) {
    if (done) return;
    var of = TOOLS[tool], level = of.level, r = of.r, cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), at = before[cy * NX + cx] || 0, on = y > 330 && Math.abs(x - W / 2) < edge(y) + 40;
    if (tool === 'khail' && at === 2 && eye(x, y) && speed > 0.5) {
      if (!slipped) for (var s = -3; s <= 3; s += 1) mark(x + Math.cos(angle) * s * 16, y + Math.sin(angle) * s * 16, angle, 'khail');
      slipped = true;
      return;
    }
    if (at === level) {
      right += 1;
      for (var l = 0; l <= level; l += 1) gouge(layers[l], x, y, r + (level - l) * 4, angle);
      if (level > 0) gouge(marks, x, y, r, angle);
      if (!level) clear(x, y);
      for (var j = -2; j <= 2; j += 1) for (var i = -2; i <= 2; i += 1) {
        var X = cx + i, Y = cy + j, mx = (X + 0.5) * CELL, my = (Y + 0.5) * CELL;
        if (X < 0 || Y < 0 || X >= NX || Y >= NY || Math.hypot(mx - x, my - y) > r * 0.95 || before[Y * NX + X] !== level) continue;
        cut[Y * NX + X] = level + 1;
      }
    } else if (on) wrong += 1;
    since += 1;
    if (!plainly && (since * 16 >= of.step || since === 1) && !(level === 2 && at === 2 && eye(x, y))) { since = 0; mark(x, y, angle, tool); }
  }
  function take(name, speak) {
    tool = name;
    rack.forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-tool') === name)); });
    if (speak) kit.say(fig.querySelector('[data-tool="' + name + '"]').textContent.replace(/\s+/g, ' ').trim() + ' is in your hand.');
  }
  function tidy() {
    layers.forEach(function (layer, at) {
      var c = layer.getContext('2d'), image = c.getImageData(0, 0, W, H), d = image.data, x, y, side;
      if (!at) for (y = 430; y < H; y += 1) for (side = -1; side <= 1; side += 2) {
        var rim = edge(y), held = 0, all = 0;
        for (x = Math.round(rim * 0.72); x < rim * 0.98; x += 1) { all += 1; if (d[(y * W + W / 2 + side * x) * 4 + 3] > 90) held += 1; }
        if (held < all / 2) for (x = Math.round(rim * 0.8); x < W / 2; x += 1) d[(y * W + W / 2 + side * x) * 4 + 3] = 0;
      }
      var S = 5, nx = W / S, ny = H / S, seen = new Uint8Array(nx * ny);
      function ink(n) { return d[((Math.floor(n / nx) * S + 2) * W + (n % nx) * S + 2) * 4 + 3] > 60; }
      for (var n = 0; n < seen.length; n += 1) {
        if (seen[n] || !ink(n)) continue;
        var bit = [n], k = 0;
        seen[n] = 1;
        while (k < bit.length) {
          var m = bit[k], mx = m % nx;
          k += 1;
          [mx > 0 ? m - 1 : -1, mx < nx - 1 ? m + 1 : -1, m - nx, m + nx].forEach(function (q) { if (q >= 0 && q < seen.length && !seen[q] && ink(q)) { seen[q] = 1; bit.push(q); } });
        }
        if (bit.length < 90) bit.forEach(function (q) { seen[q] = 2; });
      }
      for (y = 300; y < H; y += 1) for (x = 0; x < W; x += 1) {
        var cell = Math.floor(y / S) * nx + Math.floor(x / S);
        if (seen[cell] === 2 || (!seen[cell] && loose(seen, cell, nx))) d[(y * W + x) * 4 + 3] = 0;
      }
      c.putImageData(image, 0, 0);
    });
  }
  function loose(seen, cell, nx) {
    for (var j = -1; j <= 1; j += 1) for (var i = -1; i <= 1; i += 1) if (seen[cell + j * nx + i] === 1) return false;
    return true;
  }
  function look() {
    var all = 0, one = 0, two = 0, three = 0, eyes = 0, open = 0, neck = 0, bare = 0;
    cut.forEach(function (v, n) {
      var x = (n % NX + 0.5) * CELL, y = (Math.floor(n / NX) + 0.5) * CELL;
      if (y > 745 && Math.abs(x - 340) < 105) { neck += 1; if (v > 0) bare += 1; }
      if (Math.pow((x - 340) / 148, 2) + Math.pow((y - 555) / 192, 2) > 1) return;
      all += 1;
      if (v > 0) one += 1;
      if (v > 1) two += 1;
      if (v > 2) three += 1;
      if (eye(x, y)) { eyes += 1; if (v > 2) open += 1; }
    });
    return { one: one / all, two: two / all, three: three / all, eyes: open / eyes, neck: bare / neck };
  }
  function tell() {
    var f = look();
    var face = f.three > 0.74 && f.eyes > 0.7, off = wrong > 0 && right < wrong * 0.25;
    if (!done && face && f.neck > 0.6) { done = true; show(); }
    set();
    say(done ? 'done' : slipped ? 'slow' : off ? tool : face ? 'neck' : f.two > 0.62 ? 'fine' : f.two > 0.12 ? 'deep' : f.one > 0.25 ? 'block' : 'up');
    right = 0; wrong = 0;
  }
  function set() {
    turner.classList.toggle('lying', way === 'lying');
    turner.classList.toggle('over', way === 'over');
    live.classList.toggle('up', way === 'up' && !done);
    turned.textContent = way === 'lying' ? 'Turn it a quarter' : way === 'over' ? 'Turn it back' : done ? 'Turn it right over' : 'Lay it down again';
  }
  function turn() {
    way = way !== 'up' ? 'up' : done ? 'over' : 'lying';
    set();
    if (way === 'up') tell(); else say(done ? 'beard' : cut.some(Boolean) ? 'laid' : 'hang');
  }
  function fresh() {
    cut = []; for (var i = 0; i < NX * NY; i += 1) cut.push(0);
    before = cut.slice(); part = 0; right = 0; wrong = 0; since = 0; last = null; done = false; slipped = false; way = 'lying';
    layers.forEach(function (layer, at) { var c = layer.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(pictures[at], 0, 0, W, H); });
    marks.getContext('2d').clearRect(0, 0, W, H);
    take('plain', false);
    set();
    show();
    say('hang');
  }
  function next() {
    if (way !== 'up') { turn(); if (!done) return; }
    if (done) return;
    var level = Math.min(2, Math.floor(part / 3)), eyes = part >= 9, zones = eyes ? PARTS[5] : [[0, 1], [3], [2, 4]][part % 3].reduce(function (all, n) { return all.concat(PARTS[n]); }, []), name = ['plain', 'rock', 'khail'][level];
    var shut = level === 2 && !eyes ? cut.slice() : null, kept = document.createElement('canvas');
    kept.width = W; kept.height = H; kept.getContext('2d').drawImage(layers[2], 0, 0);
    take(name, false);
    slipped = false;
    before = cut.slice();
    zones.forEach(function (z) {
      var close = level === 2 ? 26 : 30, n = 0;
      for (var y = z[1] - z[3]; y <= z[1] + z[3]; y += close) for (var x = z[0] - z[2]; x <= z[0] + z[2]; x += close) { stamp(x + (n % 3) * 4, y, (n % 5) * 0.12 - 0.24, 0, true); n += 1; if (n % (level === 2 ? 2 : 3) === 0 && !eyes) mark(x + (n % 4) * 5, y + (n % 7) * 3, (n % 5) * 0.2 - 0.4, name); }
    });
    if (shut) {
      var c = layers[2].getContext('2d');
      c.save();
      c.beginPath();
      [279, 401].forEach(function (x) { c.moveTo(x + 52, 524); c.ellipse(x, 524, 52, 40, 0, 0, 6.2832); });
      c.clip();
      c.clearRect(0, 0, W, H);
      c.drawImage(kept, 0, 0);
      c.restore();
      cut = cut.map(function (v, n) { return eye((n % NX + 0.5) * CELL, (Math.floor(n / NX) + 0.5) * CELL) ? Math.min(2, shut[n]) : v; });
    }
    part += 1;
    right = 1; wrong = 0;
    tidy();
    if (part > 9) { done = true; set(); }
    show();
    tell();
    if (!done && part < 3) say('up');
    if (!done && part === 3) say('block');
    if (!done && part === 6) say('fine');
  }
  function spot(event) { var b = canvas.getBoundingClientRect(); return { x: (event.clientX - b.left) / b.width * W, y: (event.clientY - b.top) / b.height * H, t: event.timeStamp }; }
  canvas.addEventListener('pointerdown', function (event) {
    if (way !== 'up' || done || event.button || (event.pointerType === 'touch' && !live.classList.contains('cutting'))) return;
    canvas.setPointerCapture(event.pointerId);
    before = cut.slice(); slipped = false; right = 0; wrong = 0; since = 0; last = spot(event);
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
  function up() { if (!last) return; last = null; tidy(); show(); tell(); }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  turned.addEventListener('click', turn);
  fig.querySelector('[data-act="cut"]').addEventListener('click', next);
  fig.querySelector('[data-act="fresh"]').addEventListener('click', fresh);
  rack.forEach(function (button) {
    button.addEventListener('click', function () {
      take(button.getAttribute('data-tool'), true);
      if (window.matchMedia('(pointer: coarse)').matches && !live.classList.contains('cutting')) chisel.click();
    });
  });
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
