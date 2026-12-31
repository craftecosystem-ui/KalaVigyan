BP.figure('fig-murti-stages', function (fig, kit) {
  'use strict';
  var bar = fig.querySelector('.fig-key[role="toolbar"]');
  var layers = fig.querySelector('.ms-layers');
  var go = fig.querySelector('.ms-go');
  var art = fig.querySelector('.fig-art');
  var strip = fig.querySelector('.ms-strip');
  var none = fig.querySelector('.ms-none');
  if (!bar || !layers || !go || !art || !strip || !none) return;
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var told = Array.prototype.slice.call(fig.querySelectorAll('.ms-words > li'));
  var stills = Array.prototype.slice.call(fig.querySelectorAll('[data-stage] [data-k]'));
  var moves = Array.prototype.slice.call(go.querySelectorAll('[data-ms]'));
  var names = ['', 'Pencil', 'Scored', 'Roughed out', 'Planes', 'Drilled', 'Detailed', 'Finished'];
  var words = {
    s1: 'State 1, Pencil: the outline drawn on the sized block.',
    s2: 'State 2, Scored: the pencil line cut in with a tool.',
    s3: 'State 3, Roughed out: the outer stone knocked away.',
    s4: 'State 4, Planes: the block broken into its main planes.',
    s5: 'State 5, Drilled: recesses drilled to depth.',
    s6: 'State 6, Detailed: features carved, tool marks left.',
    s7: 'State 7, Finished: tool marks gone, surfaces finished.'
  };
  var base = '/monographs/konark-stone-carving/drawings/murti-state-';
  var wide = window.matchMedia('(min-width: 768px)');
  var at = 0;
  var ask = 0;
  var run = 0;
  var from = null;
  var swept = false;
  bar.hidden = false;
  go.hidden = false;
  fig.classList.add('ms-live');
  function source(n) { return base + n + (wide.matches ? '-1152.webp' : '-780.webp'); }
  function settle(keep) {
    cancelAnimationFrame(run);
    Array.prototype.slice.call(layers.children).forEach(function (layer) { if (layer !== keep) layer.remove(); });
    if (keep) keep.style.removeProperty('--ms');
  }
  function reach(n) {
    ask += 1;
    var mine = ask;
    settle(n ? layers.lastElementChild : null);
    if (!n) return;
    var picture = new Image();
    picture.alt = '';
    picture.decoding = 'async';
    picture.onload = function () {
      if (mine !== ask) return;
      layers.appendChild(picture);
      if (kit.reduced()) { settle(picture); return; }
      picture.style.setProperty('--ms', '0%');
      var start = 0;
      function frame(now) {
        if (!start) start = now;
        var t = Math.min(1, (now - start) / 1100);
        picture.style.setProperty('--ms', (100 * (1 - Math.pow(1 - t, 3))).toFixed(2) + '%');
        if (t < 1) run = requestAnimationFrame(frame); else settle(picture);
      }
      run = requestAnimationFrame(frame);
    };
    picture.src = source(n);
    if (n < 7) { var ahead = new Image(); ahead.src = source(n + 1); }
  }
  function choose(n, quiet) {
    at = n;
    var key = n ? 's' + n : 'all';
    buttons.forEach(function (button, index) {
      var on = button.getAttribute('data-c') === key;
      button.setAttribute('aria-pressed', String(on));
      button.tabIndex = on ? 0 : -1;
      button.classList.toggle('ms-past', index + 1 < n);
      if (on && !quiet) bar.scrollTo({ left: button.offsetLeft - bar.offsetLeft - 40, behavior: kit.reduced() ? 'auto' : 'smooth' });
    });
    if (n) fig.setAttribute('data-on', key); else fig.removeAttribute('data-on');
    told.forEach(function (one, index) { one.classList.toggle('ms-now', index + 1 === n); });
    stills.forEach(function (one) { one.classList.toggle('xx-dim', n > 0 && one.getAttribute('data-k') !== key); });
    var still = n ? strip.querySelector('[data-k="' + key + '"]') : null;
    none.hidden = !n || Boolean(still);
    if (still) strip.scrollTo({ left: still.offsetLeft - strip.firstElementChild.offsetLeft, behavior: kit.reduced() ? 'auto' : 'smooth' });
    moves[0].disabled = n === 0;
    moves[1].textContent = n === 0 ? 'Begin with the pencil line' : n === 7 ? 'All seven together' : 'Next: ' + names[n + 1];
    if (quiet) return;
    reach(n);
    kit.say(n ? words[key] : 'All seven states shown.');
  }
  function on() { choose(at === 7 ? 0 : at + 1); }
  function back() { if (at > 0) choose(at - 1); }
  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () { var key = button.getAttribute('data-c'); choose(key === 'all' ? 0 : Number(key.slice(1))); });
    button.addEventListener('keydown', function (event) {
      var next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = buttons[(index + 1) % buttons.length];
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = buttons[(index + buttons.length - 1) % buttons.length];
      else if (event.key === 'Home') next = buttons[0];
      else if (event.key === 'End') next = buttons[buttons.length - 1];
      if (!next) return;
      event.preventDefault();
      buttons.forEach(function (other) { other.tabIndex = other === next ? 0 : -1; });
      next.focus();
    });
  });
  moves[0].addEventListener('click', back);
  moves[1].addEventListener('click', on);
  art.addEventListener('pointerdown', function (event) { from = event.isPrimary ? { x: event.clientX, y: event.clientY } : null; swept = false; });
  art.addEventListener('pointerup', function (event) {
    if (!from) return;
    var dx = event.clientX - from.x;
    var dy = event.clientY - from.y;
    from = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swept = true;
    if (dx < 0) on(); else back();
  });
  art.addEventListener('pointercancel', function () { from = null; });
  art.addEventListener('click', function () { if (swept) { swept = false; return; } on(); });
  art.addEventListener('dragstart', function (event) { event.preventDefault(); });
  wide.addEventListener('change', function () { if (at) reach(at); });
  choose(0, true);
});
