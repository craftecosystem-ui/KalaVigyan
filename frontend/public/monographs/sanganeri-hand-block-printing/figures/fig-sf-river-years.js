BP.figure('fig-sf-river-years', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.tm-g');
  var bar = fig.querySelector('.tm-key');
  var keys = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var items = Array.prototype.slice.call(fig.querySelectorAll('.tm-l li'));

  function show(year) {
    stage.setAttribute('data-on', year);
    keys.forEach(function (key) {
      var on = key.getAttribute('data-y') === year;
      key.setAttribute('aria-pressed', String(on));
      key.tabIndex = on ? 0 : -1;
    });
    items.forEach(function (item) { item.hidden = item.getAttribute('data-y') !== year; });
  }

  keys.forEach(function (key, at) {
    key.addEventListener('click', function () {
      var year = key.getAttribute('data-y');
      show(year);
      kit.say(fig.querySelector('.tm-l li[data-y="' + year + '"] h4').textContent + '.');
    });
    key.addEventListener('keydown', function (event) {
      var last = keys.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      keys[next].focus();
      keys[next].click();
    });
  });

  bar.hidden = false;
  show('before');
});
