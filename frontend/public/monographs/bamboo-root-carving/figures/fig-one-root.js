BP.figure('fig-one-root', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.or-stage'), under = fig.querySelector('.or-under'), over = fig.querySelector('.or-over'), line = fig.querySelector('.or-line');
  var steps = Array.prototype.slice.call(fig.querySelectorAll('.or-steps > li'));
  var bar = fig.querySelector('.or-way'), buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var range = fig.querySelector('.or-range input'), back = fig.querySelector('[data-go="-1"]'), on = fig.querySelector('[data-go="1"]');
  var last = steps.length - 1, at = 0, shown = -1, moving = 0, wide = window.matchMedia('(min-width: 768px)'), ready = {};
  var words = steps.map(function (step) {
    var said = step.querySelector('.or-said').cloneNode(true);
    said.querySelectorAll('sup, button, a').forEach(function (mark) { mark.remove(); });
    return (step.querySelector('h4').textContent + '. ' + said.textContent).replace(/\s+/g, ' ').trim();
  });
  function source(n) {
    var no = ('0' + (n + 1)).slice(-2), path = '/monographs/bamboo-root-carving/drawings/one-root-' + no;
    if (!wide.matches) return path + '-square-860.webp';
    return path + (stage.clientWidth * (window.devicePixelRatio || 1) > 1500 ? '-1920.webp' : '-1280.webp');
  }
  function fetchStep(n) {
    if (n < 0 || n > last) return Promise.resolve();
    var src = source(n);
    if (!ready[src]) {
      var picture = new Image();
      picture.src = src;
      ready[src] = picture.decode ? picture.decode().catch(function () {}) : Promise.resolve();
    }
    return ready[src];
  }
  function put(img, n) {
    var src = source(n);
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
  }
  function draw(value) {
    at = value;
    var from = Math.min(last, Math.floor(value + 0.0001)), part = Math.max(0, value - from);
    put(under, from);
    if (part > 0.004 && from < last) {
      put(over, from + 1);
      var cut = 16 + part * 66;
      over.style.clipPath = 'inset(0 ' + (100 - cut) + '% 0 0)';
      line.style.insetInlineStart = cut + '%';
      over.hidden = false;
      line.hidden = false;
    } else {
      over.hidden = true;
      line.hidden = true;
    }
    if (document.activeElement !== range || Math.abs(range.value - value - 1) > 0.02) range.value = value + 1;
    tell(Math.round(value));
  }
  function tell(n) {
    if (n === shown) return;
    shown = n;
    steps.forEach(function (step, index) { step.classList.toggle('on', index === n); });
    buttons.forEach(function (button, index) {
      button.classList.toggle('past', index < n);
      button.setAttribute('aria-pressed', String(index === n));
      button.tabIndex = index === n ? 0 : -1;
    });
    back.disabled = n === 0;
    on.disabled = n === last;
    var name = steps[n].querySelector('h4').textContent.replace(/\s+/g, ' ').trim();
    range.setAttribute('aria-valuetext', name);
    fetchStep(n + 1);
    fetchStep(n - 1);
  }
  function go(n) {
    n = Math.max(0, Math.min(last, n));
    cancelAnimationFrame(moving);
    var from = at, near = Math.abs(n - from) <= 1.01, turn = moving = -1;
    kit.say(words[n]);
    if (kit.reduced() || !near || n === from) { fetchStep(n).then(function () { if (moving === turn) draw(n); }); tell(n); return; }
    Promise.all([fetchStep(Math.floor(Math.min(from, n))), fetchStep(Math.ceil(Math.max(from, n)))]).then(function () {
      if (moving !== turn) return;
      var start = 0;
      function frame(now) {
        if (!start) start = now;
        var t = Math.min(1, (now - start) / 900), eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2;
        draw(t === 1 ? n : from + (n - from) * eased);
        if (t < 1) moving = requestAnimationFrame(frame);
      }
      moving = requestAnimationFrame(frame);
    });
  }
  bar.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (button) go(buttons.indexOf(button));
  });
  bar.addEventListener('keydown', function (event) {
    var here = buttons.indexOf(document.activeElement), next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = here + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = here - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null || next < 0 || next > last) return;
    event.preventDefault();
    go(next);
    buttons[next].focus();
  });
  back.addEventListener('click', function () { go(Math.ceil(at - 0.01) - 1); });
  on.addEventListener('click', function () { go(Math.floor(at + 0.01) + 1); });
  range.addEventListener('input', function () {
    cancelAnimationFrame(moving);
    moving = 0;
    var value = Number(range.value) - 1;
    if (Math.abs(value - Math.round(value)) < 0.06) value = Math.round(value);
    fetchStep(Math.floor(value));
    fetchStep(Math.ceil(value));
    draw(value);
  });
  range.addEventListener('keydown', function (event) {
    var step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[event.key], n = null;
    if (step) n = Math.round(at) + step;
    else if (event.key === 'Home') n = 0;
    else if (event.key === 'End') n = last;
    if (n === null) return;
    event.preventDefault();
    go(n);
  });
  wide.addEventListener('change', function () { draw(at); });
  window.addEventListener('beforeprint', function () { fig.querySelectorAll('.or-steps img').forEach(function (img) { img.loading = 'eager'; }); });
  tell(0);
  put(under, 0);
});
