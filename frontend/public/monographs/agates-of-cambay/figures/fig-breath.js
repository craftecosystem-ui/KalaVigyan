BP.figure('fig-breath', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('[data-stage]');
  var under = fig.querySelector('.br-ctl');
  var bar = fig.querySelector('.picks');
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var SAID = { dry: 'Dry: dust rises from the wheels to both faces.', wet: 'Dipped first: drops fall, and the air is clear.' };
  function pick(button, tell) {
    buttons.forEach(function (each) { each.setAttribute('aria-pressed', String(each === button)); each.tabIndex = each === button ? 0 : -1; });
    stage.setAttribute('data-v', button.dataset.v);
    under.setAttribute('data-v', button.dataset.v);
    if (tell) kit.say(SAID[button.dataset.v]);
  }
  under.classList.add('on');
  bar.hidden = false;
  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () { pick(button, true); });
    button.addEventListener('keydown', function (event) {
      if (!/^Arrow/.test(event.key)) return;
      event.preventDefault();
      var next = buttons[1 - index];
      pick(next, true);
      next.focus();
    });
  });
  pick(buttons[0], false);
});
