BP.figure('fig-ring', function (fig, kit) {
  'use strict';
  var button = fig.querySelector('[data-metal]'), word = fig.querySelector('[data-word]'), all = fig.querySelector('.rg');
  fig.querySelector('[data-live]').hidden = false;
  button.addEventListener('click', function () {
    var out = all.classList.toggle('is-out');
    button.setAttribute('aria-pressed', String(!out));
    button.textContent = out ? 'Let the metal in' : 'Take the metal out';
    word.textContent = out ? 'Alizarin alone, its two oxygens empty.' : 'The ring is closed.';
    kit.say(word.textContent);
  });
});
