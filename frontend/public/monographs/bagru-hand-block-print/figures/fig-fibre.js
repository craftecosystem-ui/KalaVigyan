BP.figure('fig-fibre', function (fig, kit) {
  'use strict';
  var all = function (s) { return Array.prototype.slice.call(fig.querySelectorAll(s)); }, two = function (s) { return s.split(' ').map(Number); };
  var range = fig.querySelector('[data-r]'), play = fig.querySelector('[data-play]'), goes = all('[data-go]');
  var vat = fig.querySelector('[data-vat]'), mic = fig.querySelector('[data-mic]'), green = fig.querySelector('[data-green]'), front = fig.querySelector('[data-front]');
  var DIP = 0.25, LIFT = 0.5, AIR = 0.6;
  var dye = all('.fi-d').map(function (el) { return { el: el, h: two(el.getAttribute('data-h')), t: two(el.getAttribute('data-t')), e: Number(el.getAttribute('data-e')) }; });
  var oxygen = all('.fi-o').map(function (el) { return { el: el, a: dye[el.getAttribute('data-a')], b: dye[el.getAttribute('data-b')], s: two(el.getAttribute('data-s')), e: Number(el.getAttribute('data-e')) }; });
  var water = all('.fi-r').map(function (el) { return { el: el, f: two(el.getAttribute('data-f')), g: two(el.getAttribute('data-g')), e: Number(el.getAttribute('data-e')) }; });
  var count = {};
  all('[data-c]').forEach(function (el) { count[el.getAttribute('data-c')] = el; });
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function phase(t) { return t < DIP ? 'In the vat' : t < LIFT ? 'The dip' : t < AIR ? 'Lifted' : t < 1 ? 'In the air' : 'All blue'; }
  function draw(t) {
    var up = t < LIFT ? ease((t - DIP) / 0.1) : 1 - ease((t - LIFT) / 0.09);
    vat.setAttribute('transform', 'translate(0 ' + (-322 * up).toFixed(1) + ')');
    mic.style.opacity = t < AIR ? 1 : 0.35;
    green.style.opacity = t < DIP + 0.05 ? 0 : t < LIFT ? ease((t - DIP - 0.05) / 0.2) * 0.7 : 0.9;
    front.setAttribute('height', (118 + 142 * Math.max(0, Math.min(1, (t - AIR) / 0.39))).toFixed(1));
    if (t < AIR) front.setAttribute('height', 0);
    var inside = 0, blue = 0, used = 0;
    dye.forEach(function (d) {
      var k = ease((t - d.e) / 0.05);
      d.x = mix(d.h[0], d.t[0], k); d.y = mix(d.h[1], d.t[1], k); d.b = false;
      if (k >= 1) inside += 1;
      d.el.setAttribute('cx', d.x.toFixed(1)); d.el.setAttribute('cy', d.y.toFixed(1));
    });
    oxygen.forEach(function (o) {
      var k = ease((t - o.e + 0.08) / 0.08), here = t >= AIR - 0.02;
      if (t >= o.e) { o.a.b = o.b.b = true; blue += 2; used += 1; }
      o.el.setAttribute('transform', 'translate(' + mix(o.s[0], (o.a.x + o.b.x) / 2, k).toFixed(1) + ' ' + mix(o.s[1], (o.a.y + o.b.y) / 2, k).toFixed(1) + ')');
      o.el.setAttribute('opacity', here && t < o.e ? 1 : 0);
    });
    dye.forEach(function (d) { d.el.classList.toggle('is-b', d.b); });
    water.forEach(function (w) {
      var k = ease((t - w.e) / 0.05);
      w.el.setAttribute('transform', 'translate(' + mix(w.f[0], w.g[0], k).toFixed(1) + ' ' + mix(w.f[1], w.g[1], k).toFixed(1) + ')');
      w.el.setAttribute('opacity', t >= w.e ? 1 : 0);
    });
    count.l.textContent = inside - blue; count.i.textContent = blue; count.o.textContent = used; count.w.textContent = used * 2;
    var name = phase(t);
    goes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === name)); });
    range.setAttribute('aria-valuetext', name + ': ' + (inside - blue) + ' leucoindigo and ' + blue + ' indigo in the fibre');
    return name;
  }
  var running = false, last = 0;
  function stop() { running = false; play.textContent = 'Play'; }
  function step(time) {
    if (!running) return;
    var now = Number(range.value) + Math.min(60, time - (last || time)) / 11;
    last = time;
    range.value = now; draw(Math.min(1, now / 1000));
    if (now >= 1000) { stop(); kit.say('All 24 grains are blue. 12 oxygen are used and 24 water made.'); return; }
    window.requestAnimationFrame(step);
  }
  play.addEventListener('click', function () {
    if (running) { stop(); return; }
    if (kit.reduced()) {
      var next = goes.filter(function (b) { return Number(b.getAttribute('data-go')) > Number(range.value); })[0] || goes[0];
      next.click(); return;
    }
    if (Number(range.value) >= 800) range.value = 0;
    range.step = 'any'; running = true; last = 0; play.textContent = 'Pause';
    window.requestAnimationFrame(step);
  });
  goes.forEach(function (b) { b.addEventListener('click', function () { stop(); range.value = b.getAttribute('data-go'); kit.say(draw(Number(range.value) / 1000) + '. ' + range.getAttribute('aria-valuetext')); }); });
  range.addEventListener('input', function () { stop(); draw(Number(range.value) / 1000); });
  all('[data-live]').forEach(function (el) { el.hidden = false; });
  draw(0.8);
});
