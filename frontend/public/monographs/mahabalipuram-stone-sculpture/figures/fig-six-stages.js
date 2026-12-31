BP.figure('fig-six-stages', function (fig, kit) {
  'use strict';
  var bar = fig.querySelector('.os-keys');
  var stage = fig.querySelector('.os-stage');
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var parts = Array.prototype.slice.call(stage.querySelectorAll('[data-k]'));
  var full = stage.querySelector('.os-full');
  var STATES = { 1: 1, 2: 2, 3: 3, turned: 4, 4: 5, 5: 6, 6: 7 };
  var PATH = '/monographs/mahabalipuram-stone-sculpture/drawings/poet-';
  function large(at) {
    if (!at) return full.classList.remove('on');
    var state = PATH + STATES[at];
    full.hidden = false;
    full.alt = 'The whole figure: ' + stage.querySelector('.os-strip li[data-k="' + at + '"] h4').textContent;
    full.sizes = stage.querySelector('.os-whole').sizes;
    full.srcset = state + '-700.webp 700w, ' + state + '-1200.webp 1200w';
    full.src = state + '-1200.webp';
    full.decode().catch(function () {}).then(function () { if (stage.getAttribute('data-k') === at) full.classList.add('on'); });
  }
  function hold(target) { buttons.forEach(function (button) { button.tabIndex = button === target ? 0 : -1; }); }
  function show(at) {
    if (at) stage.setAttribute('data-k', at);
    else stage.removeAttribute('data-k');
    buttons.forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-k') === at)); });
    large(at);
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
