BP.figure('fig-island', function (fig, kit) {
  'use strict';
  var keys = fig.querySelector('[data-keys]');
  var water = fig.querySelector('[data-water]');
  var buttons = Array.prototype.slice.call(keys.querySelectorAll('button'));
  keys.hidden = false;
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var dry = button.getAttribute('data-w') === 'dry';
      buttons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      water.classList.toggle('is-dry', dry);
      kit.say(dry ? 'With the bed empty there is no island, only a name.' : 'Water on both sides: an island.');
    });
  });
});
