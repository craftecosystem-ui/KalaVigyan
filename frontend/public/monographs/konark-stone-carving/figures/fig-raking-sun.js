BP.figure('fig-raking-sun', function (fig, kit) {
  'use strict';
  const TAU = Math.PI * 2;
  const sst = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const facet = (x, y, n, k) => {
    const a = 0.75 + 0.55 * Math.sin(x * 2.1 + 1.3) + 0.5 * Math.sin(y * 2.7 - x * 1.1), c = Math.cos(a), s = Math.sin(a);
    const w = 0.35 * Math.sin(x * n * 0.31 + y * n * 0.17) + 0.25 * Math.sin(y * n * 0.53 - x * n * 0.21);
    const u = (x * c + y * s) * n + w, v = (-x * s + y * c) * n * 0.22 + w;
    const row = Math.floor(u), f = u - row, e = v + hash(row, 3) * 5, g = e - Math.floor(e), m = hash(row, Math.floor(e));
    const cut = 1 - Math.pow(Math.abs(f - 0.5) * 2, 1.6);
    return k * (0.5 - cut * (0.55 + 0.45 * m) * (0.35 + 0.65 * sst(0, 0.16, g) * sst(1, 0.7, g))) + k * 0.8 * Math.sin(x * 7.3 + 1) * Math.sin(y * 6.1);
  };
  const roll = (d, w) => { const t = d / w; return t * t < 1 ? Math.sqrt(1 - t * t) : 0; };
  const wide = (s) => s < 0.5 ? 0.045 + 0.07 * sst(0.26, 0.5, s) : s < 0.62 ? 0.115 - 0.068 * sst(0.5, 0.62, s) : 0.047 + 0.04 * sst(0.66, 0.85, s);
  const rosette = (x, y, R, n) => {
    const d = Math.sqrt(x * x + y * y) / R; if (d > 1) return 0;
    const a = Math.atan2(y, x), p = Math.abs(Math.cos(a * n / 2));
    const petal = sst(0, 0.35, p - Math.abs(d - 0.55) * 1.7);
    return Math.max(petal * 0.6 * (0.6 + 0.4 * p), d < 0.24 ? 0.9 * roll(d, 0.24) : 0);
  };
  function wheel(x, y, stage) {
    const r = Math.sqrt(x * x + y * y);
    if (stage === 0) return 0.2;
    if (stage === 1) return 0.075 + 0.105 * sst(1.08, 1.03, r) + facet(x, y, 30, 0.017);
    const fin = stage === 4 || stage === 5, th = Math.atan2(y, x);
    let h = 0;
    if (r < 0.86) {
      if (fin) {
        const gx = Math.cos(x * 176), gy = Math.cos(y * 176);
        h = 0.006 * sst(-0.2, 0.7, gx * gy) * sst(-0.75, -0.55, Math.cos(x * 44)) + 0.007 * sst(-0.8, -0.95, Math.cos(x * 44));
      }
    }
    if (r > 0.835 && r < 1.02) {
      let q = 0.088 * sst(0.835, 0.85, r) * sst(1.012, 0.998, r);
      if (fin) {
        q += 0.024 * roll(r - 0.985, 0.014) + 0.022 * roll(r - 0.853, 0.012);
        const nb = 150, bt = ((th / TAU * nb) % 1 + 1) % 1 - 0.5;
        const bw = 0.0098; const bx = bt * TAU * r / nb;
        const b1 = r - 0.962, b2 = r - 0.876;
        q += 0.015 * Math.sqrt(Math.max(0, 1 - (bx * bx + b1 * b1) / (bw * bw))) + 0.014 * Math.sqrt(Math.max(0, 1 - (bx * bx + b2 * b2) / (bw * bw)));
        const nc = 40, cc = th / TAU * nc, ci = Math.floor(cc), ct = (cc - ci - 0.5) * TAU * 0.919 / nc, cr = r - 0.919;
        const d = Math.sqrt(ct * ct + cr * cr), flip = ci % 2 ? 1 : -1;
        if (d < 0.041) {
          const sp = Math.sin(flip * Math.atan2(cr, ct) * 1 + d * 270);
          q += 0.02 * sst(0.0, 0.7, sp) * sst(0.041, 0.034, d);
        } else q += 0.014 * sst(0.0, 0.5, Math.cos(ct * 150) * Math.cos(cr * 150));
        q -= 0.012 * sst(0.012, 0, Math.abs(d - 0.0415)) ;
      }
      h = Math.max(h, q);
    }
    if (r > 0.17 && r < 0.86) {
      const k = Math.round(th / (TAU / 8)), a = th - k * TAU / 8, s = r * Math.cos(a), t = r * Math.sin(a), w = wide(s), e = w - Math.abs(t);
      if (e > -0.004) {
        let q = 0.082 * sst(-0.004, 0.012, e);
        if (fin) {
          q += 0.013 * roll(e - 0.011, 0.008);
          if (e > 0.024) {
            const bs = ((s * 46) % 1 + 1) % 1 - 0.5, bx = bs / 46;
            q += 0.009 * Math.sqrt(Math.max(0, 1 - (bx * bx + (e - 0.029) * (e - 0.029)) / 0.000064));
          }
          const md = Math.sqrt((s - 0.5) * (s - 0.5) + t * t);
          if (md < 0.082) {
            q = 0.09 + 0.022 * roll(md - 0.074, 0.009);
            if (md < 0.066) q = 0.066 + 0.034 * rosette(s - 0.5, t, 0.062, 8);
          } else if (Math.abs(t) < 0.02) q += 0.012 * sst(-0.2, 0.6, Math.cos(s * 150 + Math.abs(t) * 160)) * sst(0.02, 0.012, Math.abs(t));
        }
        h = Math.max(h, q);
      }
      const k2 = Math.round((th - TAU / 16) / (TAU / 8)), a2 = th - TAU / 16 - k2 * TAU / 8, s2 = r * Math.cos(a2), t2 = r * Math.sin(a2);
      const tw = fin ? 0.0165 + 0.0055 * Math.abs(Math.cos(s2 * 52)) + 0.002 * Math.cos(s2 * 17) : 0.024;
      const q2 = 0.03 * sst(tw + 0.002, tw - 0.003, Math.abs(t2)) + 0.03 * roll(t2, tw);
      if (s2 > 0.2) h = Math.max(h, q2);
    }
    if (r < 0.29) {
      let q = 0.108 * sst(0.285, 0.272, r);
      if (fin) {
        q += 0.02 * roll(r - 0.27, 0.012);
        const np = 28, pt = ((th / TAU * np) % 1 + 1) % 1 - 0.5, pw = Math.abs(pt) * 2;
        if (r > 0.19 && r < 0.255) q += 0.024 * sst(0, 0.5, 1 - pw - 2.2 * Math.pow(Math.max(0, (r - 0.215) / 0.04), 2)) ;
        q += 0.02 * roll(r - 0.178, 0.012);
      }
      if (r < 0.165) q = Math.max(q, 0.108 + 0.085 * sst(0.165, 0.118, r));
      if (fin && r < 0.115) q = 0.193 - 0.02 * sst(0.098, 0.09, r) + 0.034 * rosette(x, y, 0.086, 10);
      h = Math.max(h, q);
    }
    if (stage === 5) h += facet(x, y, 62, 0.0075);
    if (stage === 2) h = h * 0.9 + 0.028 + facet(x, y, 52, 0.0085);
    if (stage === 3) {
      h = h + 0.012 + facet(x, y, 74, 0.0045);
      const n = 22, ix = Math.round(x * n), iy = Math.round(y * n), hx = (ix + 0.3 * (hash(ix, iy) - 0.5)) / n, hy = (iy + 0.3 * (hash(iy, ix) - 0.5)) / n;
      const dd = Math.sqrt((x - hx) * (x - hx) + (y - hy) * (y - hy));
      if (dd < 0.0135 && h < 0.062 && r < 0.86) h -= (0.022 + 0.03 * hash(ix + 5, iy)) * sst(0.0135, 0.0095, dd);
    }
    return h;
  }
  function shade(H, N, d, col, sun, x0, y0, x1, y1, step) {
    const az = (15 + 150 * sun) * Math.PI / 180, el = (17 + 36 * Math.sin(Math.PI * sun)) * Math.PI / 180;
    const lx = Math.cos(az), ly = -Math.sin(az), ce = Math.cos(el), se = Math.sin(el), tan = Math.tan(el);
    const e = Math.max(0, sun * 2 - 1), m = Math.max(0, 1 - sun * 2);
    const sr = 1.2, sg = 1.2 * (0.97 - 0.12 * m - 0.27 * e), sb = 1.2 * (0.9 - 0.26 * m - 0.46 * e);
    const cl = N - 1;
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) {
      const i = y * N + x, h = H[i];
      const l = x > 0 ? i - 1 : i, r = x < cl ? i + 1 : i, t = y > 0 ? i - N : i, b = y < cl ? i + N : i;
      const gx = (H[r] - H[l]) * 0.5, gy = (H[b] - H[t]) * 0.5, n = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      let dif = (-gx * lx * ce - gy * ly * ce + se) * n; if (dif < 0) dif = 0;
      if (dif > 0) {
        let k = 1.6, sh = 0;
        while (k < 120) {
          const px = Math.round(x + lx * k), py = Math.round(y + ly * k);
          if (px < 0 || py < 0 || px > cl || py > cl) break;
          const q = (H[py * N + px] - k * tan - h) / (1.1 + 0.014 * k);
          if (q > sh) { sh = q; if (sh >= 1) break; }
          k = k * 1.12 + 0.7;
        }
        dif *= 1 - Math.min(1, sh);
      }
      const z = N / 900, f = Math.round(6 * z), g = Math.round(16 * z);
      const xa = x > f ? x - f : 0, xb = x + f < cl ? x + f : cl, ya = y > f ? y - f : 0, yb = y + f < cl ? y + f : cl;
      const xc = x > g ? x - g : 0, xd = x + g < cl ? x + g : cl, yc = y > g ? y - g : 0, yd = y + g < cl ? y + g : cl;
      let ao = Math.max(0, (H[y * N + xa] + H[y * N + xb] + H[ya * N + x] + H[yb * N + x]) * 0.25 - h) / (7 * z) + Math.max(0, (H[y * N + xc] + H[y * N + xd] + H[yc * N + x] + H[yd * N + x]) * 0.25 - h) / (16 * z);
      const occ = Math.exp(-ao * 1.25) * (0.62 + 0.38 * n), warm = Math.exp(-ao) * Math.max(0, Math.min(1, gy * n * 0.5 + 0.25)) * 0.6;
      const j = i * 3;
      let R = col[j] * (dif * sr + occ * 0.45 + warm * 0.34), G = col[j + 1] * (dif * sg + occ * 0.465 + warm * 0.2), B = col[j + 2] * (dif * sb + occ * 0.525 + warm * 0.12);
      if (R > 0.8) R = R / (1 + (R - 0.8) * 0.6);
      if (G > 0.8) G = G / (1 + (G - 0.8) * 0.6);
      R = Math.pow(R, 0.893) * 255; G = Math.pow(G, 0.893) * 255; B = Math.pow(B, 0.893) * 255;
      if (step === 1) { const o = i * 4; d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = 255; }
      else for (let v = 0; v < step && y + v < N; v++) for (let u = 0; u < step && x + u < N; u++) { const o = ((y + v) * N + x + u) * 4; d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = 255; }
    }
  }
  const vnoise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), u = sst(0, 1, x - ix), v = sst(0, 1, y - iy);
    return (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v) + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v - 0.5;
  };
  const drawn = (x, y) => {
    const r = Math.sqrt(x * x + y * y), w = 0.0034;
    for (const q of [1, 0.985, 0.876, 0.85, 0.27, 0.178]) if (Math.abs(r - q) < w) return 1;
    if (r > 0.27 && r < 0.85) {
      const th = Math.atan2(y, x), k = Math.round(th / (TAU / 8)), a = th - k * TAU / 8, s = r * Math.cos(a), t = r * Math.sin(a);
      if (Math.abs(Math.abs(t) - wide(s)) < w || Math.abs(Math.sqrt((s - 0.5) * (s - 0.5) + t * t) - 0.082) < w) return 1;
      const a2 = th - TAU / 16 - Math.round((th - TAU / 16) / (TAU / 8)) * TAU / 8;
      if (Math.abs(Math.abs(r * Math.sin(a2)) - 0.02) < w * 0.8) return 0.8;
    }
    return 0;
  };
  function row(y, N, R, S, col, ink, D) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x, u = (x - N / 2) / R, v = (y - N / 2) / R, r = Math.sqrt(u * u + v * v), k = R * 0.5;
      const grain = vnoise(x / 2.6, y / 2.6) * 0.32 + vnoise(x / 34, y / 34) * 1.4 + (vnoise(x / 4 + 90, y / 4) > 0.44 ? -0.5 : 0);
      const edge = 1.075 + 0.02 * vnoise(x / 90, y / 90), block = sst(edge + 0.008, edge - 0.008, r);
      for (let q = 0; q < 5; q++) S[q][i] = (r > edge + 0.02 ? 0 : q < 2 ? wheel(u, v, q) * k * block : r > 1.013 ? 0 : wheel(u, v, q) * k) + grain;
      const t = 1 + 0.16 * vnoise(x / 210 + 7, y / 210) + 0.13 * vnoise(x / 44, y / 44) + 0.1 * vnoise(x / 2.2, y / 2.2), warm = Math.max(0, vnoise(x / 260 + 31, y / 260)) * 0.3;
      col[i * 3] = 0.886 * t * (1 - warm * 0.4); col[i * 3 + 1] = 0.745 * t * (1 - warm * 0.8); col[i * 3 + 2] = 0.627 * t * (1 - warm);
      ink[i] = drawn(u, v) * (0.75 + vnoise(x / 6, y / 6) * 0.5);
      let a = Math.atan2(v, u) / TAU + 0.25 + vnoise(x / 60, y / 60) * 0.012; a -= Math.floor(a);
      const p = a * 5, f = Math.floor(p);
      D[i] = Math.min(4, f + (f < 4 ? sst(0.97, 1, p - f) : 0));
    }
  }
  function mix(H, S, D, C, col, ink, N, x0, y0, x1, y1) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * N + x, d = D[i], q = d >= 4 ? 3 : Math.floor(d), f = d - q;
      H[i] = S[q][i] * (1 - f) + S[q + 1][i] * f;
      const k = ink[i] * Math.max(0, 1 - d * 2.2) * 0.9;
      C[i * 3] = col[i * 3] * (1 - k) + 0.17 * k; C[i * 3 + 1] = col[i * 3 + 1] * (1 - k) + 0.17 * k; C[i * 3 + 2] = col[i * 3 + 2] * (1 - k) + 0.18 * k;
    }
  }
  var art = fig.querySelector('canvas');
  var stage = fig.querySelector('.rs-stage');
  var sun = fig.querySelector('input[type="range"]');
  var hour = fig.querySelector('[data-hour]');
  var chisel = fig.querySelector('[data-a="chisel"]');
  var brush = art.getContext('2d');
  if (!brush) return;
  var small = window.matchMedia('(max-width: 639px)').matches;
  var touch = window.matchMedia('(pointer: coarse)').matches;
  var N = small ? 600 : 900;
  var R = N * 0.442;
  var SLICE = 9;
  var S = null, col, C, ink, D, H, first, img;
  var ready = false, running = false, want = null, job = null, later = 0, y0 = 0;
  var from = null, last = null, armed = !touch;

  function now() { return window.performance.now(); }
  function hourOf(value) { return value < 20 ? 'Early morning' : value < 42 ? 'Morning' : value < 58 ? 'Noon' : value < 80 ? 'Afternoon' : 'Evening'; }
  function rest(y) {
    for (var x = 0; x < N; x += 1) {
      var u = (x - N / 2) / R, v = (y - N / 2) / R;
      var s = u * 0.9 + v * 0.42 + 0.34 + vnoise(x * 900 / N / 60, y * 900 / N / 60) * 0.09;
      first[y * N + x] = s < 0 ? 0 : Math.min(4, Math.floor(s / 0.055));
    }
  }
  function ask(x0, top, x1, bottom, step, blend) {
    var box = { x0: x0, y0: top, x1: x1, y1: bottom, step: step, mix: blend };
    if (want && !(step > 1 && want.step > 1)) {
      box = { x0: Math.min(want.x0, x0), y0: Math.min(want.y0, top), x1: Math.max(want.x1, x1), y1: Math.max(want.y1, bottom), step: Math.min(step, want.step), mix: want.mix || blend };
    } else if (want) box.mix = want.mix || blend;
    want = box;
    if (!running) { running = true; window.requestAnimationFrame(work); }
  }
  function whole(blend) {
    window.clearTimeout(later);
    if (blend) { ask(0, 0, N, N, 1, true); return; }
    ask(0, 0, N, N, 3, false);
    later = window.setTimeout(function () { ask(0, 0, N, N, 1, false); }, 180);
  }
  function work() {
    var start = now();
    if (!job) {
      if (!want) { running = false; return; }
      job = want; want = null;
      job.at = job.y0; job.lit = job.y0; job.sun = Number(sun.value) / 100;
      if (job.step > 1) { job.x0 = 0; job.y0 = 0; job.at = 0; job.lit = 0; job.x1 = N; job.y1 = N; }
    }
    while (job.mix && job.at < job.y1 && now() - start < SLICE) {
      mix(H, S, D, C, col, ink, N, job.x0, job.at, job.x1, Math.min(job.y1, job.at + 2));
      job.at += 2;
    }
    if (!job.mix || job.at >= job.y1) {
      while (job.lit < job.y1 && now() - start < SLICE) {
        shade(H, N, img.data, C, job.sun, job.x0, job.lit, job.x1, Math.min(job.y1, job.lit + 2), job.step);
        job.lit += 2;
      }
      if (job.lit >= job.y1) {
        brush.putImageData(img, 0, 0, job.x0, job.y0, job.x1 - job.x0, job.y1 - job.y0);
        job = null;
        if (!ready) open();
      }
    }
    window.requestAnimationFrame(work);
  }
  function open() {
    ready = true;
    fig.classList.add('rs-on');
    Array.prototype.forEach.call(fig.querySelectorAll('.rs-ctl'), function (one) { one.hidden = false; });
    chisel.hidden = !touch;
  }
  function make() {
    if (!S) {
      S = [0, 1, 2, 3, 4].map(function () { return new Float32Array(N * N); });
      col = new Float32Array(N * N * 3); C = new Float32Array(N * N * 3); ink = new Float32Array(N * N); D = new Float32Array(N * N); H = new Float32Array(N * N); first = new Float32Array(N * N);
      art.width = N; art.height = N;
      img = brush.createImageData(N, N);
    } else {
      var start = now();
      while (y0 < N && now() - start < SLICE) { row(y0, N, R, S, col, ink, D); rest(y0); y0 += 1; }
    }
    if (y0 < N) { window.requestAnimationFrame(make); return; }
    window.requestAnimationFrame(function () {
      D.set(first);
      ask(0, 0, N, N, 1, true);
    });
  }
  function where(event) {
    var box = art.getBoundingClientRect();
    return [(event.clientX - box.left) * N / box.width, (event.clientY - box.top) * N / box.height];
  }
  function cut(a, b) {
    var q = N / 900, W = 48 * q, ax = a[0], ay = a[1], dx = b[0] - ax, dy = b[1] - ay, l = dx * dx + dy * dy || 1;
    var x0 = Math.max(0, Math.floor(Math.min(ax, b[0]) - W)), x1 = Math.min(N, Math.ceil(Math.max(ax, b[0]) + W));
    var top = Math.max(0, Math.floor(Math.min(ay, b[1]) - W)), bottom = Math.min(N, Math.ceil(Math.max(ay, b[1]) + W));
    if (x0 >= x1 || top >= bottom) return;
    for (var y = top; y < bottom; y += 1) for (var x = x0; x < x1; x += 1) {
      var t = ((x - ax) * dx + (y - ay) * dy) / l; t = t < 0 ? 0 : t > 1 ? 1 : t;
      var px = x - ax - dx * t, py = y - ay - dy * t, far = px * px + py * py;
      if (far > W * W) continue;
      var d = Math.sqrt(far) / q + vnoise(x / 9 / q, y / 9 / q) * 9;
      if (d > 40) continue;
      var i = y * N + x, w = sst(40, 31, d), goal = Math.min(4, Math.floor(from[i] + 1.001)), v = from[i] + (goal - from[i]) * w;
      if (v > D[i]) D[i] = v;
    }
    ask(Math.max(0, x0 - 110), Math.max(0, top - 30), Math.min(N, x1 + 110), Math.min(N, bottom + 110), 1, true);
  }
  function arm(on) {
    armed = on;
    stage.classList.toggle('armed', on);
    chisel.setAttribute('aria-pressed', String(touch && on));
  }
  sun.addEventListener('input', function () {
    var name = hourOf(Number(sun.value));
    hour.textContent = name;
    sun.setAttribute('aria-valuetext', name);
    if (ready) whole(false);
  });
  fig.querySelector('[data-a="layer"]').addEventListener('click', function () {
    var low = 4;
    for (var i = 0; i < D.length; i += 1) { D[i] = Math.min(4, Math.floor(D[i] + 1.001)); if (D[i] < low) low = D[i]; }
    whole(true);
    kit.say(low >= 4 ? 'Finished: the tool marks are gone. Now move the sun.' : 'One layer off the whole stone.');
  });
  fig.querySelector('[data-a="fresh"]').addEventListener('click', function () { D.fill(0); whole(true); kit.say('A fresh block, with only the drawing on it.'); });
  fig.querySelector('[data-a="first"]').addEventListener('click', function () { D.set(first); whole(true); kit.say('The stone is as it was at first.'); });
  chisel.addEventListener('click', function () { arm(!armed); kit.say(armed ? 'The chisel is in your hand. Draw it across the stone.' : 'The chisel is down. The page scrolls again.'); });
  art.addEventListener('pointerdown', function (event) {
    if (!ready || !armed || event.button) return;
    try { art.setPointerCapture(event.pointerId); } catch (error) { last = null; }
    from = D.slice(); last = where(event); cut(last, last);
  });
  art.addEventListener('pointermove', function (event) {
    if (!from) return;
    var spot = where(event); cut(last, spot); last = spot;
  });
  ['pointerup', 'pointercancel'].forEach(function (name) {
    art.addEventListener(name, function () { if (from) { from = null; kit.say('One layer off where the chisel went. Pass again to go deeper.'); } });
  });
  arm(armed);
  window.requestAnimationFrame(make);
});
