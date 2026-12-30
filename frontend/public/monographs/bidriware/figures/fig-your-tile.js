BP.figure('fig-your-tile', function (fig, kit) {
  'use strict';
  var PATH = '/monographs/bidriware/drawings/';
  var stage = fig.querySelector('.yt-stage');
  var canvas = fig.querySelector('canvas');
  var take = fig.querySelector('[data-take]');
  var hand = fig.querySelector('[data-hand]');
  var panel = fig.querySelector('[data-acts]');
  var tabs = Array.prototype.slice.call(fig.querySelectorAll('[data-step]'));
  var rows = Array.prototype.slice.call(fig.querySelectorAll('[data-row]'));
  var whole = fig.querySelector('[data-a="whole"]');
  var paper = getComputedStyle(fig);
  var DARK = paper.getPropertyValue('--dye-bidri-black').trim();
  var LIGHT = paper.getPropertyValue('--photo-ink-1').trim();
  var SIDE = 1000, EDGE = 68, TILE = 864;
  var WHOLE = ['Cut a flower for me', 'Hammer it all in', 'File it all level', 'Lower it into the bath'];
  var HINT = [
    'Press on the tile and draw. The line shows pale where the metal is cut.',
    'The wire lies on your lines. Rub along them: each blow drives it in.',
    'Rub the file over the tile until the black is gone.',
    'Pull the tile down into the bath, or press the button.'
  ];
  var view = canvas.getContext('2d');
  var art = {};
  var marks = [], step = 0, busy = 0, down = null, spot = { x: 520, y: 560 }, level = SIDE, bathed = false, blow = 0, awake = false, queued = 0;
  function sheet(w, h) { var one = document.createElement('canvas'); one.width = w || TILE; one.height = h || w || TILE; return one; }
  var cut = sheet(), driven = sheet(), filed = sheet(), work = sheet(), face = sheet();
  var cutPen = cut.getContext('2d'), drivenPen = driven.getContext('2d'), filedPen = filed.getContext('2d'), workPen = work.getContext('2d'), facePen = face.getContext('2d');
  var cells = [];
  function clean() {
    [cutPen, drivenPen, filedPen].forEach(function (pen) { pen.clearRect(0, 0, TILE, TILE); });
    marks = []; cells = []; level = SIDE; bathed = false;
    for (var i = 0; i < 196; i += 1) cells.push(0);
    border();
  }
  function nick(ax, ay, bx, by, width, mine) {
    var far = Math.hypot(bx - ax, by - ay), parts = Math.max(1, Math.round(far / 9));
    cutPen.strokeStyle = LIGHT; cutPen.lineCap = 'round';
    for (var i = 0; i < parts; i += 1) {
      var from = i / parts, to = (i + 0.92) / parts, sway = ((marks.length * 7 + i * 13) % 5) / 5;
      cutPen.lineWidth = width * (0.84 + sway * 0.3);
      cutPen.beginPath();
      cutPen.moveTo(ax + (bx - ax) * from, ay + (by - ay) * from);
      cutPen.lineTo(ax + (bx - ax) * to, ay + (by - ay) * to);
      cutPen.stroke();
    }
    if (mine) marks.push({ x: (ax + bx) / 2, y: (ay + by) / 2, in: false });
  }
  function path(points, width, mine) { for (var i = 1; i < points.length; i += 1) nick(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1], width, mine); }
  function border() {
    var a = 26, b = 84, n = 14, i, s = (TILE - b * 2) / n, m = (a + b) / 2;
    [a, b].forEach(function (d) { path([[d, d], [TILE - d, d], [TILE - d, TILE - d], [d, TILE - d], [d, d]], 5, true); });
    for (i = 0; i < n; i += 1) {
      var p = b + i * s, q = p + s / 2, r = p + s;
      [[p, a + 9, q, b - 9, r, a + 9], [p, TILE - a - 9, q, TILE - b + 9, r, TILE - a - 9]].forEach(function (z) { path([[z[0], z[1]], [z[2], z[3]], [z[4], z[5]]], 6, true); });
      [[a + 9, p, b - 9, q, a + 9, r], [TILE - a - 9, p, TILE - b + 9, q, TILE - a - 9, r]].forEach(function (z) { path([[z[0], z[1]], [z[2], z[3]], [z[4], z[5]]], 6, true); });
    }
    [[m, m], [TILE - m, m], [m, TILE - m], [TILE - m, TILE - m]].forEach(function (c) { path([[c[0] - 13, c[1]], [c[0], c[1] - 13], [c[0] + 13, c[1]], [c[0], c[1] + 13], [c[0] - 13, c[1]]], 6, true); });
  }
  function flower() {
    var lines = [], i, t, line, cx = 432, cy = 318;
    function around(way, far) { return [cx + Math.cos(way) * far, cy + Math.sin(way) * far]; }
    for (i = 0; i < 8; i += 1) {
      var way = (i / 8) * Math.PI * 2 - Math.PI / 2;
      line = [];
      for (t = 0; t <= 24; t += 1) line.push(around(way + (t / 24 - 0.5) * 0.76, 58 + 134 * Math.pow(Math.sin(Math.PI * t / 24), 0.5)));
      lines.push(line);
      [[-0.15, 88, 148], [0, 74, 172], [0.15, 88, 148]].forEach(function (v) { lines.push([around(way + v[0], v[1]), around(way + v[0] * 0.8, v[2])]); });
    }
    [48, 34, 14].forEach(function (r) { line = []; for (t = 0; t <= 24; t += 1) line.push(around(t / 12 * Math.PI, r)); lines.push(line); });
    line = []; for (t = 0; t <= 20; t += 1) line.push([cx + Math.sin(t / 20 * Math.PI * 1.3) * 14, 514 + t * 11.6]); lines.push(line);
    [-1, 1].forEach(function (side) {
      var rootY = side < 0 ? 712 : 652, up = [], low = [];
      function on(u) { return [cx + 8 + side * u * 262, rootY - u * 96 - Math.sin(u * Math.PI) * 16]; }
      for (t = 0; t <= 16; t += 1) { var p = on(t / 16), swell = Math.sin(Math.PI * t / 16) * 42; up.push([p[0], p[1] - swell]); low.push([p[0], p[1] + swell]); }
      line = []; for (t = 0; t <= 14; t += 1) line.push(on(t / 16));
      lines.push(up, low, line);
      for (t = 4; t <= 12; t += 2) { var q = on(t / 16), rise = Math.sin(Math.PI * t / 16) * 30, lean = side * 16; lines.push([[q[0] + lean, q[1] - rise], q, [q[0] + lean, q[1] + rise]]); }
    });
    return lines;
  }
  function tint(mask, fill, x, y) {
    workPen.globalCompositeOperation = 'source-over'; workPen.clearRect(0, 0, TILE, TILE); workPen.drawImage(mask, x || 0, y || 0);
    workPen.globalCompositeOperation = 'source-in';
    if (typeof fill === 'string') { workPen.fillStyle = fill; workPen.fillRect(0, 0, TILE, TILE); } else workPen.drawImage(fill, 0, 0, TILE, TILE);
    workPen.globalCompositeOperation = 'source-over';
    return work;
  }
  function lay(mask, fill, x, y, strength) { facePen.globalAlpha = strength === undefined ? 1 : strength; facePen.drawImage(tint(mask, fill, x, y), 0, 0); facePen.globalAlpha = 1; }
  var part = sheet(), partPen = part.getContext('2d');
  function only(region, without) {
    partPen.globalCompositeOperation = 'source-over'; partPen.clearRect(0, 0, TILE, TILE);
    [[-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.4]].forEach(function (d) { partPen.drawImage(cut, without ? 0 : d[0], without ? 0 : d[1]); });
    partPen.globalCompositeOperation = without ? 'destination-out' : 'destination-in'; partPen.drawImage(region, 0, 0);
    return part;
  }
  function paintFace() {
    if (bathed) {
      facePen.drawImage(art.black, 0, 0, TILE, TILE);
      partPen.globalCompositeOperation = 'source-over'; partPen.clearRect(0, 0, TILE, TILE);
      [[-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.4]].forEach(function (d) { partPen.drawImage(cut, d[0], d[1]); });
      lay(part, DARK, 1.5, 2); lay(part, art.polished);
      return;
    }
    facePen.drawImage(art.passing, 0, 0, TILE, TILE);
    if (step === 0) { lay(cut, DARK, -2.4, -2.4, 0.9); lay(cut, art.smoothed); }
    else {
      var loose = only(driven, true);
      lay(loose, DARK, 5, 6, 0.55); lay(loose, art.polished); lay(loose, LIGHT, -1.5, -1.5, 0.35);
      var home = only(driven, false);
      lay(home, DARK, 1.4, 1.6, 0.8); lay(home, art.hammered);
    }
    if (step >= 2) {
      lay(filed, art.smoothed);
      partPen.globalCompositeOperation = 'source-over'; partPen.clearRect(0, 0, TILE, TILE); partPen.drawImage(cut, 0, 0);
      partPen.globalCompositeOperation = 'destination-in'; partPen.drawImage(filed, 0, 0);
      lay(part, art.polished, 0, 0, 0.34);
    }
  }
  function render() {
    queued = 0;
    if (!awake) return;
    paintFace();
    view.setTransform(1, 0, 0, 1, 0, 0);
    view.drawImage(art.bed, 0, 0, SIDE, SIDE);
    view.drawImage(face, EDGE, EDGE);
    view.strokeStyle = LIGHT; view.globalAlpha = 0.35; view.lineWidth = 2; view.strokeRect(EDGE, EDGE, TILE, TILE); view.globalAlpha = 1;
    if (level < SIDE) {
      view.save(); view.beginPath(); view.moveTo(0, SIDE); view.lineTo(0, level);
      for (var x = 0; x <= SIDE; x += 20) view.lineTo(x, level + Math.sin(x / 47 + level / 30) * 5 + Math.sin(x / 19) * 2.5);
      view.lineTo(SIDE, SIDE); view.closePath();
      view.shadowColor = DARK; view.shadowBlur = 26; view.shadowOffsetY = -8; view.fillStyle = DARK; view.fill(); view.shadowColor = 'transparent'; view.clip();
      for (var y = level - 8; y < SIDE; y += 540) view.drawImage(art.mud, 0, 0, 1100, 560, -20, y, 1100, 560);
      view.lineWidth = 7; view.strokeStyle = LIGHT; view.globalAlpha = 0.3; view.stroke(); view.restore();
    }
    if (take.hidden && !bathed && step < 3) tool();
  }
  function tool() {
    var tx = spot.x, ty = spot.y;
    if (step === 2) { view.save(); view.translate(tx, ty); view.rotate(-0.12); view.shadowColor = DARK; view.shadowBlur = 18; view.shadowOffsetY = 12; view.drawImage(art.file, -250, -44, 700, 88); view.restore(); return; }
    var size = 0.86, up = down ? 0 : 16;
    view.save(); view.globalAlpha = 0.5; view.fillStyle = DARK; view.filter = 'blur(12px)'; view.beginPath(); view.ellipse(tx + 74, ty + 4 - up, 86, 26, -0.3, 0, 7); view.fill(); view.restore();
    view.drawImage(hand, tx - 355 * size, ty - 582 * size - up, 600 * size, 640 * size);
    if (step === 1) { view.save(); view.translate(tx + 6, ty - 372 * size - up - blow * 90); view.rotate(blow * 0.12); view.drawImage(art.hammer, -110, -218, 560, 230); view.restore(); }
  }
  function draw() { if (!queued) queued = requestAnimationFrame(render); }
  function strike(x, y) {
    drivenPen.fillStyle = LIGHT; drivenPen.beginPath(); drivenPen.arc(x, y, 44, 0, 7); drivenPen.fill();
    marks.forEach(function (mark) { if (!mark.in && Math.hypot(mark.x - x, mark.y - y) < 44) mark.in = true; });
  }
  function rub(x, y) {
    filedPen.save(); filedPen.translate(x - 40, y); filedPen.rotate(-0.12); filedPen.fillStyle = LIGHT; filedPen.shadowColor = LIGHT; filedPen.shadowBlur = 12; filedPen.fillRect(-190, -36, 330, 72); filedPen.restore();
    cells.forEach(function (done, i) { if (!done) { var cx = (i % 14 + 0.5) * TILE / 14, cy = (Math.floor(i / 14) + 0.5) * TILE / 14; if (Math.abs(cx - x + 40) < 200 && Math.abs(cy - y) < 62) cells[i] = 1; } });
  }
  function share() {
    var list = step === 1 ? marks : cells;
    return list.filter(function (one) { return step === 1 ? one.in : one; }).length / Math.max(1, list.length);
  }
  function paintTabs() {
    tabs.forEach(function (tab, i) { tab.setAttribute('aria-pressed', String(i === step)); });
    rows.forEach(function (row, i) { row.classList.toggle('on', i === step); });
    whole.textContent = WHOLE[step]; whole.disabled = bathed && level >= SIDE;
    fig.setAttribute('data-at', bathed ? 'done' : String(step));
  }
  function told(text) { kit.say(text); canvas.setAttribute('aria-label', 'Your tile. ' + text); }
  function go(next) {
    if (busy) { cancelAnimationFrame(busy); busy = 0; }
    level = SIDE;
    if (next === 0) { drivenPen.clearRect(0, 0, TILE, TILE); marks.forEach(function (mark) { mark.in = false; }); }
    if (next < 3) bathed = false;
    if (next < 2) { filedPen.clearRect(0, 0, TILE, TILE); cells = cells.map(function () { return 0; }); }
    if (next >= 2) { drivenPen.fillStyle = LIGHT; drivenPen.fillRect(0, 0, TILE, TILE); }
    if (next === 1) { drivenPen.clearRect(0, 0, TILE, TILE); marks.forEach(function (mark) { mark.in = false; }); }
    if (next >= 3) { filedPen.fillStyle = LIGHT; filedPen.fillRect(0, 0, TILE, TILE); }
    if (next === 2 && step === 3) { filedPen.clearRect(0, 0, TILE, TILE); cells = cells.map(function () { return 0; }); }
    step = next; spot = step === 2 ? { x: 560, y: 760 } : { x: 560, y: 700 };
    paintTabs(); told(HINT[step]); draw();
  }
  function run(time, each, end) {
    if (busy) cancelAnimationFrame(busy);
    if (kit.reduced()) { busy = 0; each(1); render(); end(); return; }
    var from = 0;
    (function tick(now) {
      if (!from && now) from = now;
      var at = now ? Math.min(1, (now - from) / time) : 0;
      each(at); draw();
      if (at < 1) busy = requestAnimationFrame(tick); else { busy = 0; end(); draw(); }
    }(0));
  }
  function bathe() {
    var start = level;
    told('Going down into the hot earth.');
    run(3800, function (at) {
      if (at < 0.38) level = start + (30 - start) * (at / 0.38);
      else if (at < 0.6) { level = 30; bathed = true; } else { bathed = true; level = 30 + (SIDE - 30) * ((at - 0.6) / 0.4); }
    }, function () { level = SIDE; bathed = true; paintTabs(); told('Out of the bath: the metal has gone black, and your silver has kept its colour.'); });
  }
  function doWhole() {
    if (busy) return;
    if (step === 0) {
      var lines = flower(), flat = [], done = 0;
      lines.forEach(function (line) { for (var i = 1; i < line.length; i += 1) flat.push([line[i - 1], line[i]]); });
      told('Cutting a flower.');
      run(3600, function (at) { var to = Math.round(at * flat.length); for (; done < to; done += 1) nick(flat[done][0][0], flat[done][0][1], flat[done][1][0], flat[done][1][1], 5.6, true); if (done) spot = { x: flat[done - 1][1][0] + EDGE, y: flat[done - 1][1][1] + EDGE }; }, function () { told('The flower is cut. Add to it, or lay the wire.'); });
    } else if (step === 1) {
      var next = 0;
      run(3000, function (at) { var to = Math.round(at * marks.length); for (; next < to; next += 1) strike(marks[next].x, marks[next].y); if (next) spot = { x: marks[next - 1].x + EDGE, y: marks[next - 1].y + EDGE }; blow = Math.abs(Math.sin(at * 60)); }, function () { blow = 0; finished(); });
    } else if (step === 2) {
      run(2600, function (at) { var row = Math.min(11, Math.floor(at * 12)), along = at * 12 - row; for (var r = 0; r <= row; r += 1) { var y = 36 + r * 72; var x = r < row ? TILE : along * TILE; for (var c = 60; c <= x + 100; c += 150) rub(c, y); spot = { x: x + EDGE, y: y + EDGE }; } }, finished);
    } else if (!bathed) bathe();
  }
  function finished() {
    if (step === 1) { drivenPen.fillStyle = LIGHT; drivenPen.fillRect(0, 0, TILE, TILE); marks.forEach(function (mark) { mark.in = true; }); told('Every wire is home. Now file it level.'); }
    if (step === 2) { filedPen.fillStyle = LIGHT; filedPen.fillRect(0, 0, TILE, TILE); cells = cells.map(function () { return 1; }); told('Level. Silver and metal are both pale, and the drawing is all but gone. Only the bath can bring it back.'); }
    draw();
  }
  function at(event) { var box = canvas.getBoundingClientRect(); return { x: (event.clientX - box.left) / box.width * SIDE, y: (event.clientY - box.top) / box.height * SIDE }; }
  function inside(p) { return Math.max(8, Math.min(TILE - 8, p)); }
  function touch(p, first) {
    var x = inside(p.x - EDGE), y = inside(p.y - EDGE), ox = inside(down.x - EDGE), oy = inside(down.y - EDGE), far = Math.hypot(x - ox, y - oy);
    if (step === 0) { if (!first && far < 5) return false; nick(first ? x - 1 : ox, first ? y : oy, x, y, 7, true); }
    if (step === 1 || step === 2) { var n = Math.max(1, Math.ceil(far / (step === 1 ? 20 : 6))); for (var i = 1; i <= n; i += 1) (step === 1 ? strike : rub)(ox + (x - ox) * i / n, oy + (y - oy) * i / n); blow = Math.abs(Math.sin((x + y) / 26)); }
    if (step === 3 && !bathed) { level = Math.max(30, Math.min(SIDE, SIDE - (p.y - down.from) * 1.7)); }
    return true;
  }
  canvas.addEventListener('pointerdown', function (event) {
    if (!take.hidden || busy || !awake || event.button) return;
    event.preventDefault(); canvas.setPointerCapture(event.pointerId);
    var p = at(event); down = { x: p.x, y: p.y, from: p.y }; spot = p; touch(p, true); draw();
  });
  canvas.addEventListener('pointermove', function (event) {
    if (!take.hidden || busy) return;
    var p = at(event);
    if (!down) { if (event.pointerType === 'mouse') { spot = p; draw(); } return; }
    if (touch(p, false)) { down.x = p.x; down.y = p.y; }
    spot = p; draw();
  });
  function up() {
    if (!down) return;
    down = null; blow = 0;
    if (step === 0) told('Cut. Go on drawing, or lay the wire.');
    else if (step === 3) { if (!bathed) bathe(); }
    else if (share() > 0.94) finished();
    else told(Math.round(share() * 100) + (step === 1 ? ' per cent of the wire is in. Go on, or let the button finish it.' : ' per cent of the tile is level. Go on, or let the button finish it.'));
    draw();
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  tabs.forEach(function (tab, i) { tab.addEventListener('click', function () { begin(); if (i !== step || bathed) go(i); }); });
  whole.addEventListener('click', function () { begin(); doWhole(); });
  fig.querySelector('[data-a="new"]').addEventListener('click', function () { begin(); clean(); go(0); told('A new tile. ' + HINT[0]); });
  fig.querySelector('[data-a="save"]').addEventListener('click', function () {
    paintFace();
    face.toBlob(function (blob) { var link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'my-bidri-tile.png'; link.click(); setTimeout(function () { URL.revokeObjectURL(link.href); }, 4000); kit.say('Your tile is saved as a picture, my-bidri-tile.png.'); }, 'image/png');
  });
  function begin() { if (take.hidden) return; take.hidden = true; stage.classList.add('at-work'); told(HINT[step]); draw(); }
  take.addEventListener('click', function () { begin(); whole.focus({ preventScroll: true }); });
  function picture(name, file) { return new Promise(function (done, failed) { var one = new Image(); one.onload = function () { art[name] = one; done(); }; one.onerror = failed; one.src = PATH + file; }); }
  hand.loading = 'eager';
  Promise.all([picture('smoothed', 'tile-smoothed-900.webp'), picture('passing', 'tile-passing-black-900.webp'), picture('black', 'tile-black-900.webp'), picture('hammered', 'silver-hammered-900.webp'), picture('polished', 'silver-polished-900.webp'), picture('bed', 'bed-of-wax-1000.webp'), picture('mud', 'soil-bath-1100.webp'), picture('hammer', 'hammer-560.webp'), picture('file', 'flat-file-760.webp'), hand.decode()]).then(function () {
    awake = true; clean(); panel.hidden = false; take.hidden = false; stage.classList.add('awake'); paintTabs(); render();
  }).catch(function (error) { console.error('KalaVigyan figure fig-your-tile', error); });
});
