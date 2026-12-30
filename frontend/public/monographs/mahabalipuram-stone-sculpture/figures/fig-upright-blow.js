BP.figure('fig-upright-blow', function (fig, kit) {
  'use strict';
  function pick(buttons, choose) {
    buttons.forEach(function (button, index) {
      button.addEventListener('click', function () { set(index); choose(button.dataset.v, true); });
      button.addEventListener('keydown', function (event) {
        var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        buttons[(index + step + buttons.length) % buttons.length].focus();
      });
    });
    function set(index) {
      buttons.forEach(function (button, place) {
        button.setAttribute('aria-pressed', String(place === index));
        button.tabIndex = place === index ? 0 : -1;
      });
    }
    return set;
  }
  var drawing = fig.querySelector('.fig-drawing > svg');
  var hit = fig.querySelector('[data-hit]');
  var fresh = fig.querySelector('[data-new]');
  var LAST = 5;
  var count = 3;
  function show() {
    drawing.setAttribute('data-n', count);
    hit.disabled = false;
  }
  hit.addEventListener('click', function () {
    count = count >= LAST ? 1 : count + 1;
    show();
    kit.say(count === LAST ? 'Five pits in a line. The next blow starts a fresh face.' : count + (count === 1 ? ' pit. ' : ' pits. ') + 'Each blow breaks out a little stone.');
  });
  fresh.addEventListener('click', function () { count = 0; show(); kit.say('A face with no pit in it yet.'); });
  pick(Array.prototype.slice.call(fig.querySelectorAll('[data-v]')).filter(function (node) { return node.tagName === 'BUTTON'; }), function (value) {
    drawing.setAttribute('data-tool-now', value);
    kit.say(value === 'curved' ? 'The curved chisel, held up by a piece of wood.' : 'The short point.');
  });
  var LEFT = 320, WIDE = 1120, HIGH = 900, SEEN = 440;
  var board = fig.querySelector('.ub-stage');
  var canvas = board.querySelector('canvas');
  var slide = fig.querySelector('.ub-across input');
  var tools = Array.prototype.slice.call(fig.querySelectorAll('[data-tool-hand]'));
  var STEP = { point: 13, rub: 15, fine: 1.6 };
  var HELD = {
    point: 'In your hand: the point. Strike the brown rock.',
    rub: 'In your hand: the rubbing stone. Rub the pale, struck part.',
    fine: 'In your hand: the fine chisel. Draw on the black.'
  };
  var hand = 'point', place = 0, stone = null, first = null, box = null, asked = 0, last = null, making = null, waiting = [], pen = canvas.getContext('2d'), told = '';
  function* carve() {
    const W = WIDE, H = HIGH;
    const N = W * H, F = () => new Float32Array(N);
    const hash = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
    const noise = function* (cx, cy, s) { const o = F(); for (let y = 0; y < H; y++) { if (y % 60 === 59) yield; const v = y / cy, j = Math.floor(v), b = v - j, fb = b * b * (3 - 2 * b); let pi = -9, p = 0, q = 0, r = 0, t = 0; for (let x = 0; x < W; x++) { const u = (x + LEFT) / cx, i = Math.floor(u), a = u - i, fa = a * a * (3 - 2 * a); if (i !== pi) { pi = i; p = hash(i, j, s); q = hash(i + 1, j, s); r = hash(i, j + 1, s); t = hash(i + 1, j + 1, s); } o[y * W + x] = (p + (q - p) * fa) * (1 - fb) + (r + (t - r) * fa) * fb; } } return o; };
    const n1 = yield* noise(210, 170, 1), n2 = yield* noise(74, 60, 2), n3 = yield* noise(25, 22, 3), n4 = yield* noise(9, 8, 4), n5 = yield* noise(3.4, 3.1, 5), n6 = yield* noise(1.3, 1.3, 6), n7 = yield* noise(11, 2.6, 7);
    const s = { W, H, T: F(), L: F(), h: F(), K: F(), P: F(), V: F(), G: F(), n3, n4 };
    const cx = 925, cy = 505, A = 385, S = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
    const G = (d, w) => Math.exp(-d * d / (w * w));
    for (let y = 0; y < H; y++) { if (y % 12 === 11) yield; for (let at = 0; at < W; at++) {
      const x = at + LEFT, k = y * W + at, u = (x - cx) / A, a = Math.abs(u), arch = a < 1 ? Math.pow(1 - a * a, 0.72) : 0, tail = a >= 1 ? (a - 1) * 60 : 0;
      const yu = cy - 128 * arch + (u > 0 ? -14 * u : 26 * -u) + (u > 1 ? -tail : 0), yl = cy + 92 * (a < 1 ? 1 - a * a : 0) + (u > 0 ? -14 * u : 26 * -u) + (u > 1 ? -tail : 0);
      const inside = y > yu && y < yl, mid = (yu + yl) / 2, hh = Math.max(1, (yl - yu) / 2), v = (y - mid) / hh;
      let t = -34 * Math.exp(-(((x - cx) / 520) ** 2 + ((y - cy + 20) / 210) ** 2) * 1.4) - 16 * S(120, 560, x - cx);
      const f = u < 0 ? S(1.0, 0.9, a) : S(1.6, 1.0, a), ts = u < 0 ? Math.max(0.08, Math.pow(arch, 0.7)) : 1;
      if (inside && a < 1) { t += 6 + 40 * Math.sqrt(Math.max(0, 1 - v * v)) * (0.35 + 0.65 * arch); const d = Math.hypot(x - cx + 8, y - cy + 34); t -= 5.5 * G(d - 92, 5) + 4 * G(d - 60, 4) + 24 * S(30, 20, d); }
      const du = (yu - y) / ts, dl = (y - yl) / ts;
      if (du >= 0) t += f * (30 * S(-1, 5, du) * S(64, 34, du) * (0.55 + 0.45 * arch) - 9 * G(du - 62, 7) + 12 * S(70, 100, du) * S(210, 120, du) * (u < 0 ? S(0.98, 0.45, a) : 1));
      if (dl >= 0) t += f * (18 * S(-1, 5, dl) * S(34, 15, dl) * (0.5 + 0.5 * arch) - 5 * G(dl - 34, 6));
      const w = (x - cx + 10) / 470, yb = cy - 288 + 122 * w * w + 14 * w, db = y - yb, fb = S(1.06, 0.72, Math.abs(w));
      t += fb * (26 * S(-7, 3, db) * S(118, 26, db)) + 5 * n1[k] ;
      s.T[k] = t;
      const ph = (y + x * 0.2 + 16 * n1[k] + 7 * n2[k]) / 1.75;
      s.L[k] = 1.5 * Math.sin(ph) * (0.55 + 0.75 * Math.abs(n7[k])) + 0.8 * n5[k] + 0.35 * n6[k] + 1.0 * n4[k];
      const pit = Math.min(0, n4[k] * 0.6 + n5[k] * 0.6 + 0.35) * 9;
      s.G[k] = 66 + 34 * n1[k] + 20 * n2[k] + 7 * n3[k] + pit + 0.9 * n5[k] + 0.5 * n6[k];
      s.D = s.D || F(); s.D[k] = 0.10 * n6[k] + 0.07 * n5[k] + 0.09 * n3[k];
      const e = 20 * n3[k] + 9 * n4[k] + 34 * n2[k];
      const pol = S(6, -6, x - 965 - 0.16 * (y - 450) + e * 0.55), cut = S(6, -6, x - 1215 + 0.18 * (y - 450) + e), ledge = Math.min(1, S(0, 26, y - 44 + e * 0.6) * S(0, 26, 868 - y + e * 0.6));
      s.K[k] = cut * ledge; s.P[k] = Math.min(pol, s.K[k] > 0.98 ? 1 : 0);
      if (s.P[k] > 0.6) { const c = Math.hypot(x - cx + 8, y - cy + 34); let q = 9; if (a < 1.0 || (u > 0 && a < 1.45)) { q = Math.min(Math.abs(du - 1), Math.abs(dl - 1), du > 0 ? Math.abs(du - 62) + 0.6 : 9); if (a > 1) q = Math.min(Math.abs(du - 62) + 0.6, Math.abs(du)); } if (inside && a < 1) q = Math.min(q, Math.abs(c - 92), Math.abs(c - 60) + 0.8); if (fb > 0.4) q = Math.min(q, Math.abs(db + 3)); s.V[k] = q < 2.4 ? 1 : 0; }
    } }
    for (let k = 0; k < N; k++) { if (k % 200000 === 0) yield; settle(s, k); }
    return s;
  }
  function settle(s, k) { const form = s.T[k] + s.L[k] * (1 - s.P[k]) - 2.6 * s.V[k], raw = Math.max(form, s.T[k] + s.G[k]); s.h[k] = s.K[k] >= 1 ? form : raw + (form - raw) * s.K[k]; }
  function paint(s, img, x0, y0, x1, y1) {
    const { W, H, h, K, P, V, D } = s, d = img.data; x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    const lx = -0.56, ly = -0.60, lz = 0.572, sl = lz / 0.8207, ux = lx / 0.8207, uy = ly / 0.8207, st = [2, 4, 7, 11, 16, 23, 32, 44, 60, 80, 104];
    const iw = x1 - x0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const k = y * W + x, xa = x > 0 ? k - 1 : k, xb = x < W - 1 ? k + 1 : k, ya = y > 0 ? k - W : k, yb = y < H - 1 ? k + W : k;
      const gx = (h[xb] - h[xa]) / 2, gy = (h[yb] - h[ya]) / 2, n = Math.sqrt(gx * gx + gy * gy + 1); let lam = (-gx * lx - gy * ly + lz) / n; if (lam < 0) lam = 0;
      let oc = 0; for (let i = 0; i < 11; i++) { const X = (x + ux * st[i]) | 0, Y = (y + uy * st[i]) | 0; if (X < 0 || Y < 0) break; const o = (h[Y * W + X] - h[k] - st[i] * sl) / (4 + st[i] * 0.10); if (o > oc) oc = o; } if (oc > 1) oc = 1;
      const lit = lam * (1 - oc * 0.93) * 1.2, am = 0.25 * (1 - 0.35 * oc), p = P[k] * (1 - V[k]), w = K[k], g = 1 + D[k];
      let r = (0.40 + 0.33 * w) * g, q = (0.355 + 0.365 * w) * g, b = (0.325 + 0.372 * w) * g;
      r *= lit + am * 0.95; q *= lit * 0.97 + am * 0.98; b *= lit * 0.915 + am;
      if (p > 0) { const nx = -gx / n, ny = -gy / n, nz = 1 / n; const hv = nx * -0.3 + ny * -0.36 + nz * 0.883; let sp = hv > 0 ? Math.pow(hv, 90) : 0; const sk = Math.max(0, -ny * 0.8 - nx * 0.35); let wn = 1 - Math.abs(ny * 1.0 + nx * 0.55 + 0.30) / 0.10; wn = wn < 0 ? 0 : wn * wn * (3 - 2 * wn); const tt = (x + LEFT) * 0.42 + y + 1.5 * s.n3[k]; const bd = x + LEFT < 430 ? 0 : (tt > 560 && tt < 700 ? Math.pow((tt - 560) / 140, 2) * 0.15 * Math.min(1, (700 - tt) / 5) : tt > 1010 && tt < 1130 ? Math.pow((1130 - tt) / 120, 2) * 0.13 * Math.min(1, (tt - 1010) / 4) : 0) * Math.min(1, (x + LEFT - 430) / 160); const m = (bd + sp * 0.42 + sk * 0.16 + wn * 0.34) * (1 - 0.75 * oc); const c = 0.062 * (1 + D[k] * 0.7) * (1 - 0.4 * oc); r += (c + m * 0.86 - r) * p; q += (c * 1.12 + m * 0.93 - q) * p; b += (c * 1.27 + m - b) * p; }
      const j = ((y - y0) * iw + (x - x0)) * 4; d[j] = 255 * Math.pow(r > 1 ? 1 : r, 0.94); d[j + 1] = 255 * Math.pow(q > 1 ? 1 : q, 0.94); d[j + 2] = 255 * Math.pow(b > 1 ? 1 : b, 0.94); d[j + 3] = 255;
    }
  }
  function dab(s, X, Y, tool) {
    const { W, H } = s, R = tool === 'point' ? 30 : tool === 'rub' ? 46 : 3; let done = 0, any = 0;
    for (let y = Math.max(0, Y - R - 8 | 0); y < Math.min(H, Y + R + 8); y++) for (let x = Math.max(0, X - R - 8 | 0); x < Math.min(W, X + R + 8); x++) {
      const k = y * W + x, q = Math.hypot(x - X, y - Y) + (tool === 'fine' ? 0 : 7 * s.n4[k] + 5 * s.n3[k]); if (q > R) continue; any++;
      if (tool === 'point') { if (s.P[k] > 0) { s.P[k] = 0; s.V[k] = 0; done++; } else if (s.K[k] < 1) { s.K[k] = Math.min(1, s.K[k] + 0.30 * (1.25 - q / R)); done++; } }
      else if (tool === 'rub') { if (s.K[k] > 0.97) { s.K[k] = 1; if (s.V[k] === 0 && s.P[k] < 1) { s.P[k] = Math.min(1, s.P[k] + 0.17 * (1.2 - q / R)); done++; } } }
      else if (s.P[k] > 0.6) { s.V[k] = 1; done++; }
      settle(s, k);
    }
    return any ? done / any : 0;
  }
  function tell(words) { if (words !== told) { told = words; kit.say(words); } }
  function ready(then) {
    if (stone) return then();
    waiting.push(then);
    if (making) return;
    making = carve();
    board.setAttribute('aria-busy', 'true');
    (function work() {
      var until = performance.now() + 10, turn;
      do { turn = making.next(); } while (!turn.done && performance.now() < until);
      if (!turn.done) return void setTimeout(work, 0);
      stone = turn.value;
      first = { K: stone.K.slice(), P: stone.P.slice(), V: Uint8Array.from(stone.V) };
      box = [0, 0, WIDE, HIGH];
      draw();
      canvas.hidden = false;
      board.removeAttribute('aria-busy');
      waiting.splice(0).forEach(function (one) { one(); });
    })();
  }
  function draw() {
    asked = 0;
    if (!box) return;
    var x0 = Math.max(SEEN - LEFT, box[0] | 0), y0 = Math.max(0, box[1] | 0), x1 = Math.min(WIDE, Math.ceil(box[2])), y1 = Math.min(HIGH, Math.ceil(box[3]));
    box = null;
    if (x1 <= x0 || y1 <= y0) return;
    var image = pen.createImageData(x1 - x0, y1 - y0);
    paint(stone, image, x0, y0, x1, y1);
    pen.putImageData(image, x0 - (SEEN - LEFT), y0);
  }
  function soon(area) {
    box = box ? [Math.min(box[0], area[0]), Math.min(box[1], area[1]), Math.max(box[2], area[2]), Math.max(box[3], area[3])] : area;
    if (!asked) asked = requestAnimationFrame(draw);
  }
  function touch(x, y) {
    if (x < SEEN - LEFT) return 0;
    var done = dab(stone, x, y, hand), far = hand === 'fine' ? 8 : 66;
    soon([x - far, y - far, x + far + 84, y + far + 84]);
    return done;
  }
  function answer(done) {
    if (done < 0.02) tell(hand === 'rub' ? 'Nothing takes the polish here. Strike this rock down first.' : hand === 'fine' ? 'A fine line shows only on the black. Polish this passage first.' : 'The form is reached here. Now rub it, or strike elsewhere.');
    else tell(hand === 'point' ? 'Struck: pale, in rows of tool marks.' : hand === 'rub' ? 'Rubbed: darker with every pass.' : 'Cut into the polish: a pale line.');
  }
  function spot(event) {
    var seat = board.getBoundingClientRect(), k = 1000 / seat.width;
    return [(event.clientX - seat.left) * k + SEEN - LEFT, (event.clientY - seat.top) * k];
  }
  board.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    var at = spot(event);
    last = at;
    board.setPointerCapture(event.pointerId);
    if (event.pointerType === 'mouse') event.preventDefault();
    ready(function () { answer(touch(at[0], at[1])); });
  });
  board.addEventListener('pointermove', function (event) {
    if (!last || !stone) return;
    var at = spot(event), from = last, step = STEP[hand], long = Math.hypot(at[0] - from[0], at[1] - from[1]);
    if (long < step) return;
    var count = Math.floor(long / step), done = 0, ux = (at[0] - from[0]) / long * step, uy = (at[1] - from[1]) / long * step;
    for (var i = 1; i <= count; i += 1) done = Math.max(done, touch(from[0] + ux * i, from[1] + uy * i));
    last = [from[0] + ux * count, from[1] + uy * count];
    answer(done);
  });
  ['pointerup', 'pointercancel'].forEach(function (name) { board.addEventListener(name, function () { last = null; }); });
  function hold(tool) {
    hand = tool;
    place = 0;
    slide.value = '0';
    slide.setAttribute('aria-valuetext', 'The tool at the left edge');
    tools.forEach(function (button) {
      var on = button.getAttribute('data-tool-hand') === tool;
      button.setAttribute('aria-pressed', String(on));
      button.tabIndex = on ? 0 : -1;
    });
  }
  tools.forEach(function (button, index) {
    button.addEventListener('click', function () { hold(button.getAttribute('data-tool-hand')); tell(HELD[hand]); ready(function () {}); });
    button.addEventListener('keydown', function (event) {
      var step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      tools[(index + step + tools.length) % tools.length].focus();
    });
  });
  slide.addEventListener('input', function () {
    ready(function () {
      var now = Number(slide.value), a = Math.min(now, place), b = Math.max(now, place), done = 0, i, j, x, y;
      if (now === place) return;
      place = now;
      slide.setAttribute('aria-valuetext', 'The tool ' + now * 2 + ' per cent of the way across');
      for (i = a; i <= b; i += 1) {
        x = 460 - LEFT + i * 19.4;
        if (hand === 'fine') for (j = 0; j <= 12; j += 1) done = Math.max(done, touch(x + j * 1.6, 700 + 9 * Math.sin((x + j * 1.6) / 9)));
        else for (j = 0; j < (hand === 'point' ? 5 : 8); j += 1) for (y = 78; y < 850; y += 24) done = Math.max(done, touch(x, y));
      }
      answer(done);
    });
  });
  function anew(raw) {
    ready(function () {
      stone.K.set(first.K); stone.P.set(first.P); stone.V.set(first.V);
      if (raw) for (var y = 0; y < HIGH; y += 1) for (var x = 104; x < WIDE; x += 1) {
        var k = y * WIDE + x;
        if (x + LEFT > 436 + 9 * stone.n3[k] + 5 * stone.n4[k]) { stone.K[k] = 0; stone.P[k] = 0; stone.V[k] = 0; }
      }
      for (var at = 0; at < stone.h.length; at += 1) settle(stone, at);
      soon([0, 0, WIDE, HIGH]);
      hold('point');
      tell(raw ? 'Raw rock. The eye is still inside it.' : 'Half done, as it was. In your hand: the point.');
    });
  }
  fig.querySelector('[data-raw]').addEventListener('click', function () { anew(true); });
  fig.querySelector('[data-half]').addEventListener('click', function () { anew(false); });
  fig.querySelectorAll('.ub-hand[hidden]').forEach(function (part) { part.hidden = false; });
});
