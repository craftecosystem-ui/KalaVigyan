(function () {
  'use strict';
  var BP = window.BP = window.BP || {};
  var FINEST = 2.6;
  BP.zoom = function (fig, kit) {
    Array.prototype.forEach.call(fig.querySelectorAll('[data-zc]'), function (box) { near(box, kit); });
  };
  function near(box, kit) {
    var one = function (name) { return box.querySelector('[data-zc-' + name + ']'); };
    var list = function (name) { return Array.prototype.slice.call(box.querySelectorAll('[data-zc-' + name + ']')); };
    var W = Number(box.getAttribute('data-w')), H = Number(box.getAttribute('data-h'));
    var stage = one('stage'), inner = one('in'), picture = inner.querySelector('img'), pins = list('pin'), stops = list('text');
    var now = { x: W / 2, y: H / 2, z: 1 }, run = 0, here = 0, held = null, fine = false;

    function base() { var s = stage.clientWidth / stage.clientHeight; return W / H < s ? stage.clientHeight / H : stage.clientWidth / W; }
    function most() { return Math.max(FINEST / base(), 1); }
    function clamp(view) {
      var b = base() * view.z, w = stage.clientWidth / b / 2, h = stage.clientHeight / b / 2;
      view.x = W <= w * 2 ? W / 2 : Math.max(w, Math.min(W - w, view.x));
      view.y = H <= h * 2 ? H / 2 : Math.max(h, Math.min(H - h, view.y));
      return view;
    }
    function fit() {
      var b = base();
      inner.style.width = (W * b).toFixed(1) + 'px';
      inner.style.height = (H * b).toFixed(1) + 'px';
      inner.style.left = '0';
      inner.style.top = '0';
      draw();
    }
    function draw() {
      clamp(now);
      var b = base() * now.z, left = stage.clientWidth / 2 - now.x * b, top = stage.clientHeight / 2 - now.y * b;
      inner.style.transform = 'translate(' + (left - inner.offsetLeft).toFixed(1) + 'px,' + (top - inner.offsetTop).toFixed(1) + 'px) scale(' + now.z.toFixed(4) + ')';
      pins.forEach(function (pin) {
        var x = left + Number(pin.getAttribute('data-x')) * b, y = top + Number(pin.getAttribute('data-y')) * b;
        pin.hidden = x < 4 || y < 4 || x > stage.clientWidth - 4 || y > stage.clientHeight - 4;
        pin.style.left = x.toFixed(1) + 'px';
        pin.style.top = y.toFixed(1) + 'px';
      });
      stage.classList.toggle('is-in', now.z > 1.01);
    }
    function sharpen() {
      if (fine) return;
      fine = true;
      var big = new Image();
      big.onload = function () { picture.removeAttribute('srcset'); picture.removeAttribute('sizes'); picture.src = big.src; };
      big.src = box.getAttribute('data-big');
    }
    function fly(to) {
      if (to.z > 1.01) sharpen();
      clamp(to);
      run += 1;
      var mine = run, from = { x: now.x, y: now.y, z: now.z }, start = 0;
      if (kit.reduced()) { now = to; draw(); return; }
      function frame(time) {
        if (mine !== run) return;
        start = start || time;
        var t = Math.min((time - start) / 1100, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, z = from.z * Math.pow(to.z / from.z, e);
        var along = Math.abs(to.z - from.z) < 0.02 ? e : (1 / z - 1 / from.z) / (1 / to.z - 1 / from.z);
        now = { x: from.x + (to.x - from.x) * along, y: from.y + (to.y - from.y) * along, z: z };
        draw();
        if (t < 1) window.requestAnimationFrame(frame);
      }
      window.requestAnimationFrame(frame);
    }
    function mark(n) {
      here = n;
      pins.forEach(function (pin, i) { pin.classList.toggle('is-here', i + 1 === n); });
      stops.forEach(function (item, i) { item.classList.toggle('is-here', i + 1 === n); });
    }
    function go(n) {
      var stop = stops[n - 1];
      mark(n);
      fly({ x: Number(stop.getAttribute('data-x')), y: Number(stop.getAttribute('data-y')), z: Math.max(1, Math.min(most(), stage.clientWidth / base() / Number(stop.getAttribute('data-size')))) });
      kit.say(stop.querySelector('h4').textContent + '.');
    }
    function by(k) { mark(0); fly({ x: now.x, y: now.y, z: Math.max(1, Math.min(most(), now.z * k)) }); }
    pins.forEach(function (pin, i) { pin.addEventListener('click', function () { go(i + 1); }); });
    list('go').forEach(function (button, i) { button.disabled = false; button.addEventListener('click', function () { go(i + 1); }); });
    list('by').forEach(function (button) { button.addEventListener('click', function () { by(Number(button.getAttribute('data-zc-by'))); }); });
    one('whole').addEventListener('click', function () { mark(0); fly({ x: W / 2, y: H / 2, z: 1 }); });
    one('next').addEventListener('click', function () { go(here % stops.length + 1); });
    stage.addEventListener('pointerdown', function (event) {
      if (event.target.closest('button')) return;
      held = { id: event.pointerId, x: event.clientX, y: event.clientY, at: { x: now.x, y: now.y }, moved: false };
    });
    stage.addEventListener('pointermove', function (event) {
      if (!held || held.id !== event.pointerId) return;
      var dx = event.clientX - held.x, dy = event.clientY - held.y, b = base() * now.z;
      if (!held.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      if (!held.moved) { held.moved = true; run += 1; stage.setPointerCapture(event.pointerId); }
      now.x = held.at.x - dx / b;
      now.y = held.at.y - dy / b;
      draw();
    });
    stage.addEventListener('pointerup', function (event) {
      if (!held || held.id !== event.pointerId) return;
      if (!held.moved && now.z < 1.01) {
        var frame = stage.getBoundingClientRect(), b = base();
        mark(0);
        fly({ x: now.x + (event.clientX - frame.left - frame.width / 2) / b, y: now.y + (event.clientY - frame.top - frame.height / 2) / b, z: Math.min(most(), 2.4) });
      }
      held = null;
    });
    stage.addEventListener('pointercancel', function () { held = null; });
    stage.addEventListener('keydown', function (event) {
      if (event.target !== stage) return;
      if (event.key === '+' || event.key === '=') { by(1.7); return; }
      if (event.key === '-') { by(0.6); return; }
      var way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!way || now.z < 1.01) return;
      event.preventDefault();
      run += 1;
      var far = stage.clientWidth / (base() * now.z) * 0.15;
      now.x += way[0] * far;
      now.y += way[1] * far;
      draw();
    });
    picture.draggable = false;
    stage.tabIndex = 0;
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', 'The picture. Plus and minus change the size, arrow keys move it.');
    stage.classList.add('is-live');
    one('keys').hidden = false;
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage);
    fit();
  }
})();
