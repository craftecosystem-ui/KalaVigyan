BP.figure('fig-two-hundred', function (fig, kit) {
  'use strict';
  var svg = fig.querySelector('svg[data-view]');
  var dots = Array.prototype.slice.call(svg.querySelectorAll('.d[data-p]'));
  var groups = Array.prototype.slice.call(svg.querySelectorAll('.vl'));
  var keys = Array.prototype.slice.call(fig.querySelectorAll('.fig-key button'));
  var places = dots.map(function (dot) { return dot.getAttribute('data-p').split(' '); });

  function show(view) {
    svg.setAttribute('data-view', String(view));
    dots.forEach(function (dot, at) {
      var xy = places[at][view].split(',');
      dot.setAttribute('cx', xy[0]);
      dot.setAttribute('cy', xy[1]);
    });
    groups.forEach(function (group) {
      if (group.getAttribute('data-v') === String(view)) group.removeAttribute('display');
      else group.setAttribute('display', 'none');
    });
    keys.forEach(function (key) { key.setAttribute('aria-pressed', String(key.getAttribute('data-v') === String(view))); });
    kit.say(keys[view].getAttribute('data-say'));
  }

  function focusKey(at) {
    keys.forEach(function (key, index) { key.tabIndex = index === at ? 0 : -1; });
    keys[at].focus();
  }

  keys.forEach(function (key, at) {
    key.addEventListener('click', function () { besides(false); show(at); });
    key.addEventListener('keydown', function (event) {
      var last = keys.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      focusKey(next);
    });
  });

  var side = fig.querySelector('[data-side]');
  side.hidden = false;
  function besides(on) {
    fig.classList.toggle('is-side', on);
    side.setAttribute('aria-pressed', String(on));
  }

  side.addEventListener('click', function () {
    var on = !fig.classList.contains('is-side');
    besides(on);
    kit.say(on ? 'All eight questions shown side by side.' : 'One question at a time.');
  });
});
