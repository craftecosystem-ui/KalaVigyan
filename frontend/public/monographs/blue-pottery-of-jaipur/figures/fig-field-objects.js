BP.figure('fig-field-objects', function (fig, kit) {
  'use strict';
  var bar = fig.querySelector('.fg-go');
  var names = bar.querySelector('.fg-names');
  var whole = bar.querySelector('[data-whole]');
  var all = bar.querySelector('[data-all]');
  var drawers = Array.prototype.slice.call(fig.querySelectorAll('.fg-drawer'));
  var LARGE = '(min-width: 1200px) 720px, (min-width: 768px) 60vw, 100vw';
  var keys = [];

  function objects(drawer) { return Array.prototype.slice.call(drawer.querySelectorAll('.fg-obj')); }

  function enlarge(piece, said) {
    objects(piece.closest('.fg-drawer')).forEach(function (other) { other.classList.toggle('is-big', other === piece); });
    var img = piece.querySelector('img');
    img.sizes = LARGE;
    if (said) kit.say(img.alt);
  }

  function open(at, said) {
    drawers.forEach(function (drawer, one) { drawer.classList.toggle('is-on', one === at); });
    drawers[at].open = true;
    keys.forEach(function (key, one) {
      key.setAttribute('aria-pressed', String(one === at));
      key.tabIndex = one === at ? 0 : -1;
    });
    if (said) kit.say(keys[at].textContent + ': ' + drawers[at].querySelector('.fg-n').textContent + '.');
  }

  drawers.forEach(function (drawer, at) {
    var key = document.createElement('button');
    key.type = 'button';
    key.textContent = drawer.querySelector('.fg-name').textContent;
    key.addEventListener('click', function () {
      open(at, true);
      if (fig.classList.contains('is-all')) drawer.scrollIntoView({ block: 'nearest' });
    });
    key.addEventListener('keydown', function (event) {
      var last = keys.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      keys.forEach(function (other, one) { other.tabIndex = one === next ? 0 : -1; });
      keys[next].focus();
    });
    names.appendChild(key);
    keys.push(key);
    objects(drawer).forEach(function (piece, one) {
      var pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'fg-pick';
      pick.setAttribute('aria-label', 'Show large: ' + piece.querySelector('img').alt);
      pick.addEventListener('click', function () {
        enlarge(piece, true);
        var rest = drawer.querySelector('.fg-obj:not(.is-big) .fg-pick');
        if (rest) rest.focus({ preventScroll: true });
      });
      piece.appendChild(pick);
      if (one === 0) enlarge(piece, false);
    });
  });

  function showAll(on) {
    fig.classList.toggle('is-all', on);
    all.setAttribute('aria-pressed', String(on));
  }

  all.addEventListener('click', function () {
    var on = !fig.classList.contains('is-all');
    showAll(on);
    kit.say(on ? 'All twelve drawers shown.' : 'One drawer at a time.');
  });
  whole.addEventListener('click', function () {
    var on = fig.classList.toggle('is-whole');
    whole.setAttribute('aria-pressed', String(on));
    kit.say(on ? 'The photographs shown whole.' : 'The photographs shown close.');
  });

  fig.classList.add('is-one');
  bar.hidden = false;
  open(0, false);
});
