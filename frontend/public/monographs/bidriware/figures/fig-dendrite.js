BP.figure('fig-dendrite', function (fig, kit) {
  'use strict';
  function pick(bar, choose) {
    var list = Array.prototype.slice.call(bar.querySelectorAll('button'));
    function focusable(target) { list.forEach(function (one) { one.tabIndex = one === target ? 0 : -1; }); }
    function press(key) {
      list.forEach(function (one) { one.setAttribute('aria-pressed', String(one.getAttribute('data-c') === key)); });
      focusable(list.filter(function (one) { return one.getAttribute('data-c') === key; })[0] || list[0]);
    }
    focusable(list.filter(function (one) { return one.getAttribute('aria-pressed') === 'true'; })[0] || list[0]);
    list.forEach(function (one, index) {
      one.addEventListener('click', function () { press(one.getAttribute('data-c')); choose(one.getAttribute('data-c')); });
      one.addEventListener('keydown', function (event) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        var next = step ? list[(index + step + list.length) % list.length] : event.key === 'Home' ? list[0] : event.key === 'End' ? list[list.length - 1] : null;
        if (!next) return;
        event.preventDefault();
        focusable(next);
        next.focus();
      });
    });
    bar.hidden = false;
    return press;
  }
  var bar = fig.querySelector('[role="toolbar"]');
  var art = fig.querySelector('svg');
  if (!bar || !art) return;
  var pictures = Array.prototype.slice.call(art.querySelectorAll('image[data-href]'));
  Promise.all(pictures.map(function (one) {
    var src = one.getAttribute('data-href');
    var loader = new Image();
    loader.src = src;
    return loader.decode().then(function () { one.setAttribute('href', src); });
  })).then(function () { art.classList.add('rich'); }).catch(function (error) { console.error('KalaVigyan figure fig-dendrite', error); });
  var SAID = { all: 'Branches and ground together.', tr: 'The branches: 12 to 30 per cent copper.', gr: 'Between them: 2 to 5 per cent.' };
  pick(bar, function (choice) { art.setAttribute('data-look', choice); kit.say(SAID[choice]); });
});
