BP.figure('fig-cut-petal', function (fig) {
  'use strict';
  var box = fig.querySelector('[data-pt-try]');
  if (!box) return;
  var q = function (s) { return box.querySelector(s); };
  var stone = q('[data-pt-stone]'), clip = q('[data-pt-clip]'), edge = q('[data-pt-edge]'), hand = q('[data-pt-hand]');
  var wheel = q('[data-pt-wheel]'), dust = q('[data-pt-dust]');
  var turn = q('[data-pt-turn]'), said = q('[data-pt-said]'), count = q('[data-pt-count]');
  var bedClip = q('[data-pt-bed-clip]'), bedEdge = q('[data-pt-bed-edge]'), laid = q('[data-pt-laid]');
  var under = q('[data-pt-bed-under]'), out = q('[data-pt-bed-out]'), rodway = q('[data-pt-rod]'), bedcap = q('[data-pt-bedcap]');
  var line = JSON.parse(box.getAttribute('data-line'));
  var blank = JSON.parse(box.getAttribute('data-blank'));
  var RIM = 262, Y = 200;
  var shape, angle, strokes, spin = 0;
  var still = function () { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-reduced-motion') === 'true'; };
  function path(p) { return 'M' + p.map(function (a) { return a[0].toFixed(1) + ' ' + a[1].toFixed(1); }).join('L') + 'Z'; }
  function dir() { var a = angle * Math.PI / 180; return [Math.cos(a), -Math.sin(a)]; }
  function reach(p, d) { return Math.min.apply(null, p.map(function (a) { return a[0] * d[0] + a[1] * d[1]; })); }
  function cut(p, d, m) {
    var out = [];
    for (var i = 0; i < p.length; i += 1) {
      var a = p[i], b = p[(i + 1) % p.length], u = a[0] * d[0] + a[1] * d[1] - m, v = b[0] * d[0] + b[1] * d[1] - m;
      if (u >= 0) out.push(a);
      if ((u < 0) !== (v < 0)) { var t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  function outside(p, points) {
    var worst = 0;
    points.forEach(function (c) {
      for (var i = 0; i < p.length; i += 1) {
        var a = p[i], b = p[(i + 1) % p.length], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y);
        if (l > 0.05) worst = Math.max(worst, -((c[1] - a[1]) * x - (c[0] - a[0]) * y) / l);
      }
    });
    return worst;
  }
  function show() {
    var d = dir(), x = RIM - reach(shape, d);
    clip.setAttribute('d', path(shape));
    edge.setAttribute('d', path(shape));
    stone.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + Y + ') rotate(' + angle + ')');
    var a = angle * Math.PI / 180;
    var right = Math.max.apply(null, shape.map(function (p) { return p[0] * Math.cos(a) - p[1] * Math.sin(a); }));
    hand.setAttribute('transform', 'translate(' + (x + right - 34).toFixed(1) + ' ' + Y + ')');
    turn.value = String(Math.round(angle));
    turn.setAttribute('aria-valuetext', 'turned by ' + Math.round(angle) + ' degrees');
    count.textContent = String(strokes);
    bed('no');
    box.setAttribute('data-lost', outside(shape, line) > 4 ? 'yes' : 'no');
  }
  function bed(state) {
    [bedClip, bedEdge, under, out].forEach(function (el) { el.setAttribute('d', path(shape)); });
    laid.setAttribute('data-laid', state);
    bedcap.textContent = state === 'no' ? 'The brass template lies on your stone, a lamp behind. Dashed: stone still to grind. Bright: ground away too far.' : state === 'proud' ? 'The template is off. Your stone rides on the marble.' : 'The template is off and the stone lies in its bed. Where light comes through, stone is missing.';
  }
  function tell(text) { said.textContent = text; }
  function room() { var d = dir(); return reach(line, d) - reach(shape, d); }
  function hint() {
    var r = room();
    tell(r > 14 ? 'Much stone still stands outside the line here. Draw the rod.' : r > 2.5 ? 'Close to the line. One or two more strokes here.' : r > -1 ? 'The line is reached here. Turn the stone to a side that still stands out.' : r > -4 ? 'A hair past the line. Turn the stone; not one stroke more here.' : 'Here the wheel has gone past the line, and light comes through beside the stone. No grinding puts stone back: this piece is lost. Take a new stone.');
  }
  function stroke() {
    var d = dir(), r = room(), bite = r > 14 ? 8 : r > 2.5 ? Math.max(2, r * 0.6) : 2.4;
    shape = cut(shape, d, reach(shape, d) + bite);
    strokes += 1;
    spin += strokes % 2 ? 80 : -80;
    if (!still()) {
      wheel.style.transform = 'rotate(' + spin + 'deg)';
      rodway.style.transform = strokes % 2 ? 'translate(-9px, 70px)' : 'none';
      dust.classList.remove('on');
      void dust.getBoundingClientRect();
      dust.classList.add('on');
    }
    show();
    hint();
  }
  function lay() {
    var over = outside(line, shape), gap = outside(shape, line);
    bed(over > 4 ? 'proud' : 'in');
    tell(over > 4 && gap > 4 ? 'It does not go in, and beside it light comes through: this piece is lost on both counts. Take a new stone.' : over > 4 ? 'It does not go in: stone still stands outside the line, and rides on the marble. Take it back to the wheel.' : gap > 4 ? 'It goes in, but the wheel took too much: light comes through the gaps, and no grinding puts stone back. The piece is lost. Take a new stone.' : 'It fits: the edge follows the groove all the way round, and only a hairline shows. That was one piece. The flower on this page has ten.');
  }
  function finish() {
    for (var a = 0; a < 360; a += 5) {
      angle = a;
      var d = dir(), m = reach(line, d);
      if (reach(shape, d) < m - 0.2) { shape = cut(shape, d, m - 0.2); strokes += 1; }
    }
    angle = 0;
    show();
    tell('Turned and ground all the way round, facet by facet, until the edge meets the line. Now lay it in its bed.');
  }
  function fresh() { shape = blank.slice(); angle = 0; strokes = 0; show(); tell('A rough piece of cornelian with the petal’s line on it. Turn it, and draw the rod to grind the side that touches the wheel.'); }
  turn.addEventListener('input', function () { angle = Number(turn.value); show(); hint(); });
  var grip = null;
  var svg = q('[data-pt-stage]');
  function ray(e) {
    var b = stone.getBoundingClientRect();
    return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI;
  }
  stone.addEventListener('pointerdown', function (e) { grip = { a: angle, r: ray(e) }; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
  svg.addEventListener('pointermove', function (e) { if (grip) { angle = ((grip.a + ray(e) - grip.r) % 360 + 360) % 360; show(); hint(); } });
  svg.addEventListener('pointerup', function () { grip = null; });
  svg.addEventListener('pointercancel', function () { grip = null; });
  var stop = 0;
  var rod = q('[data-pt-stroke]');
  rod.addEventListener('click', stroke);
  rod.addEventListener('pointerdown', function () { clearInterval(stop); stop = setInterval(function () { if (room() > 2.5) stroke(); }, 260); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { rod.addEventListener(n, function () { clearInterval(stop); }); });
  q('[data-pt-lay]').addEventListener('click', lay);
  q('[data-pt-finish]').addEventListener('click', finish);
  q('[data-pt-new]').addEventListener('click', fresh);
  box.hidden = false;
  fresh();
});
