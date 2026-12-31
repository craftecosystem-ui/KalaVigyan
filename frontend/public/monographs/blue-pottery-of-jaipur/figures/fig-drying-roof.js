BP.figure('fig-drying-roof', function (fig, kit) {
  'use strict';
  fig.querySelector('.roof-row > svg').setAttribute('data-kv-hold', '');
  var keys = Array.prototype.slice.call(fig.querySelectorAll('.months button'));
  var tiles = Array.prototype.slice.call(fig.querySelectorAll('.tile'));

  function show(month) {
    keys.forEach(function (key) { key.setAttribute('aria-pressed', String(key.getAttribute('data-m') === month)); });
    tiles.forEach(function (tile) { tile.classList.toggle('on', tile.getAttribute('data-m') === month); });
    if (month === null) {
      kit.say('All 12 months shown.');
      return;
    }
    var key = keys.filter(function (each) { return each.getAttribute('data-m') === month; })[0];
    var note = key.getAttribute('data-mon');
    kit.say(key.getAttribute('data-name') + ': ' + key.getAttribute('data-rain') + ' mm of rain, ' + key.getAttribute('data-temp') + ' °C' + (note ? '; ' + note : '') + '.');
  }

  function focusKey(at) {
    keys.forEach(function (key, index) { key.tabIndex = index === at ? 0 : -1; });
    keys[at].focus();
  }

  keys.forEach(function (key, at) {
    key.addEventListener('click', function () {
      show(key.getAttribute('aria-pressed') === 'true' ? null : key.getAttribute('data-m'));
    });
    key.addEventListener('keydown', function (event) {
      var last = keys.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      focusKey(next);
    });
  });
});
