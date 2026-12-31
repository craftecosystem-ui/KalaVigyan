BP.figure('fig-vanish', function (fig, kit) {
  'use strict';
  var range = fig.querySelector('input[type="range"]');
  var panel = fig.querySelector('.vn-ctl');
  var art = fig.querySelector('.vn-l svg');
  var find = fig.querySelector('[data-a="find"]');
  var play = fig.querySelector('[data-a="play"]');
  var stops = Array.prototype.slice.call(fig.querySelectorAll('[data-stop]'));
  var SAID = [
    'Bare metal: smooth and greyish white.',
    'The passing black is on, and the lines show where they are cut.',
    'The silver is in, bright on the passing black.',
    'Filed level. Silver and alloy are both pale, and the drawing is nearly lost.',
    'Out of the bath: the alloy is black and the drawing stands out.'
  ];
  var t = 3.5;
  var side = fig.querySelector('.vn-side'), cutaway = side.querySelector('canvas'), hit = side.querySelector('[data-a="hit"]');
  var pen = cutaway.getContext('2d'), art2 = {}, ready = false, swing = 0, beat = 0;
  var FACE = 300, MID = 450, DEEP = 134;
  var paper = getComputedStyle(fig), DARK = paper.getPropertyValue('--dye-bidri-black').trim(), LIGHT = paper.getPropertyValue('--photo-ink-1').trim(), CARD = paper.getPropertyValue('--dye-bdr-card').trim();
  function wall(y) { return 45 + 51 * hold(y / DEEP); }
  function silver(b) {
    var top = -64 + 29 * b, foot = 32 + (DEEP - 32) * b, left = [], right = [];
    for (var n = 0; n <= 60; n += 1) {
      var v = n / 60, y = top + (foot - top) * v, round = 48 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * v - 1, 2)));
      var last = y < 0 ? 45 + 26 * Math.sqrt(Math.max(0, 1 - Math.pow(y / top, 2))) * Math.min(1, -y / 10) : wall(y);
      if (y < 0) last *= Math.min(1, Math.sqrt(1 - Math.pow(Math.min(1, y / top), 3)));
      var w = round + (last - round) * b;
      if (y > 0) w = Math.min(w, wall(y));
      left.push([MID - w, FACE + y]); right.unshift([MID + w, FACE + y]);
    }
    pen.beginPath(); left.concat(right).forEach(function (p, n) { if (n) pen.lineTo(p[0], p[1]); else pen.moveTo(p[0], p[1]); }); pen.closePath();
  }
  function groove(depth) { var d = DEEP * depth; pen.lineTo(MID - 45, FACE); pen.lineTo(MID - wall(d), FACE + d); pen.lineTo(MID + wall(d), FACE + d); pen.lineTo(MID + 45, FACE); }
  function section() {
    if (!ready) return;
    var narrow = cutaway.clientWidth < 520 && window.innerWidth < 600, wide = narrow ? 640 : 900;
    if (cutaway.width !== wide) cutaway.width = wide;
    pen.setTransform(1, 0, 0, 1, narrow ? -130 : 0, 0);
    pen.fillStyle = CARD; pen.fillRect(0, 0, 900, 460);
    var film = hold(t * 2), cut = hold(t * 2 - 1), b = hold(t - 1), filed = hold(t - 2), skin = hold(t - 3), front = -120 + filed * 1140;
    pen.save(); pen.beginPath(); pen.moveTo(0, 460); pen.lineTo(0, FACE); if (cut) groove(cut); pen.lineTo(900, FACE); pen.lineTo(900, 460); pen.closePath();
    pen.save(); pen.shadowColor = DARK; pen.shadowBlur = 10; pen.fillStyle = CARD; pen.fill(); pen.restore();
    pen.clip(); pen.drawImage(art2.metal, 0, FACE, 900, 400); pen.restore();
    if (cut) { pen.beginPath(); groove(cut); pen.strokeStyle = DARK; pen.lineWidth = 2; pen.stroke(); }
    function layer(from, to, high) { pen.fillStyle = DARK; [[from, Math.min(to, cut ? MID - 45 : to)], [Math.max(from, cut ? MID + 45 : from), to]].forEach(function (one) { if (one[1] > one[0]) pen.fillRect(one[0], FACE - high, one[1] - one[0], high); }); }
    if (film && t < 3) layer(filed ? Math.max(0, front) : 0, 900 * film, 7);
    if (t >= 1) {
      pen.save();
      if (filed) { pen.beginPath(); pen.rect(0, FACE, 900, 200); if (filed < 1) pen.rect(Math.max(0, front), 0, 900, 460); pen.clip(); }
      silver(b); pen.save(); pen.clip(); pen.drawImage(art2.silver, MID - 200, FACE - 80, 400, 260); pen.restore(); pen.strokeStyle = DARK; pen.lineWidth = 2.4; pen.stroke(); pen.restore();
    }
    if (skin) {
      layer(0, 900, 14 * skin);
      if (skin < 0.98) { var high = Math.sin(Math.PI * hold(skin / 0.98)); pen.save(); pen.globalAlpha = 0.86; pen.beginPath(); pen.rect(0, FACE - 14 * skin - 290 * high, 900, 290 * high); pen.clip(); pen.drawImage(art2.mud, 0, 0, 1100, 560, 0, 0, 900, 458); pen.restore(); }
    }
    if ((cut > 0 && cut < 1) || (t >= 1 && t < 2)) {
      var tip = t < 1 ? FACE + DEEP * cut : FACE - 64 + 29 * b, lift = t < 1 ? Math.abs(Math.sin(cut * 16)) : swing;
      pen.drawImage(art2.hand, MID - 355 * 0.52, tip - 582 * 0.52, 312, 333);
      pen.save(); pen.translate(MID + 4, tip - 193 - lift * 70); pen.rotate(lift * 0.12); pen.drawImage(art2.hammer, -66, -131, 336, 138); pen.restore();
    }
    if (filed > 0 && filed < 1) pen.drawImage(art2.file, front - 60, FACE - 84, 672, 85);
    cutaway.setAttribute('aria-label', 'A cut through one groove. ' + (t < 0.5 ? 'Bare metal.' : t < 1 ? 'The chisel goes through the thin black into the metal.' : t < 2 ? 'The wire stands on the groove and is driven in.' : t < 3 ? 'The file brings silver and metal to one face.' : 'The black skin grows on the metal and stops at the silver.'));
  }
  var last = -1;
  var frame = 0;
  function hold(value) { return Math.max(0, Math.min(1, value)); }
  function box(name, x, y, w, h) {
    var rect = fig.querySelector('[data-clip="' + name + '"]');
    rect.setAttribute('x', x); rect.setAttribute('y', y); rect.setAttribute('width', w); rect.setAttribute('height', h);
  }
  function draw(value, quiet) {
    t = value;
    var a = hold(t * 2), b = hold(t * 2 - 1), c = hold(t - 1), d = hold(t - 2), e = hold(t - 3);
    box('2', 0, 0, 320 * a, 320);
    box('2b', 320 - 320 * b, 0, 320 * b, 320);
    box('3', 320 - 320 * c, 0, 320 * c, 320);
    box('4', 0, 0, 320 * d, 320);
    box('5', 0, 320 - 320 * e, 320, 320 * e);
    var x = t < 0.5 ? 320 * a : t < 1 ? 320 - 320 * b : t < 2 ? 320 - 320 * c : 320 * d;
    var whole = Math.abs(t - Math.round(t)) < 0.005;
    var up = fig.querySelector('[data-edge="v"]'), flat = fig.querySelector('[data-edge="h"]');
    up.classList.toggle('off', whole || t > 3);
    up.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 0)');
    flat.classList.toggle('off', whole || t < 3);
    flat.setAttribute('transform', 'translate(0 ' + (160 - 320 * e).toFixed(1) + ')');
    range.value = Math.round(t * 100);
    section();
    var near = Math.round(t);
    stops.forEach(function (one, index) { one.classList.toggle('on', whole && index === near); });
    if (whole && near !== last) { last = near; if (!quiet) kit.say(SAID[near]); }
    if (!whole) last = -1;
    range.setAttribute('aria-valuetext', whole ? SAID[near] : 'between step ' + (Math.floor(t) + 1) + ' and step ' + (Math.floor(t) + 2));
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; play.textContent = 'Run the whole work'; }
  function go(target, pace) {
    stop();
    if (kit.reduced()) { draw(target); return; }
    var from = t, start = 0, span = Math.max(300, Math.abs(target - from) * pace);
    function tick(now) {
      if (!start) start = now;
      var part = Math.min(1, (now - start) / span);
      draw(from + (target - from) * part);
      if (part < 1) frame = requestAnimationFrame(tick); else stop();
    }
    frame = requestAnimationFrame(tick);
  }
  range.addEventListener('input', function () { stop(); draw(Number(range.value) / 100); });
  stops.forEach(function (one, index) {
    var button = one.querySelector('button');
    button.disabled = false;
    button.addEventListener('click', function () { go(index, 900); });
  });
  play.addEventListener('click', function () {
    if (frame) { stop(); return; }
    if (kit.reduced()) { draw(4); return; }
    draw(0, true);
    go(4, 2200);
    play.textContent = 'Pause';
  });
  fig.querySelector('[data-a="dip"]').addEventListener('click', function () {
    if (t < 3 || t > 3.99) { stop(); draw(3, true); }
    go(4, 2200);
  });
  find.addEventListener('click', function () {
    var on = find.getAttribute('aria-pressed') !== 'true';
    find.setAttribute('aria-pressed', String(on));
    fig.classList.toggle('found', on);
    if (on) { stop(); draw(3, true); kit.say('The red line runs round every piece of silver on the filed face.'); }
  });
  var held = false;
  function rub(event) {
    var area = art.getBoundingClientRect();
    var part = hold((event.clientX - area.left) / area.width);
    var step = Math.min(2, Math.floor(Math.min(t, 2.999)));
    draw(step + Math.min(0.999, Math.max(0.001, step === 1 ? 1 - part : part)));
  }
  art.addEventListener('pointerdown', function (event) {
    if (t > 3) return;
    held = true; stop(); art.setPointerCapture(event.pointerId); rub(event);
  });
  art.addEventListener('pointermove', function (event) { if (held) rub(event); });
  ['pointerup', 'pointercancel'].forEach(function (name) {
    art.addEventListener(name, function () {
      if (!held) return;
      held = false;
      if (t - Math.floor(t) > 0.9) draw(Math.ceil(t));
    });
  });
  hit.addEventListener('click', function () {
    stop(); cancelAnimationFrame(beat);
    var from = t < 1 || t >= 2 ? 1 : t, to = Math.min(2, Math.floor(from * 4 + 0.001) / 4 + 0.25), start = 0;
    var said = to === 2 ? 'The groove is full, and silver stands a little above the face.' : 'The wire flattens and goes in. Strike again.';
    if (kit.reduced()) { draw(to, true); kit.say(said); return; }
    draw(from, true);
    beat = requestAnimationFrame(function tick(now) {
      if (!start) start = now;
      var part = Math.min(1, (now - start) / 420);
      swing = part < 0.6 ? Math.sin(part / 0.6 * Math.PI) : 0;
      draw(from + (to - from) * hold((part - 0.55) / 0.3), true);
      if (part < 1) beat = requestAnimationFrame(tick); else kit.say(said);
    });
  });
  function load(name, src) { return new Promise(function (done, failed) { var one = new Image(); one.onload = function () { art2[name] = one; done(); }; one.onerror = failed; one.src = '/monographs/bidriware/' + src; }); }
  Promise.all([load('metal', 'drawings/tile-smoothed-900.webp'), load('silver', 'drawings/silver-polished-900.webp'), load('mud', 'drawings/soil-bath-1100.webp'), load('hammer', 'drawings/hammer-560.webp'), load('file', 'drawings/flat-file-760.webp'), load('hand', 'img/hand-and-chisel-600.webp')]).then(function () {
    ready = true; side.hidden = false; fig.classList.add('live'); section();
  }).catch(function (error) { console.error('KalaVigyan figure fig-vanish', error); });
  panel.hidden = false;
  draw(3.5, true);
});
