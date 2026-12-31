BP.figure('fig-differ', function (fig, kit) {
  'use strict';
  var keys = fig.querySelector('[data-keys]');
  var buttons = Array.prototype.slice.call(keys.querySelectorAll('button'));
  var cards = Array.prototype.slice.call(fig.querySelectorAll('[data-c]:not(.kcite)'));
  keys.hidden = false;
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var kind = button.getAttribute('data-kind');
      var n = 0;
      buttons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      cards.forEach(function (card) { card.hidden = Boolean(kind) && card.getAttribute('data-c') !== kind; if (!card.hidden) n += 1; });
      kit.say(n === 1 ? 'One question.' : n + ' questions.');
    });
  });
});
