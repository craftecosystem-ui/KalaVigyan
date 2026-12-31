BP.figure('fig-seven-states', function (fig, kit) {
  'use strict';
  var bar = fig.querySelector('.fig-key[role="toolbar"]');
  var layers = fig.querySelector('.wb-layers');
  var go = fig.querySelector('.wb-go');
  if (!bar || !layers || !go) return;
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var cards = Array.prototype.slice.call(fig.querySelectorAll('.wb-steps > li'));
  var moves = Array.prototype.slice.call(go.querySelectorAll('[data-wb]'));
  var names = { s1: 'Pencil', s2: 'Scored', s3: 'Roughed out', s4: 'Planes', s5: 'Drilled', s6: 'Detailed', s7: 'Finished' };
  var words = {
    s1: 'State 1, Pencil: the outline drawn on the sized block.',
    s2: 'State 2, Scored: the pencil line cut in with a tool.',
    s3: 'State 3, Roughed out: the outer stone knocked away.',
    s4: 'State 4, Planes: the block broken into its main planes.',
    s5: 'State 5, Drilled: recesses drilled to depth.',
    s6: 'State 6, Detailed: features carved, tool marks left.',
    s7: 'State 7, Finished: tool marks gone, surfaces finished.'
  };
  var base = '/monographs/konark-stone-carving/drawings/';
  var wide = window.matchMedia('(min-width: 768px)');
  var at = 0;
  var run = 0;
  var ask = 0;
  bar.hidden = false;
  go.hidden = false;
  function source(n) {
    if (n === 1) return base + (wide.matches ? 'wheel-uncut-1440.webp' : 'wheel-uncut-780.webp');
    return base + 'wheel-state-' + n + (wide.matches ? '-1600.webp' : '-780.webp');
  }
  function settle(keep) {
    cancelAnimationFrame(run);
    run = 0;
    Array.prototype.slice.call(layers.children).forEach(function (layer) { if (layer !== keep) layer.remove(); });
    if (keep) keep.className = 'wb-whole';
  }
  function reach(n) {
    ask += 1;
    var mine = ask;
    settle(layers.lastElementChild);
    if (n === 0) { layers.textContent = ''; return; }
    var picture = new Image();
    picture.alt = '';
    picture.decoding = 'async';
    picture.onload = function () {
      if (mine !== ask) return;
      var layer = document.createElement('div');
      layer.appendChild(picture);
      layers.appendChild(layer);
      if (kit.reduced()) { settle(layer); return; }
      layer.style.setProperty('--mw', '0deg');
      var start = 0;
      function frame(now) {
        if (!start) start = now;
        var t = Math.min(1, (now - start) / 1500);
        var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        layer.style.setProperty('--mw', (e * 180).toFixed(2) + 'deg');
        if (t < 1) run = requestAnimationFrame(frame); else settle(layer);
      }
      run = requestAnimationFrame(frame);
    };
    picture.src = source(n);
    if (n < 7) { var next = new Image(); next.src = source(n + 1); }
  }
  function choose(n, quiet) {
    at = n;
    buttons.forEach(function (button) {
      var key = button.getAttribute('data-c');
      var q = key === 'all' ? 0 : Number(key.slice(1));
      button.setAttribute('aria-pressed', String(q === n));
      button.tabIndex = q === (n || 1) ? 0 : -1;
      button.classList.toggle('wb-past', q > 0 && q < n);
      if (q === n && !quiet) bar.scrollTo({ left: button.offsetLeft - 40, behavior: kit.reduced() ? 'auto' : 'smooth' });
    });
    if (n) fig.setAttribute('data-on', 's' + n); else fig.removeAttribute('data-on');
    cards.forEach(function (card, index) { card.classList.toggle('wb-now', index + 1 === n); });
    moves[0].disabled = n === 0;
    moves[1].textContent = n === 0 ? 'Begin with the pencil line' : n === 7 ? 'From the beginning' : 'Next: ' + names['s' + (n + 1)];
    if (quiet) return;
    reach(n);
    kit.say(n ? words['s' + n] : 'All seven states shown.');
  }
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
  moves[0].addEventListener('click', function () { if (at > 0) choose(at - 1); });
  moves[1].addEventListener('click', function () { choose(at === 7 ? 1 : at + 1); });
  wide.addEventListener('change', function () { if (at) reach(at); });
  choose(0, true);
});
