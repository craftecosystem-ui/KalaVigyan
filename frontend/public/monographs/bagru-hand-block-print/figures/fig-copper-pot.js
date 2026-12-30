BP.figure('fig-copper-pot', function (fig, kit) {
  'use strict';
  var keys = fig.querySelector('[data-keys]');
  var prints = fig.querySelector('[data-prints]');
  var buttons = Array.prototype.slice.call(keys.querySelectorAll('button'));
  keys.hidden = false;
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var raw = button.getAttribute('data-s') === 'in';
      buttons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      prints.setAttribute('class', raw ? 'is-raw' : 'is-red');
      kit.say(raw ? 'Going in: the alum places are the colour of their paste, the iron places already black.' : 'Half a day later: the alum places are red.');
    });
  });
});
