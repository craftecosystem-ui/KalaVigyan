BP.figure('fig-poppy-bath', function (fig, kit) {
  'use strict';
  var range = fig.querySelector('input[type="range"]');
  var panel = fig.querySelector('.vn-ctl');
  var sheet = fig.querySelector('.vn-l');
  var grip = fig.querySelector('[data-grip]');
  var arts = Array.prototype.slice.call(fig.querySelectorAll('[data-art]'));
  var find = fig.querySelector('[data-a="find"]');
  var play = fig.querySelector('[data-a="play"]');
  var stops = Array.prototype.slice.call(fig.querySelectorAll('[data-stop]'));
  var SAID = [
    'Bare metal: smooth and greyish white.',
    'The passing black is on, and the lines show where they are cut.',
    'The silver is in, bright on the passing black.',
    'Filed level, as wire work and flush sheet work are. Silver and alloy are both pale, and the drawing is nearly lost.',
    'Out of the bath: the alloy is black and the drawing stands out.'
  ];
  var t = 3.5;
  var last = -1;
  var frame = 0;
  function hold(value) { return Math.max(0, Math.min(1, value)); }
  function lay(art, a, b, c, d, e, whole) {
    var W = Number(art.getAttribute('data-w')), H = Number(art.getAttribute('data-h'));
    function box(name, x, y, w, h, shown) {
      var rect = art.querySelector('[data-clip="' + name + '"]');
      rect.setAttribute('x', x); rect.setAttribute('y', y); rect.setAttribute('width', w); rect.setAttribute('height', h);
      art.querySelector('[data-g="' + name + '"]').classList.toggle('none', !shown);
    }
    box('2', 0, 0, W * a, H, a > 0 && c < 1);
    box('2b', W - W * b, 0, W * b, H, b > 0 && c < 1);
    box('3', W - W * c, 0, W * c, H, c > 0 && d < 1);
    box('4', 0, 0, W * d, H, d > 0 && e < 1);
    box('5', 0, H - H * e, W, H * e, e > 0);
    art.querySelector('[data-g="1"]').classList.toggle('none', a >= 1);
    var x = t < 0.5 ? W * a : t < 1 ? W - W * b : t < 2 ? W - W * c : W * d;
    var up = art.querySelector('[data-edge="v"]'), flat = art.querySelector('[data-edge="h"]');
    up.classList.toggle('off', whole || t > 3);
    up.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 0)');
    flat.classList.toggle('off', whole || t < 3);
    flat.setAttribute('transform', 'translate(0 ' + (H - H * e).toFixed(1) + ')');
  }
  function draw(value, quiet) {
    t = value;
    var a = hold(t * 2), b = hold(t * 2 - 1), c = hold(t - 1), d = hold(t - 2), e = hold(t - 3);
    var whole = Math.abs(t - Math.round(t)) < 0.005;
    arts.forEach(function (art) { lay(art, a, b, c, d, e, whole); });
    sheet.classList.toggle('down', t > 2.996);
    grip.hidden = t < 2.997;
    grip.style.top = 'clamp(24px, ' + (100 - e * 100).toFixed(2) + '%, calc(100% - 24px))';
    range.value = Math.round(t * 100);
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
  var held = '';
  function rub(event) {
    var area = sheet.getBoundingClientRect();
    if (!area.width || !area.height) return;
    if (held === 'dip') { draw(3 + Math.max(0.006, 1 - hold((event.clientY - area.top) / area.height))); return; }
    var part = hold((event.clientX - area.left) / area.width);
    var step = Math.min(2, Math.floor(Math.min(t, 2.999)));
    draw(step + Math.min(0.999, Math.max(0.001, step === 1 ? 1 - part : part)));
  }
  function leave() {
    if (!held) return;
    held = '';
    if (t - Math.floor(t) > 0.97 || (t < 3 && t - Math.floor(t) > 0.9)) draw(Math.ceil(t));
    else if (t > 3) kit.say('Black below the edge of the bath; above it silver and alloy are both pale.');
  }
  function take(part, only) {
    part.addEventListener('pointerdown', function (event) {
      if (event.button) return;
      var bath = t > 2.996;
      if (bath && !only && event.pointerType === 'touch') return;
      event.preventDefault();
      held = bath ? 'dip' : 'rub'; stop(); part.setPointerCapture(event.pointerId); rub(event);
    });
    part.addEventListener('pointermove', function (event) { if (held) rub(event); });
    ['pointerup', 'pointercancel'].forEach(function (name) { part.addEventListener(name, leave); });
  }
  arts.forEach(function (art) {
    take(art, false);
    var tap = null;
    art.addEventListener('pointerdown', function (event) { tap = event.pointerType === 'touch' && t > 2.996 ? [event.clientX, event.clientY] : null; });
    art.addEventListener('pointercancel', function () { tap = null; });
    art.addEventListener('pointerup', function (event) {
      var near = tap && Math.abs(event.clientX - tap[0]) < 10 && Math.abs(event.clientY - tap[1]) < 10;
      tap = null;
      if (near) { stop(); held = 'dip'; rub(event); leave(); }
    });
  });
  take(grip, true);
  panel.hidden = false;
  draw(3.5, true);
});
