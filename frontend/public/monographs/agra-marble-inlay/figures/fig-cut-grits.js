BP.figure('fig-cut-grits', function (fig) {
  'use strict';
  var box = fig.querySelector('[data-gr-try]');
  if (!box) return;
  var canvas = box.querySelector('canvas');
  var pen = canvas.getContext('2d');
  var tool = box.querySelector('[data-gr-tool]');
  var said = box.querySelector('[data-gr-said]');
  var picks = Array.prototype.slice.call(box.querySelectorAll('[data-grit]'));
  var W = canvas.width, H = canvas.height, R = 88;
  var faces = [], masks = [], pages = [];
  var grit = 2, ready = false, held = false, last = null;
  var words = {
    2: 'The coarse grit takes the stone down level with the marble, and leaves deep scratches across both.',
    3: 'The finer grit has worn the deep scratches away and left finer ones.',
    4: 'The finest grit leaves scratches the eye hardly finds. The face is still dull.',
    5: 'Powder on a moist cloth, then zinc powder: the face is smooth, and the window shows in it.'
  };
  var early = {
    3: 'Here the coarse grit has not been yet. Begin with that.',
    4: 'The finer grit comes first.',
    5: 'The scratches have to go first: work through the grits, coarse to fine.'
  };
  function sheet() { var c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
  function start() {
    var left = 5;
    for (var k = 1; k <= 5; k += 1) {
      var im = new Image();
      im.onload = function () { left -= 1; if (!left) { ready = true; fresh(); } };
      im.src = '/monographs/agra-marble-inlay/drawings/face-' + k + '-900.webp';
      faces[k] = im;
      if (k > 1) { masks[k] = sheet(); pages[k] = sheet(); }
    }
  }
  function draw() {
    pen.globalCompositeOperation = 'source-over';
    pen.drawImage(faces[1], 0, 0);
    for (var k = 2; k <= 5; k += 1) {
      var p = pages[k].getContext('2d');
      p.globalCompositeOperation = 'copy';
      p.drawImage(faces[k], 0, 0);
      p.globalCompositeOperation = 'destination-in';
      p.drawImage(masks[k], 0, 0);
      pen.drawImage(pages[k], 0, 0);
    }
  }
  function share(k) {
    if (k < 2) return 1;
    var small = document.createElement('canvas');
    small.width = 30; small.height = 19;
    var s = small.getContext('2d', { willReadFrequently: true });
    s.drawImage(masks[k], 0, 0, 30, 19);
    var d = s.getImageData(0, 0, 30, 19).data, sum = 0;
    for (var i = 3; i < d.length; i += 4) sum += d[i] > 150 ? 1 : 0;
    return sum / (30 * 19);
  }
  function keep(k) {
    if (k < 3) return;
    var m = masks[k].getContext('2d');
    m.globalCompositeOperation = 'destination-in';
    m.drawImage(masks[k - 1], 0, 0);
    m.globalCompositeOperation = 'source-over';
  }
  function rub(x, y) {
    var m = masks[grit].getContext('2d');
    var from = last || { x: x, y: y };
    var steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 22));
    for (var i = 1; i <= steps; i += 1) {
      var u = from.x + (x - from.x) * i / steps, v = from.y + (y - from.y) * i / steps;
      var g = m.createRadialGradient(u, v, R * 0.35, u, v, R);
      g.addColorStop(0, 'rgba(0,0,0,.95)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      m.fillStyle = g;
      m.fillRect(u - R, v - R, R * 2, R * 2);
    }
    keep(grit);
    last = { x: x, y: y };
    draw();
  }
  function whole(k) {
    var m = masks[k].getContext('2d');
    m.globalCompositeOperation = 'source-over';
    m.fillStyle = '#000';
    m.fillRect(0, 0, W, H);
    keep(k);
    draw();
  }
  function tell(text) { said.textContent = text; }
  function check() {
    if (share(grit - 1) < 0.1) { tell(early[grit]); return; }
    var done = share(grit);
    if (done > 0.8 * share(grit - 1)) {
      if (share(grit - 1) > 0.95) whole(grit);
      tell(words[grit] + (grit < 5 ? ' Now the next one.' : ''));
    } else tell('Go on: this grit has reached ' + Math.round(done * 100) + ' per cent of the face.');
  }
  function pick(k, focus) {
    grit = k;
    picks.forEach(function (b) {
      var on = Number(b.getAttribute('data-grit')) === k;
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    box.setAttribute('data-now', String(k));
    tell(share(k - 1) < 0.1 ? early[k] : 'Rub across the face.');
  }
  function fresh() {
    for (var k = 2; k <= 5; k += 1) masks[k].getContext('2d').clearRect(0, 0, W, H);
    draw();
    pick(2, false);
    tell('The stone has been set and stands proud of the marble. Rub it with the coarse grit.');
  }
  function at(e) {
    var b = canvas.getBoundingClientRect();
    return { x: (e.clientX - b.left) * W / b.width, y: (e.clientY - b.top) * H / b.height, l: e.clientX - b.left, t: e.clientY - b.top };
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (!ready) return;
    held = true; last = null;
    canvas.setPointerCapture(e.pointerId);
    var p = at(e);
    rub(p.x, p.y);
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = at(e);
    tool.style.transform = 'translate(' + p.l + 'px,' + p.t + 'px) translate(-50%,-50%)';
    if (held && ready) rub(p.x, p.y);
  });
  function end() { if (held) { held = false; last = null; check(); } }
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  picks.forEach(function (b, i) {
    b.addEventListener('click', function () { if (ready) pick(Number(b.getAttribute('data-grit')), false); });
    b.addEventListener('keydown', function (e) {
      var to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : null;
      if (to === null || !ready) return;
      e.preventDefault();
      pick(Number(picks[(to + picks.length) % picks.length].getAttribute('data-grit')), true);
    });
  });
  box.querySelector('[data-gr-whole]').addEventListener('click', function () {
    if (!ready) return;
    if (share(grit - 1) < 0.95) { tell(share(grit - 1) < 0.1 ? early[grit] : 'The grit before it has not reached the whole face yet.'); return; }
    whole(grit);
    check();
  });
  box.querySelector('[data-gr-new]').addEventListener('click', function () { if (ready) fresh(); });
  box.hidden = false;
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (es) {
      if (es.some(function (x) { return x.isIntersecting; })) { seen.disconnect(); start(); }
    }, { rootMargin: '900px' });
    seen.observe(box);
  } else start();
});
