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
  var bands = Array.prototype.slice.call(fig.querySelectorAll('[data-band]')), bench = fig.querySelector('.fig-body');
  var whole = fig.querySelector('[data-a="whole"]'), next = fig.querySelector('[data-a="next"]'), all = fig.querySelector('[data-a="all"]');
  var paper = getComputedStyle(fig);
  var DARK = paper.getPropertyValue('--dye-bidri-black').trim();
  var LIGHT = paper.getPropertyValue('--photo-ink-1').trim(), CARD = paper.getPropertyValue('--dye-bdr-card').trim(), LEAD = paper.getPropertyValue('--dye-bdr-lead').trim();
  var EDGE = 68, W = 1720, H = 800, TW = 1584, TH = 664, SPOTS = [0, 1, 2, 3, 4].map(function (n) { return [84 + 283.2 * (n + 0.5), 92, 0.2268]; });
  var PLANT = document.getElementById('fig-poppy-bath-p').getAttribute('d'), MID = 600, HEAD = 76, SIZE = 'wide-1584';
  var CUT = 4, WIRE = 5, FILE = 6, DIP = 7, LAST = 9;
  var DO = ['Pour again', 'Open the mould again', 'Smooth it again', 'Blacken it again', 'Cut the flowers for me', 'Hammer it all in', 'File it all level', 'Lower it into the bath', 'Dry it again', 'Oil it again'];
  var SPAN = [3400, 2200, 2600, 2400, 0, 0, 0, 0, 2200, 2600];
  var HINT = [
    'The metal runs into the mould and fills it.',
    'The metal has set. The mould is open, and the casting lies there, rough and grey.',
    'Smoothed. The metal is pale and bright.',
    'Black for now. On this ground every cut will show.',
    'Your turn: press on the tile and draw. The line shows pale where the metal is cut.',
    'The wire lies on your lines. Rub along them: each blow drives it in.',
    'Rub the file over the tile until the black is gone.',
    'Pull the tile down into the bath, or press the button.',
    'Out of the bath and dry. The black is still dull.',
    'Oiled. The black is deep, and the silver stands bright on it. Your tile is finished.'
  ];
  var view = canvas.getContext('2d');
  var art = {};
  var marks = [], step = LAST, part = 1, busy = 0, drawn = false, line = 0, down = null, spot = { x: 860, y: 460 }, level = 800, bathed = false, blow = 0, awake = false, queued = 0, swipe = null;
  function sheet() { var one = document.createElement('canvas'); one.width = TW; one.height = TH; return one; }
  var cut = sheet(), driven = sheet(), filed = sheet(), work = sheet(), face = sheet(), own = sheet(), lit = sheet();
  var cutPen = cut.getContext('2d'), drivenPen = driven.getContext('2d'), filedPen = filed.getContext('2d'), workPen = work.getContext('2d'), facePen = face.getContext('2d'), ownPen = own.getContext('2d'), litPen = lit.getContext('2d');
  var cells = [];
  function clean() {
    [cutPen, drivenPen, filedPen, ownPen].forEach(function (pen) { pen.clearRect(0, 0, TW, TH); });
    marks = []; cells = []; level = H; bathed = false; drawn = false;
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
  function trace(ax, ay, bx, by) { ownPen.strokeStyle = LIGHT; ownPen.lineCap = 'round'; ownPen.lineWidth = 11; ownPen.beginPath(); ownPen.moveTo(ax, ay); ownPen.lineTo(bx, by); ownPen.stroke(); }
  function path(points, width, mine) { for (var i = 1; i < points.length; i += 1) { nick(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1], width, mine); trace(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]); } }
  function border() {
    var a = 26, b = 84, m = 55;
    [a, b].forEach(function (d) { path([[d, d], [TW - d, d], [TW - d, TH - d], [d, TH - d], [d, d]], 5, true); });
    function teeth(far, put) { var n = Math.round((far - b * 2) / 49.7), s = (far - b * 2) / n; for (var i = 0; i < n; i += 1) put(b + i * s, b + (i + 0.5) * s, b + (i + 1) * s); }
    teeth(TW, function (p, q, r) { path([[p, a + 9], [q, b - 9], [r, a + 9]], 6, true); path([[p, TH - a - 9], [q, TH - b + 9], [r, TH - a - 9]], 6, true); });
    teeth(TH, function (p, q, r) { path([[a + 9, p], [b - 9, q], [a + 9, r]], 6, true); path([[TW - a - 9, p], [TW - b + 9, q], [TW - a - 9, r]], 6, true); });
    [[m, m], [TW - m, m], [m, TH - m], [TW - m, TH - m]].forEach(function (c) { path([[c[0] - 13, c[1]], [c[0], c[1] - 13], [c[0] + 13, c[1]], [c[0], c[1] + 13], [c[0] - 13, c[1]]], 6, true); });
  }
  function contours() {
    var all = [], line = [], x = 0, y = 0;
    PLANT.replace(/([Mlz])([^Mlz]*)/g, function (whole, letter, rest) {
      var n = (rest.match(/-?\d*\.?\d+/g) || []).map(Number), i = 0;
      if (letter === 'M') { line = [[n[0], n[1]]]; x = n[0]; y = n[1]; all.push(line); i = 2; }
      for (; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; line.push([x, y]); }
      if (letter === 'z') { line.push(line[0]); x = line[0][0]; y = line[0][1]; }
    });
    return all;
  }
  function placed(p, spot) { return [(p[0] - MID) * spot[2] + spot[0], (p[1] - HEAD) * spot[2] + spot[1]]; }
  function flowers() {
    var lines = contours();
    return SPOTS.map(function (spot) {
      return lines.map(function (one) {
        var kept = [], last = null;
        one.forEach(function (p, i) { var q = placed(p, spot); if (!last || i === one.length - 1 || Math.hypot(q[0] - last[0], q[1] - last[1]) > 4) { kept.push(q); last = q; } });
        return kept;
      });
    });
  }
  function dig(spot) {
    var shape = new Path2D(PLANT);
    [cutPen, ownPen].forEach(function (pen) { pen.save(); pen.translate(spot[0], spot[1]); pen.scale(spot[2], spot[2]); pen.translate(-MID, -HEAD); pen.fillStyle = LIGHT; pen.fill(shape, 'evenodd'); pen.restore(); });
  }
  function plants() { flowers().forEach(function (plant, i) { plant.forEach(function (one) { path(one, 2.4, true); }); dig(SPOTS[i]); }); drawn = true; }
  function tint(mask, fill, x, y) {
    workPen.globalCompositeOperation = 'source-over'; workPen.clearRect(0, 0, TW, TH); workPen.drawImage(mask, x || 0, y || 0);
    workPen.globalCompositeOperation = 'source-in';
    if (typeof fill === 'string') { workPen.fillStyle = fill; workPen.fillRect(0, 0, TW, TH); } else workPen.drawImage(fill, 0, 0);
    workPen.globalCompositeOperation = 'source-over';
    return work;
  }
  function lay(mask, fill, x, y, strength) { facePen.globalAlpha = strength === undefined ? 1 : strength; facePen.drawImage(tint(mask, fill, x, y), 0, 0); facePen.globalAlpha = 1; }
  function shine(name, region) {
    litPen.globalCompositeOperation = 'source-over'; litPen.clearRect(0, 0, TW, TH); litPen.drawImage(own, 0, 0);
    litPen.globalCompositeOperation = 'source-in';
    if (region) litPen.drawImage(region, 0, 0);
    litPen.drawImage(art[name], 0, 0, TW, TH);
    facePen.drawImage(lit, 0, 0);
  }
  var part2 = sheet(), partPen = part2.getContext('2d');
  function only(region, without) {
    partPen.globalCompositeOperation = 'source-over'; partPen.clearRect(0, 0, TW, TH);
    [[-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.4]].forEach(function (d) { partPen.drawImage(cut, without ? 0 : d[0], without ? 0 : d[1]); });
    partPen.globalCompositeOperation = without ? 'destination-out' : 'destination-in'; partPen.drawImage(region, 0, 0);
    return part2;
  }
  function sweep(fill, share, back) {
    var far = TW * share;
    if (share <= 0) return;
    facePen.save(); facePen.beginPath(); facePen.moveTo(back ? TW : 0, 0);
    for (var y = 0; y <= TH; y += 12) { var x = far + Math.sin(y / 23) * 7 + Math.sin(y / 9) * 3; if (share >= 1) x = TW + 20; facePen.lineTo(back ? TW - x : x, y); }
    facePen.lineTo(back ? TW : 0, TH); facePen.closePath(); facePen.clip(); facePen.drawImage(fill, 0, 0); facePen.restore();
  }
  function lines() { partPen.globalCompositeOperation = 'source-over'; partPen.clearRect(0, 0, TW, TH); [[-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.4]].forEach(function (d) { partPen.drawImage(cut, d[0], d[1]); }); }
  function paintFace() {
    if (step === 0) {
      facePen.drawImage(art.floor, 0, 0);
      var radius = Math.hypot(TW, TH) * 1.02 * part;
      facePen.save(); facePen.beginPath();
      for (var turn = 0; turn <= 72; turn += 1) { var way = turn / 72 * Math.PI * 2, far = radius * (1 + 0.05 * Math.sin(way * 5 + part * 6) + 0.03 * Math.sin(way * 9)); facePen.lineTo(TW - 90 + Math.cos(way) * far, 80 + Math.sin(way) * far); }
      facePen.closePath(); facePen.shadowColor = LIGHT; facePen.shadowBlur = 10; facePen.fillStyle = LIGHT; facePen.fill(); facePen.clip(); facePen.shadowColor = 'transparent'; facePen.drawImage(art.molten, 0, 0); facePen.restore();
      return;
    }
    if (step === 1) { facePen.drawImage(art.molten, 0, 0); facePen.globalAlpha = Math.min(1, part * 1.8); facePen.drawImage(art.cast, 0, 0); facePen.globalAlpha = 1; return; }
    if (step === 2) { facePen.drawImage(art.cast, 0, 0); sweep(art.smoothed, part); return; }
    if (step === 3) { facePen.drawImage(art.smoothed, 0, 0); sweep(art.passing, part, true); return; }
    if (bathed) {
      facePen.drawImage(art.black, 0, 0);
      lines(); lay(part2, DARK, 1.5, 2); lay(part2, art.polished); shine('oiled');
      var film = step === DIP ? 0.34 : step === 8 ? 0.34 * (1 - part) : 0, dust = step === 8 ? 0.13 * part : step === LAST ? 0.13 * (1 - part) : 0;
      if (film) { facePen.globalAlpha = film; facePen.drawImage(art.mud, 0, 0); }
      if (dust) { facePen.globalAlpha = dust; facePen.fillStyle = LIGHT; facePen.fillRect(0, 0, TW, TH); }
      facePen.globalAlpha = 1;
      if (step === LAST) { var gloss = facePen.createLinearGradient(-TW * 0.5 + TW * 2 * part, 0, TW * 2 * part, TH), clear = LIGHT + '00'; gloss.addColorStop(0, clear); gloss.addColorStop(0.5, LIGHT + (part < 1 ? '55' : '00')); gloss.addColorStop(1, clear); facePen.fillStyle = gloss; facePen.fillRect(0, 0, TW, TH); }
      return;
    }
    facePen.drawImage(art.passing, 0, 0);
    if (step === CUT) { lay(cut, DARK, -2.4, -2.4, 0.9); lay(cut, art.smoothed); shine('sunk'); }
    else {
      var loose = only(driven, true);
      lay(loose, DARK, 5, 6, 0.55); lay(loose, art.polished); lay(loose, LIGHT, -1.5, -1.5, 0.35);
      var home = only(driven, false);
      lay(home, DARK, 1.4, 1.6, 0.8); lay(home, art.hammered); shine('raised', driven);
    }
    if (step >= FILE) {
      lay(filed, art.smoothed);
      partPen.globalCompositeOperation = 'source-over'; partPen.clearRect(0, 0, TW, TH); partPen.drawImage(cut, 0, 0);
      partPen.globalCompositeOperation = 'destination-in'; partPen.drawImage(filed, 0, 0);
      lay(part2, art.polished, 0, 0, 0.34); shine('faint', filed);
    }
  }
  function bed() {
    var clay = step === 0 ? 1 : step === 1 ? 1 - Math.max(0, part * 2 - 1) : 0, wax = step >= CUT && step <= DIP;
    view.fillStyle = CARD; view.fillRect(0, 0, W, H);
    if (wax) view.drawImage(art.wax, 0, 0);
    if (clay) { view.globalAlpha = clay; view.drawImage(art.clay, 0, 0); view.globalAlpha = 1; }
    view.save(); view.shadowColor = DARK; view.shadowBlur = 34; view.shadowOffsetY = wax || clay === 1 ? 0 : 12; view.fillStyle = DARK; view.fillRect(EDGE, EDGE, TW, TH); view.restore();
  }
  function pour(x, low) {
    var shade = view.createLinearGradient(x - 15, 0, x + 15, 0);
    [[0, DARK], [0.25, LIGHT], [0.5, LEAD], [0.75, LIGHT], [1, DARK]].forEach(function (stop) { shade.addColorStop(stop[0], stop[1]); });
    view.save(); view.shadowColor = DARK; view.shadowBlur = 16; view.shadowOffsetX = 9; view.fillStyle = shade;
    view.beginPath(); view.moveTo(x - 15, -10); view.quadraticCurveTo(x - 9, low / 2, x - 15, low); view.ellipse(x, low, 15, 7, 0, Math.PI, 0, true); view.quadraticCurveTo(x + 9, low / 2, x + 15, -10); view.closePath(); view.fill(); view.restore();
  }
  function render() {
    queued = 0;
    if (!awake) return;
    paintFace();
    view.setTransform(1, 0, 0, 1, 0, 0);
    bed();
    view.drawImage(face, EDGE, EDGE);
    if (step === 0) {
      view.save(); view.lineWidth = 26; view.strokeStyle = DARK; view.globalAlpha = 0.35; view.beginPath(); view.rect(EDGE, EDGE, TW, TH); view.clip(); view.strokeRect(EDGE, EDGE, TW, TH); view.restore();
      if (part < 1) { pour(EDGE + TW - 90, EDGE + 84); }
    } else { view.strokeStyle = LIGHT; view.globalAlpha = 0.35; view.lineWidth = 2; view.strokeRect(EDGE, EDGE, TW, TH); view.globalAlpha = 1; }
    if (level < H) {
      view.save(); view.beginPath(); view.moveTo(0, H); view.lineTo(0, level);
      for (var x = 0; x <= W; x += 20) view.lineTo(x, level + Math.sin(x / 47 + level / 30) * 5 + Math.sin(x / 19) * 2.5);
      view.lineTo(W, H); view.closePath();
      view.shadowColor = DARK; view.shadowBlur = 26; view.shadowOffsetY = -8; view.fillStyle = DARK; view.fill(); view.shadowColor = 'transparent'; view.clip();
      view.drawImage(art.mud, 0, level - 8, W, H);
      view.lineWidth = 7; view.strokeStyle = LIGHT; view.globalAlpha = 0.3; view.stroke(); view.restore();
    }
    if (step === 2 && part < 1) { spot = { x: EDGE + TW * part, y: H / 2 + Math.sin(part * 40) * TH * 0.42 }; tool(); }
    else if (take.hidden && !bathed && step >= CUT && step < DIP) tool();
  }
  function tool() {
    var tx = spot.x, ty = spot.y;
    if (step === FILE || step === 2) { view.save(); view.translate(tx, ty); view.rotate(-0.12); view.shadowColor = DARK; view.shadowBlur = 18; view.shadowOffsetY = 12; view.drawImage(art.file, -250, -44, 700, 88); view.restore(); return; }
    var size = 0.86, up = down ? 0 : 16;
    view.save(); view.globalAlpha = 0.5; view.fillStyle = DARK; view.filter = 'blur(12px)'; view.beginPath(); view.ellipse(tx + 74, ty + 4 - up, 86, 26, -0.3, 0, 7); view.fill(); view.restore();
    view.drawImage(hand, tx - 355 * size, ty - 582 * size - up, 600 * size, 640 * size);
    if (step === WIRE) { view.save(); view.translate(tx + 6, ty - 372 * size - up - blow * 90); view.rotate(blow * 0.12); view.drawImage(art.hammer, -110, -218, 560, 230); view.restore(); }
  }
  function draw() { if (!queued) queued = requestAnimationFrame(render); }
  function strike(x, y) {
    drivenPen.fillStyle = LIGHT; drivenPen.beginPath(); drivenPen.arc(x, y, 44, 0, 7); drivenPen.fill();
    marks.forEach(function (mark) { if (!mark.in && Math.hypot(mark.x - x, mark.y - y) < 44) mark.in = true; });
  }
  function rub(x, y) {
    filedPen.save(); filedPen.translate(x - 40, y); filedPen.rotate(-0.12); filedPen.fillStyle = LIGHT; filedPen.shadowColor = LIGHT; filedPen.shadowBlur = 12; filedPen.fillRect(-190, -36, 330, 72); filedPen.restore();
    cells.forEach(function (done, i) { if (!done) { var cx = (i % 14 + 0.5) * TW / 14, cy = (Math.floor(i / 14) + 0.5) * TH / 14; if (Math.abs(cx - x + 40) < 200 && Math.abs(cy - y) < 62) cells[i] = 1; } });
  }
  function share() {
    var list = step === WIRE ? marks : cells;
    return list.filter(function (one) { return step === WIRE ? one.in : one; }).length / Math.max(1, list.length);
  }
  function paintTabs() {
    tabs.forEach(function (tab, i) { tab.setAttribute('aria-pressed', String(i === step)); });
    rows.forEach(function (row, i) { row.classList.toggle('on', i === step); });
    stage.classList.toggle('at-work', works());
    whole.textContent = DO[step]; whole.disabled = step === DIP && bathed && level >= H;
    next.disabled = step === LAST;
  }
  function told(text) { kit.say(text); canvas.setAttribute('aria-label', 'Your tile, step ' + (step + 1) + ' of 10. ' + text); }
  function halt() { if (busy) { cancelAnimationFrame(busy); busy = 0; } clearTimeout(line); line = 0; all.textContent = 'Run all ten'; }
  function full(pen) { pen.fillStyle = LIGHT; pen.fillRect(0, 0, TW, TH); }
  function empty(pen) { pen.clearRect(0, 0, TW, TH); }
  function go(to, then) {
    if (busy) { cancelAnimationFrame(busy); busy = 0; }
    level = H; part = 1;
    if (to > CUT && !drawn) { plants(); }
    if (to < DIP) bathed = false;
    if (to < FILE || (to === FILE && step >= FILE)) { empty(filedPen); cells = cells.map(function () { return 0; }); }
    if (to <= WIRE) { empty(drivenPen); marks.forEach(function (mark) { mark.in = false; }); }
    if (to >= FILE) full(drivenPen);
    if (to >= DIP) full(filedPen);
    if (to === DIP) bathed = false;
    if (to > DIP) bathed = true;
    step = to; spot = { x: W * 0.56, y: H * 0.72 };
    paintTabs();
    if (SPAN[step]) { part = 0; told(HINT[step]); run(SPAN[step], function (at) { part = at; }, function () { part = 1; if (then) then(); }); } else { told(HINT[step]); draw(); if (then) doWhole(then); }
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
  function bathe(after) {
    var start = level, then = after;
    told('Going down into the hot earth.');
    run(3800, function (at) {
      if (at < 0.38) level = start + (20 - start) * (at / 0.38);
      else if (at < 0.6) { level = 20; bathed = true; } else { bathed = true; level = 20 + (H - 20) * ((at - 0.6) / 0.4); }
    }, function () { level = H; bathed = true; paintTabs(); told('Out of the bath, under a film of mud: the metal has gone black, and your silver has kept its colour.'); if (then) then(); });
  }
  function doWhole(then) {
    if (busy) return;
    if (SPAN[step]) { go(step); return; }
    if (step === CUT) {
      var flat = [], done = 0;
      flowers().forEach(function (plant, n) { plant.forEach(function (one) { for (var i = 1; i < one.length; i += 1) flat.push([one[i - 1], one[i]]); }); flat.push([n]); });
      told('Cutting the flowers.');
      drawn = true;
      run(5200, function (at) {
        var to = Math.round(at * flat.length);
        for (; done < to; done += 1) {
          var one = flat[done];
          if (one.length === 1) dig(SPOTS[one[0]]); else { path(one, 2.4, true); spot = { x: one[1][0] + EDGE, y: one[1][1] + EDGE }; }
        }
      }, function () { told('The flowers are cut. Add to them, or go on to the wire.'); if (then) then(); });
    } else if (step === WIRE) {
      var next = 0;
      run(3000, function (at) { var to = Math.round(at * marks.length); for (; next < to; next += 1) strike(marks[next].x, marks[next].y); if (next) spot = { x: marks[next - 1].x + EDGE, y: marks[next - 1].y + EDGE }; blow = Math.abs(Math.sin(at * 60)); }, function () { blow = 0; finished(); if (then) then(); });
    } else if (step === FILE) {
      run(2600, function (at) { var many = Math.ceil(TH / 72), row = Math.min(many - 1, Math.floor(at * many)), along = at * many - row, y = 36 + row * 72, x = along * TW; for (var c = 60; c <= x + 100; c += 150) rub(c, y); if (row) for (c = 60; c <= TW + 100; c += 150) rub(c, y - 72); spot = { x: x + EDGE, y: y + EDGE }; }, function () { finished(); if (then) then(); });
    } else if (!bathed) bathe(then);
  }
  function finished() {
    if (step === WIRE) { drivenPen.fillStyle = LIGHT; drivenPen.fillRect(0, 0, TW, TH); marks.forEach(function (mark) { mark.in = true; }); told('Every wire is home. Now file it level.'); }
    if (step === FILE) { filedPen.fillStyle = LIGHT; filedPen.fillRect(0, 0, TW, TH); cells = cells.map(function () { return 1; }); told('Level. Silver and metal are both pale, and the drawing is all but gone. Only the bath can bring it back.'); }
    draw();
  }
  function at(event) { var box = canvas.getBoundingClientRect(); return { x: (event.clientX - box.left) / box.width * W, y: (event.clientY - box.top) / box.height * H }; }
  function inside(p, far) { return Math.max(8, Math.min(far - 8, p)); }
  function touch(p, first) {
    var x = inside(p.x - EDGE, TW), y = inside(p.y - EDGE, TH), ox = inside(down.x - EDGE, TW), oy = inside(down.y - EDGE, TH), far = Math.hypot(x - ox, y - oy);
    if (step === CUT) { drawn = true; if (!first && far < 5) return false; nick(first ? x - 1 : ox, first ? y : oy, x, y, 7, true); }
    if (step === WIRE || step === FILE) { var n = Math.max(1, Math.ceil(far / (step === WIRE ? 20 : 6))); for (var i = 1; i <= n; i += 1) (step === WIRE ? strike : rub)(ox + (x - ox) * i / n, oy + (y - oy) * i / n); blow = Math.abs(Math.sin((x + y) / 26)); }
    if (step === DIP && !bathed) level = Math.max(20, Math.min(H, H - (p.y - down.from) * 1.7));
    return true;
  }
  canvas.addEventListener('pointerdown', function (event) {
    if (event.pointerType === 'touch' && !works()) { swipe = { x: event.clientX, y: event.clientY }; return; }
    if (!take.hidden || busy || line || !awake || event.button || step < CUT || step > DIP) return;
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
    if (step === CUT) told('Cut. Go on drawing, or lay the wire.');
    else if (step === DIP) { if (!bathed) bathe(); }
    else if (share() > 0.94) finished();
    else told(Math.round(share() * 100) + (step === WIRE ? ' per cent of the wire is in. Go on, or let the button finish it.' : ' per cent of the tile is level. Go on, or let the button finish it.'));
    draw();
  }
  function works() { return !take.hidden ? false : step >= CUT && step <= DIP; }
  canvas.addEventListener('pointerup', function (event) {
    if (!swipe) return;
    var far = event.clientX - swipe.x, high = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(far) < 50 || Math.abs(far) < Math.abs(high) * 1.5 || !take.hidden) return;
    if (far < 0) next.click(); else if (step > 0) tabs[step - 1].click();
  });
  canvas.addEventListener('pointercancel', function () { swipe = null; });
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function undone() { return step >= CUT && step <= DIP && !(step === DIP ? bathed : step === CUT ? drawn : share() > 0.94); }
  function chain() {
    line = setTimeout(function () { if (step === LAST) { halt(); return; } go(step + 1, chain); }, kit.reduced() ? 1500 : 700);
  }
  tabs.forEach(function (tab, i) { tab.addEventListener('click', function () { halt(); open(); go(i); }); });
  bands.forEach(function (band, i) {
    band.addEventListener('click', function (event) {
      if (!awake) return;
      event.preventDefault(); halt(); open(); fig.classList.add('at-bench');
      if (i <= CUT) clean();
      go(i); if (!SPAN[i]) doWhole();
      bench.scrollIntoView({ behavior: kit.reduced() ? 'auto' : 'smooth', block: 'start' });
      tabs[i].focus({ preventScroll: true });
    });
  });
  whole.addEventListener('click', function () { halt(); open(); doWhole(); });
  next.addEventListener('click', function () { halt(); open(); if (undone()) doWhole(function () { line = setTimeout(function () { line = 0; go(step + 1); }, 500); }); else go(Math.min(LAST, step + 1)); });
  all.addEventListener('click', function () { var on = Boolean(line || all.textContent === 'Stop'); halt(); open(); if (on) return; all.textContent = 'Stop'; clean(); go(0, chain); });
  fig.querySelector('[data-a="new"]').addEventListener('click', function () { halt(); open(); clean(); go(0, function () { line = setTimeout(function () { line = 0; go(CUT); }, 500); }); });
  fig.querySelector('[data-a="save"]').addEventListener('click', function () {
    paintFace();
    face.toBlob(function (blob) { var link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'my-bidri-tile.png'; link.click(); setTimeout(function () { URL.revokeObjectURL(link.href); }, 4000); kit.say('Your tile is saved as a picture, my-bidri-tile.png.'); }, 'image/png');
  });
  function open() { if (take.hidden) return; take.hidden = true; stage.classList.toggle('at-work', works()); }
  function wait(then, pause) { line = setTimeout(then, kit.reduced() ? 1500 : pause); }
  take.addEventListener('click', function () {
    var pauses = [500, 700, 500, 700];
    halt(); open(); clean(); whole.focus({ preventScroll: true });
    (function raw(index) { go(index, function () { wait(function () { if (index < CUT - 1) raw(index + 1); else { line = 0; go(CUT); } }, pauses[index]); }); }(0));
  });
  function spread(name, wide, high) {
    var one = art[name], out = document.createElement('canvas'), pen = out.getContext('2d'); out.width = wide; out.height = high;
    for (var x = 0; x < wide; x += one.width) for (var y = 0; y < high; y += one.height) { var fx = (x / one.width) % 2, fy = (y / one.height) % 2; pen.save(); pen.translate(x + (fx ? one.width : 0), y + (fy ? one.height : 0)); pen.scale(fx ? -1 : 1, fy ? -1 : 1); pen.drawImage(one, 0, 0); pen.restore(); }
    art[name] = out;
  }
  function picture(name, file) { return new Promise(function (done, failed) { var one = new Image(); one.onload = function () { art[name] = one; done(); }; one.onerror = failed; one.src = PATH + file; }); }
  hand.loading = 'eager';
  if (window.matchMedia('(max-width: 767px)').matches) { W = 1000; H = 1000; TW = 864; TH = 864; SPOTS = [[258, 114.5, 0.3], [606, 114.5, 0.3]]; SIZE = 'phone-864'; }
  [cut, driven, filed, work, face, part2, own, lit].forEach(function (one) { one.width = TW; one.height = TH; });
  canvas.width = W; canvas.height = H; level = H;
  Promise.all([picture('floor', 'mould-floor-900.webp'), picture('cast', 'tile-as-cast-900.webp'), picture('smoothed', 'tile-smoothed-900.webp'), picture('passing', 'tile-passing-black-900.webp'), picture('black', 'tile-black-900.webp'), picture('hammered', 'silver-hammered-900.webp'), picture('polished', 'silver-polished-900.webp'), picture('wax', 'bed-of-wax-1000.webp'), picture('clay', 'clay-bed-1000.webp'), picture('mud', 'soil-bath-1100.webp'), picture('molten', 'metal-molten-900.webp'), picture('hammer', 'hammer-560.webp'), picture('file', 'flat-file-760.webp'), picture('sunk', 'tile-cut-' + SIZE + '.webp'), picture('raised', 'tile-silver-' + SIZE + '.webp'), picture('faint', 'tile-filed-' + SIZE + '.webp'), picture('oiled', 'tile-oil-' + SIZE + '.webp'), hand.decode()]).then(function () {
    ['floor', 'cast', 'smoothed', 'passing', 'black', 'hammered', 'polished', 'mud', 'molten'].forEach(function (name) { spread(name, TW, TH); });
    ['wax', 'clay'].forEach(function (name) { spread(name, W, H); });
    clean(); plants(); full(drivenPen); full(filedPen); bathed = true; step = LAST; part = 1;
    awake = true; panel.hidden = false; take.hidden = false; stage.classList.add('awake'); paintTabs(); render();
  }).catch(function (error) { console.error('KalaVigyan figure fig-your-tile', error); });
});
