BP.figure('fig-dye-change', function (fig, kit) {
  'use strict';
  var keys = fig.querySelector('[data-keys]');
  var buttons = Array.prototype.slice.call(keys.querySelectorAll('button'));
  keys.hidden = false;
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var which = button.getAttribute('data-s');
      buttons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      Array.prototype.forEach.call(fig.querySelectorAll('[data-a]'), function (node) { node.hidden = which === 'b'; });
      Array.prototype.forEach.call(fig.querySelectorAll('[data-b]'), function (node) { node.hidden = which === 'a'; });
      kit.say(which === 'both' ? 'Both sources of each colour.' : which === 'a' ? 'From the plant: madder and indigo.' : 'From the factory: every other bead is the same.');
    });
  });
});
