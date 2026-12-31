BP.figure('fig-monsoon-drying', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.md-grid');
  var buttons = Array.prototype.slice.call(fig.querySelectorAll('.fig-key button'));
  function show(chosen) {
    buttons.forEach(function (button) { button.setAttribute('aria-pressed', String(button === chosen)); });
    stage.setAttribute('data-on', chosen.getAttribute('data-k'));
    kit.say(chosen.getAttribute('data-say'));
  }
  function focusAt(at) {
    buttons.forEach(function (button, index) { button.tabIndex = index === at ? 0 : -1; });
    buttons[at].focus();
  }
  buttons.forEach(function (button, at) {
    button.addEventListener('click', function () {
      buttons.forEach(function (other) { other.tabIndex = other === button ? 0 : -1; });
      show(button);
    });
    button.addEventListener('keydown', function (event) {
      var last = buttons.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      focusAt(next);
    });
  });
});
