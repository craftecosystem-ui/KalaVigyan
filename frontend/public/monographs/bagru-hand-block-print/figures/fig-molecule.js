BP.figure('fig-molecule', function (fig, kit) {
  'use strict';
  var AIR = [[1.2241,-2.3358,-0.0006],[-1.2242,2.3358,-0.0006],[1.4834,1.15,0.0005],[-1.4834,-1.1501,0.0005],[0.6651,0.049,0.0004],[-0.665,-0.0491,0.0005],[2.9254,-0.6379,0.0005],[-2.9253,0.6379,0.0006],[2.8164,0.7594,0.0006],[-2.8164,-0.7594,0.0006],[1.5503,-1.1685,0.0005],[-1.5504,1.1685,0.0005],[4.1337,-1.3017,0],[-4.1337,1.3017,0.0001],[3.9523,1.5415,-0.0004],[-3.9523,-1.5415,-0.0004],[5.2837,-0.5114,-0.0006],[-5.2837,0.5114,-0.0006],[5.1945,0.8951,-0.001],[-5.1944,-0.8952,-0.001],[1.1484,2.0988,0.0016],[-1.1484,-2.0989,0.0016],[4.1963,-2.3831,0],[-4.1963,2.3831,0],[3.8949,2.6246,-0.0008],[-3.8949,-2.6245,-0.0009],[6.2624,-0.9841,-0.0011],[-6.2624,0.984,-0.0011],[6.1065,1.4867,-0.0017],[-6.1065,-1.4867,-0.0018]], VAT = [[1.1223,-2.412,0.0034],[-1.1223,2.412,0.0035],[1.4925,1.0838,0.0005],[-1.4925,-1.0838,0.0004],[0.7073,-0.0377,0.0023],[-0.7073,0.0377,0.0023],[2.8793,-0.6637,0.0005],[-2.8793,0.6637,0.0005],[2.8234,0.7317,-0.0006],[-2.8235,-0.7317,-0.0006],[1.5368,-1.1354,0.0023],[-1.5368,1.1354,0.0023],[4.1406,-1.2919,-0.0004],[-4.1406,1.2918,-0.0003],[3.9704,1.5336,-0.0026],[-3.9704,-1.5336,-0.0025],[5.2964,-0.5026,-0.0022],[-5.2964,0.5025,-0.0023],[5.2103,0.8882,-0.0033],[-5.2102,-0.8882,-0.0033],[1.1546,2.0367,-0.0003],[-1.1546,-2.0367,-0.0002],[4.2252,-2.3748,0.0004],[-4.2252,2.3748,0.0004],[3.9042,2.6164,-0.0035],[-3.9042,-2.6164,-0.0033],[6.272,-0.9816,-0.0028],[-6.272,0.9815,-0.003],[6.1209,1.4819,-0.0049],[-6.1209,-1.4819,-0.0047],[1.8852,-3.0158,0.0031],[-1.8852,3.0158,0.0031]];
  var KIND = "OONNCCCCCCCCCCCCCCCCHHHHHHHHHHHH", SIZE = {"C":11,"N":13,"O":14,"H":8};
  var LINKS = [[0,10,2,1],[0,30,0,1],[1,11,2,1],[1,31,0,1],[2,4,1,1],[2,8,1,1],[2,20,1,1],[3,5,1,1],[3,9,1,1],[3,21,1,1],[4,5,2,1],[4,10,1,2],[5,11,1,2],[6,8,1,1],[6,10,1,1],[6,12,2,2],[7,9,1,1],[7,11,1,1],[7,13,2,2],[8,14,2,2],[9,15,2,2],[12,16,1,1],[12,22,1,1],[13,17,1,1],[13,23,1,1],[14,18,1,1],[14,24,1,1],[15,19,1,1],[15,25,1,1],[16,18,2,2],[16,26,1,1],[17,19,2,2],[17,27,1,1],[18,28,1,1],[19,29,1,1]];
  var NS = 'http://www.w3.org/2000/svg', one = function (name) { return fig.querySelector('[data-' + name + ']'); };
  var stage = one('stage'), said = one('said'), atoms = one('atoms'), bonds = one('bonds');
  var turn = 0.3, tip = 0.8, swing = 0, mix = 0, goal = 0, held = null, seen = false, rest = false, last = 0, moving = false;
  function make(name, cls, into) { var el = document.createElementNS(NS, name); el.setAttribute('class', cls); into.appendChild(el); return el; }
  var lines = LINKS.map(function () { return make('path', 'ml-b', bonds); });
  var balls = KIND.split('').map(function (k, i) { return { i: i, el: make('circle', 'ml-' + k.toLowerCase() + (i >= AIR.length ? ' new' : ''), atoms) }; });

  function draw() {
    var ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(tip), sp = Math.sin(tip), extra = Math.max(0, mix * 2 - 1);
    var at = VAT.map(function (to, i) {
      var from = AIR[i], p = from ? to.map(function (n, k) { return from[k] + (n - from[k]) * mix; }) : to.map(function (n) { return n * (1 + (1 - extra) * 0.9); });
      var x = p[0] * ct + p[2] * st, z = p[2] * ct - p[0] * st, y = p[1] * cp - z * sp, d = p[1] * sp + z * cp, k = 17 / (17 - d);
      return [240 + x * 31 * k, 165 - y * 31 * k, d, k];
    });
    LINKS.forEach(function (link, n) {
      var a = at[link[0]], b = at[link[1]], order = mix < 0.5 ? link[2] : link[3], dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy) || 1, ox = -dy / long * 4, oy = dx / long * 4;
      var piece = function (s) { return 'M' + (a[0] + ox * s).toFixed(1) + ' ' + (a[1] + oy * s).toFixed(1) + 'L' + (b[0] + ox * s).toFixed(1) + ' ' + (b[1] + oy * s).toFixed(1); };
      lines[n].setAttribute('d', order === 2 ? piece(1) + piece(-1) : piece(0));
      lines[n].style.strokeWidth = order === 2 ? 3.4 : 5;
      lines[n].style.opacity = order ? 1 : 0;
    });
    balls.forEach(function (ball) {
      var p = at[ball.i];
      ball.d = p[2];
      ball.el.setAttribute('cx', p[0].toFixed(1));
      ball.el.setAttribute('cy', p[1].toFixed(1));
      ball.el.setAttribute('r', (SIZE[KIND[ball.i]] * p[3]).toFixed(1));
      ball.el.style.opacity = ball.i < AIR.length ? 1 : Math.min(1, mix * 2.5);
    });
    balls.sort(function (a, b) { return a.d - b.d; }).forEach(function (ball, n) { if (atoms.children[n] !== ball.el) atoms.insertBefore(ball.el, atoms.children[n]); });
  }
  function frame(time) {
    var step = Math.min(time - (last || time), 50);
    last = time;
    if (mix !== goal) mix = goal > mix ? Math.min(goal, mix + step / 1100) : Math.max(goal, mix - step / 1100);
    if (!held && !rest) { swing += step / 1700; turn = 0.3 * Math.cos(swing); tip = 0.8 + 0.35 * Math.sin(swing * 0.7); }
    draw();
    moving = seen && !kit.reduced() && (!rest || mix !== goal);
    if (moving) window.requestAnimationFrame(frame); else last = 0;
  }
  function wake() { if (kit.reduced()) { mix = goal; draw(); return; } if (!moving && seen) { moving = true; window.requestAnimationFrame(frame); } }
  function put(where) {
    goal = where === 'vat' ? 1 : 0;
    stage.classList.toggle('is-air', !goal);
    Array.prototype.forEach.call(fig.querySelectorAll('[data-go]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-go') === where)); });
    said.textContent = '';
    Array.prototype.forEach.call(fig.querySelector('[data-word="' + where + '"] [data-text]').children, function (child) { said.appendChild(child.cloneNode(true)); });
    wake();
  }
  Array.prototype.forEach.call(fig.querySelectorAll('[data-go]'), function (b) { b.addEventListener('click', function () { put(b.getAttribute('data-go')); }); });
  stage.addEventListener('pointerdown', function (event) { held = { x: event.clientX, y: event.clientY, turn: turn, tip: tip }; rest = true; stage.setPointerCapture(event.pointerId); });
  stage.addEventListener('pointermove', function (event) { if (!held) return; turn = held.turn + (event.clientX - held.x) / 110; tip = Math.max(-1.6, Math.min(1.6, held.tip + (event.clientY - held.y) / 110)); draw(); });
  ['pointerup', 'pointercancel'].forEach(function (name) { stage.addEventListener(name, function () { held = null; }); });
  stage.addEventListener('keydown', function (event) {
    var way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!way) return;
    event.preventDefault();
    rest = true;
    turn += way[0] * 0.2;
    tip = Math.max(-1.6, Math.min(1.6, tip + way[1] * 0.2));
    draw();
  });
  stage.tabIndex = 0;
  kit.seen(function (yes) { seen = yes; if (yes) wake(); });
  fig.querySelector('.ml').classList.add('is-live');
  one('live').hidden = false;
  said.hidden = false;
  one('all').hidden = true;
  put('air');
  draw();
});
