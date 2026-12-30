BP.figure('fig-upright-blow', function (fig, kit) {
  'use strict';
  function pick(buttons, choose) {
    buttons.forEach(function (button, index) {
      button.addEventListener('click', function () { set(index); choose(button.dataset.v, true); });
      button.addEventListener('keydown', function (event) {
        var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        buttons[(index + step + buttons.length) % buttons.length].focus();
      });
    });
    function set(index) {
      buttons.forEach(function (button, place) {
        button.setAttribute('aria-pressed', String(place === index));
        button.tabIndex = place === index ? 0 : -1;
      });
    }
    return set;
  }
  var drawing = fig.querySelector('.fig-drawing > svg');
  var hit = fig.querySelector('[data-hit]');
  var fresh = fig.querySelector('[data-new]');
  var LAST = 5;
  var count = 3;
  function show() {
    drawing.setAttribute('data-n', count);
    hit.disabled = false;
  }
  hit.addEventListener('click', function () {
    count = count >= LAST ? 1 : count + 1;
    show();
    kit.say(count === LAST ? 'Five pits in a line. The next blow starts a fresh face.' : count + (count === 1 ? ' pit. ' : ' pits. ') + 'Each blow breaks out a little stone.');
  });
  fresh.addEventListener('click', function () { count = 0; show(); kit.say('A face with no pit in it yet.'); });
  pick(Array.prototype.slice.call(fig.querySelectorAll('[data-v]')).filter(function (node) { return node.tagName === 'BUTTON'; }), function (value) {
    drawing.setAttribute('data-tool-now', value);
    kit.say(value === 'curved' ? 'The curved chisel, held up by a piece of wood.' : 'The short point.');
  });
});
