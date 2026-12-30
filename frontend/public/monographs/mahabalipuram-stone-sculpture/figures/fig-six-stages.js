BP.figure('fig-six-stages', function (fig, kit) {
  'use strict';
  var bar = fig.querySelector('.os-keys');
  var stage = fig.querySelector('.os-stage');
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var parts = Array.prototype.slice.call(stage.querySelectorAll('[data-k]'));
  function hold(target) { buttons.forEach(function (button) { button.tabIndex = button === target ? 0 : -1; }); }
  function show(at) {
    if (at) stage.setAttribute('data-k', at);
    else stage.removeAttribute('data-k');
    buttons.forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-k') === at)); });
    parts.forEach(function (part) { part.classList.toggle('on', part.getAttribute('data-k') === at); });
  }
  bar.addEventListener('focusin', function (event) { if (buttons.indexOf(event.target) >= 0) hold(event.target); });
  bar.addEventListener('keydown', function (event) {
    var at = buttons.indexOf(document.activeElement);
    var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (at < 0 || !step) return;
    event.preventDefault();
    buttons[(at + step + buttons.length) % buttons.length].focus();
  });
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var at = button.getAttribute('data-k');
      if (stage.getAttribute('data-k') === at) {
        show('');
        return kit.say('The whole rock.');
      }
      show(at);
      kit.say(stage.querySelector('.os-strip li[data-k="' + at + '"] h4').textContent);
    });
  });
  hold(buttons[0]);
  bar.hidden = false;
});
