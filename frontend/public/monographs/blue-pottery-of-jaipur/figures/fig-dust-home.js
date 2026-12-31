BP.figure('fig-dust-home', function (fig, kit) {
  'use strict';
  var svg = fig.querySelector('.dh-svg');
  var wide = svg.getAttribute('viewBox');
  var bar = fig.querySelector('.fig-key');
  var keys = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var rows = Array.prototype.slice.call(fig.querySelectorAll('.dh-parts li'));
  var narrow = window.matchMedia('(max-width: 767px)');

  function shapes(part) { return Array.prototype.slice.call(svg.querySelectorAll('[data-bp="' + part + '"]')); }

  function show(part) {
    keys.forEach(function (key) {
      var on = key.getAttribute('data-part') === part;
      key.setAttribute('aria-pressed', String(on));
      shapes(key.getAttribute('data-part')).forEach(function (shape) { shape.classList.toggle('dh-lit', on); });
    });
    rows.forEach(function (row) { row.classList.toggle('is-on', row.getAttribute('data-part') === part); });
    var row = rows.filter(function (one) { return one.getAttribute('data-part') === part; })[0];
    kit.say(row ? row.querySelector('.dh-n').lastChild.textContent.trim() + ': ' + row.querySelector('b').textContent + '.' : 'All five counts shown.');
  }

  function toggle(part) {
    var on = keys.some(function (key) { return key.getAttribute('data-part') === part && key.getAttribute('aria-pressed') === 'true'; });
    show(on ? null : part);
  }

  function frame() { svg.setAttribute('viewBox', narrow.matches ? '110 0 560 560' : wide); }

  keys.forEach(function (key, at) {
    key.tabIndex = at === 0 ? 0 : -1;
    key.addEventListener('click', function () { toggle(key.getAttribute('data-part')); });
    key.addEventListener('keydown', function (event) {
      var last = keys.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      keys.forEach(function (other, index) { other.tabIndex = index === next ? 0 : -1; });
      keys[next].focus();
    });
    shapes(key.getAttribute('data-part')).forEach(function (shape) {
      shape.classList.add('dh-hot');
      shape.addEventListener('click', function () { show(key.getAttribute('data-part')); });
    });
  });

  narrow.addEventListener('change', frame);
  bar.hidden = false;
  frame();
});
