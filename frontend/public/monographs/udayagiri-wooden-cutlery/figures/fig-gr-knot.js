BP.figure('fig-gr-knot', function (fig, kit) {
  'use strict';
  var svg = fig.querySelector('.fig-body svg');
  var buttons = Array.prototype.slice.call(fig.querySelectorAll('.seg button'));
  if (!svg || !buttons.length) return;
  var words = {
    knot: 'Laid over the knot: the pierced handle crosses the grain bent round the knot.',
    clear: 'Laid clear of the knot: the whole spoon lies in straight grain.'
  };
  function show(at, focus) {
    svg.setAttribute('data-at', at);
    buttons.forEach(function (b) {
      var on = b.getAttribute('data-at') === at;
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    kit.say(words[at]);
  }
  buttons.forEach(function (b, i) {
    b.addEventListener('click', function () { show(b.getAttribute('data-at'), false); });
    b.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = buttons[(i + 1) % buttons.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = buttons[(i + buttons.length - 1) % buttons.length];
      else if (e.key === 'Home') next = buttons[0];
      else if (e.key === 'End') next = buttons[buttons.length - 1];
      if (!next) return;
      e.preventDefault();
      show(next.getAttribute('data-at'), true);
    });
  });
});
