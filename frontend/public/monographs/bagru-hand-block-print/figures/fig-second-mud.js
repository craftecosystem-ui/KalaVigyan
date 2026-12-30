BP.figure('fig-second-mud', function (fig, kit) {
  'use strict';
  var LEAF = 'M60 112C22 92 16 48 60 10C104 48 98 92 60 112Z';
  var WORD = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
  var keys = fig.querySelector('[data-keys]');
  var out = fig.querySelector('[data-out]');
  var buttons = Array.prototype.slice.call(keys.querySelectorAll('button'));
  keys.hidden = false;
  function draw(quiet) {
    var on = buttons.filter(function (button) { return button.getAttribute('aria-pressed') === 'true'; }).map(function (button) { return Number(button.getAttribute('data-n')); });
    var svg = '<rect width="600" height="130" style="fill:var(--dye-bgr-blue-6)"/>';
    on.forEach(function (n) { svg += '<g transform="translate(' + ((n - 1) * 100 - 10) + ' 5)"><path d="' + LEAF + '" style="fill:var(--dye-bgr-blue-' + n + ')"/></g>'; });
    out.innerHTML = svg;
    var names = on.map(function (n) { return WORD[n]; }).join(', ');
    var text = on.length ? 'Saved: the blue of dip ' + on.join(', ') + '. The ground went on to the sixth.' : 'No mud: the whole cloth goes to the deepest blue.';
    out.setAttribute('aria-label', on.length ? 'On the deepest blue, leaves in the blue of the ' + names + ' dip.' : 'Plain cloth in the deepest blue.');
    if (!quiet) kit.say(text);
  }
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      draw(false);
    });
  });
  draw(true);
});
