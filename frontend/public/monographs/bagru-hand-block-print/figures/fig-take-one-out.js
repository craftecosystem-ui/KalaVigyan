BP.figure('fig-take-one-out', function (fig, kit) {
  'use strict';
  var SAID = { clay: 'Without clay, nothing holds the paste together.', lime: 'Without lime, the paste is not thickened.', gum: 'Without gum, the mud does not come away so readily in the last wash.' };
  var LOST = { clay: 'Lost.', lime: 'Lost.', gum: 'Lost.' };
  var keys = fig.querySelector('[data-keys]');
  keys.hidden = false;
  Array.prototype.forEach.call(keys.querySelectorAll('button'), function (button) {
    button.addEventListener('click', function () {
      var part = button.getAttribute('data-out');
      var out = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(out));
      fig.querySelector('[data-part="' + part + '"]').classList.toggle('is-out', out);
      fig.querySelector('[data-lost="' + part + '"]').textContent = out ? LOST[part] : '';
      kit.say(out ? SAID[part] : 'The ' + part + ' is back in the paste.');
    });
  });
});
