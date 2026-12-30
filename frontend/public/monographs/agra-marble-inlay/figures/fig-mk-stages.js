BP.figure('fig-mk-stages', function (fig, kit) {
  'use strict';
  var box = fig.querySelector('[data-fb]');
  if (!box) return;
  var items = Array.prototype.slice.call(box.querySelectorAll('.fb-steps > li'));
  var stage = box.querySelector('[data-fb-stage]');
  var line = box.querySelector('[data-fb-line]');
  var range = box.querySelector('[data-fb-range]');
  var back = box.querySelector('[data-fb-back]');
  var next = box.querySelector('[data-fb-next]');
  var play = box.querySelector('[data-fb-play]');
  var N = items.length, at = 0, now = -1, moving = 0, playing = false, wait = 0;
  var BASE = '/monographs/agra-marble-inlay/drawings/flower-';
  var still = function () { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-reduced-motion') === 'true'; };
  var name = function (k) { return items[k].querySelector('.fb-name span').textContent; };
  var layers = [], tabs = [];
  items.forEach(function (li, k) {
    var im = document.createElement('img');
    im.alt = li.querySelector('img').alt;
    im.decoding = 'async';
    im.setAttribute('aria-hidden', 'true');
    stage.appendChild(im);
    layers.push(im);
    var b = document.createElement('button');
    b.type = 'button';
    var t = document.createElement('img');
    t.src = BASE + (k + 1) + '-240.webp';
    t.alt = '';
    t.width = 240; t.height = 240; t.loading = 'lazy';
    var w = document.createElement('span');
    w.innerHTML = '<b>' + (k + 1) + '</b> ';
    w.appendChild(document.createTextNode(name(k)));
    b.appendChild(t);
    b.appendChild(w);
    b.addEventListener('click', function () { stop(); go(k); });
    b.addEventListener('keydown', function (e) {
      var to = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : null;
      if (to === null) return;
      e.preventDefault();
      to = Math.max(0, Math.min(N - 1, to));
      stop();
      go(to);
      tabs[to].focus();
    });
    line.appendChild(b);
    tabs.push(b);
  });
  function load(k) {
    if (k < 0 || k >= N || layers[k].srcset) return;
    layers[k].sizes = '(max-width: 767px) 100vw, 1200px';
    layers[k].srcset = matchMedia('(max-width: 767px)').matches ? BASE + (k + 1) + '-phone-800.webp 800w' : BASE + (k + 1) + '-1600.webp 1600w';
  }
  function draw() {
    var low = Math.floor(at), part = at - low;
    layers.forEach(function (im, k) {
      im.style.opacity = k === low ? 1 : k === low + 1 ? part : 0;
      im.style.zIndex = k === low + 1 ? 2 : 1;
    });
    range.value = String(at);
    var k = Math.round(at);
    if (k === now) return;
    now = k;
    [k, k + 1, k - 1].forEach(load);
    items.forEach(function (li, i) { li.hidden = i !== k; });
    tabs.forEach(function (b, i) {
      b.setAttribute('aria-pressed', String(i === k));
      b.tabIndex = i === k ? 0 : -1;
      b.classList.toggle('done', i < k);
    });
    var b = tabs[k];
    line.scrollLeft = b.offsetLeft - (line.clientWidth - b.offsetWidth) / 2;
    range.setAttribute('aria-valuetext', 'Step ' + (k + 1) + ' of ' + N + ', ' + name(k));
    back.disabled = k === 0;
    next.disabled = k === N - 1;
    kit.say('Step ' + (k + 1) + ' of ' + N + ': ' + name(k));
  }
  function go(to, done) {
    cancelAnimationFrame(moving);
    [to, to - 1, to + 1].forEach(load);
    var from = at;
    if (Math.abs(to - from) > 1) from = to > from ? to - 1 : to + 1;
    if (still()) { at = to; draw(); if (done) done(); return; }
    var t0 = performance.now();
    var step = function (t) {
      var u = Math.min(1, Math.max(0, (t - t0) / 700));
      at = from + (to - from) * u * u * (3 - 2 * u);
      draw();
      if (u < 1) moving = requestAnimationFrame(step);
      else { at = to; draw(); if (done) done(); }
    };
    moving = requestAnimationFrame(step);
  }
  function stop() {
    playing = false;
    clearTimeout(wait);
    play.setAttribute('aria-pressed', 'false');
    play.textContent = 'Watch it grow';
  }
  function on() {
    if (!playing) return;
    if (now >= N - 1) { stop(); return; }
    wait = setTimeout(function () { go(now + 1, on); }, 1900);
  }
  play.addEventListener('click', function () {
    if (playing) { stop(); return; }
    playing = true;
    play.setAttribute('aria-pressed', 'true');
    play.textContent = 'Stop';
    if (now >= N - 1) go(0, on); else go(now + 1, on);
  });
  back.addEventListener('click', function () { stop(); if (now > 0) go(now - 1); });
  next.addEventListener('click', function () { stop(); if (now < N - 1) go(now + 1); });
  range.addEventListener('input', function () { stop(); cancelAnimationFrame(moving); at = Number(range.value); load(Math.floor(at)); load(Math.ceil(at)); draw(); });
  range.addEventListener('change', function () { go(Math.round(at)); });
  box.classList.add('fb-on');
  var begin = function () { load(0); at = 0; draw(); };
  items.forEach(function (li, i) { li.hidden = i !== 0; });
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (es) {
      if (es.some(function (x) { return x.isIntersecting; })) { seen.disconnect(); begin(); }
    }, { rootMargin: '1200px' });
    seen.observe(box);
  } else begin();
});
