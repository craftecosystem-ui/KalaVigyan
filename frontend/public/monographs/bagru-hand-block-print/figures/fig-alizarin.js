BP.figure('fig-alizarin', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('[data-stage]');
  var mols = Array.prototype.slice.call(fig.querySelectorAll('[data-mol]')).map(read), group, lines, balls, flat, radius, ends;
  function read(mol) {
    var one = { el: mol, group: mol.querySelector('[data-atoms]') };
    one.lines = Array.prototype.slice.call(mol.querySelectorAll('[data-bonds] path'));
    one.balls = Array.prototype.slice.call(one.group.children);
    one.flat = one.balls.map(function (ball) { return [Number(ball.getAttribute('cx')) - 240, 165 - Number(ball.getAttribute('cy'))]; });
    one.radius = one.balls.map(function (ball) { return Number(ball.getAttribute('r')); });
    one.ends = one.lines.map(function (line) { return line.getAttribute('d').match(/-?[\d.]+/g).map(Number).map(function (n, i) { return i % 2 ? 165 - n : n - 240; }); });
    return one;
  }
  function show(n) { var m = mols[n]; group = m.group; lines = m.lines; balls = m.balls; flat = m.flat; radius = m.radius; ends = m.ends; mols.forEach(function (o, i) { if (i === n) o.el.removeAttribute('display'); else o.el.setAttribute('display', 'none'); }); }
  show(0);
  var turn = 0.35, tip = -0.5, held = null, seen = false, rest = false, last = 0, swing = 0, moving = false;
  function at(x, y) {
    var u = x * Math.cos(turn), d = -x * Math.sin(turn), v = y * Math.cos(tip) - d * Math.sin(tip), z = y * Math.sin(tip) + d * Math.cos(tip), k = 620 / (620 - z);
    return [240 + u * k, 165 - v * k, z, k];
  }
  function draw() {
    lines.forEach(function (line, i) { var e = ends[i], a = at(e[0], e[1]), b = at(e[2], e[3]); line.setAttribute('d', 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1)); });
    balls.map(function (ball, i) {
      var p = at(flat[i][0], flat[i][1]);
      ball.setAttribute('cx', p[0].toFixed(1)); ball.setAttribute('cy', p[1].toFixed(1)); ball.setAttribute('r', (radius[i] * p[3]).toFixed(1));
      return { ball: ball, z: p[2] };
    }).sort(function (a, b) { return a.z - b.z; }).forEach(function (one, n) { if (group.children[n] !== one.ball) group.insertBefore(one.ball, group.children[n]); });
  }
  function frame(time) {
    var step = Math.min(time - (last || time), 50);
    last = time;
    if (!held && !rest) { swing += step / 1900; turn = 0.75 * Math.sin(swing) + 0.35 * Math.cos(swing); tip = -0.5 + 0.3 * Math.sin(swing * 0.7); draw(); }
    moving = seen && !rest && !kit.reduced();
    if (moving) window.requestAnimationFrame(frame); else last = 0;
  }
  function wake() { if (!moving && seen && !rest && !kit.reduced()) { moving = true; window.requestAnimationFrame(frame); } }
  stage.addEventListener('pointerdown', function (event) { held = { x: event.clientX, y: event.clientY, turn: turn, tip: tip }; rest = true; stage.setPointerCapture(event.pointerId); });
  stage.addEventListener('pointermove', function (event) { if (!held) return; turn = held.turn + (event.clientX - held.x) / 110; tip = Math.max(-1.5, Math.min(1.5, held.tip - (event.clientY - held.y) / 110)); draw(); });
  ['pointerup', 'pointercancel'].forEach(function (name) { stage.addEventListener(name, function () { held = null; }); });
  stage.addEventListener('keydown', function (event) {
    var way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (!way) return;
    event.preventDefault();
    rest = true;
    turn += way[0] * 0.2;
    tip = Math.max(-1.5, Math.min(1.5, tip + way[1] * 0.2));
    draw();
  });
  var kinds = Array.prototype.slice.call(fig.querySelectorAll('[data-kind]'));
  kinds.forEach(function (button) {
    button.addEventListener('click', function () {
      var on = button.getAttribute('aria-pressed') !== 'true';
      kinds.forEach(function (other) { other.setAttribute('aria-pressed', String(on && other === button)); stage.classList.toggle('is-' + other.getAttribute('data-kind'), on && other === button); });
      kit.say(on ? button.textContent + ' atoms are shown.' : 'All the atoms are shown.');
    });
  });
  var which = Array.prototype.slice.call(fig.querySelectorAll('[data-show]')), SAY = ['alizarin: three rings in a row, four oxygens at the edge', 'purpurin: the same three rings with a fifth oxygen, marked in red'];
  which.forEach(function (button, n) {
    button.addEventListener('click', function () {
      show(n); draw();
      which.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      kinds.forEach(function (kind) { if (kind.getAttribute('data-kind') === 'o') kind.textContent = (n ? 5 : 4) + ' oxygen'; });
      stage.setAttribute('aria-label', 'A molecule of ' + SAY[n] + '. Drag it, or use the arrow keys, to turn it.');
      kit.say(n ? 'Purpurin: one oxygen more, marked in red.' : 'Alizarin.');
    });
  });
  stage.tabIndex = 0;
  stage.setAttribute('aria-label', 'A molecule of alizarin: three rings in a row, four oxygens at the edge. Drag it, or use the arrow keys, to turn it.');
  Array.prototype.forEach.call(fig.querySelectorAll('.ml-ctl'), function (el) { el.hidden = false; });
  kit.seen(function (yes) { seen = yes; if (yes) wake(); });
  draw();
});
