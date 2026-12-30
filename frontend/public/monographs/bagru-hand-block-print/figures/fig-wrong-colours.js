BP.figure('fig-wrong-colours', function (fig, kit) {
  'use strict';
  var keys = fig.querySelector('[data-keys]');
  var button = fig.querySelector('[data-guess]');
  var score = fig.querySelector('[data-score]');
  var pairs = Array.prototype.slice.call(fig.querySelectorAll('[data-pair]'));
  var open = 0;
  var tries = 0;
  keys.hidden = false;
  function cover(pair, on) {
    pair.querySelector('[data-e]').classList.toggle('is-hid', on);
    pair.querySelector('[data-chips]').hidden = !on;
    pair.querySelector('[data-why]').hidden = on;
  }
  function tell() { score.textContent = tries ? open + ' of 5 open after ' + tries + (tries === 1 ? ' guess' : ' guesses') : ''; }
  button.addEventListener('click', function () {
    var on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    open = 0; tries = 0;
    pairs.forEach(function (pair) {
      cover(pair, on);
      Array.prototype.forEach.call(pair.querySelectorAll('[data-c]'), function (chip) { chip.removeAttribute('aria-disabled'); });
    });
    tell();
    kit.say(on ? 'The ends are hidden. Pick a colour for each.' : 'All five are open.');
  });
  pairs.forEach(function (pair) {
    pair.querySelector('[data-chips]').addEventListener('click', function (event) {
      var chip = event.target.closest('[data-c]');
      if (!chip || chip.getAttribute('aria-disabled') === 'true') return;
      tries += 1;
      var name = pair.querySelector('h4').textContent;
      if (chip.getAttribute('data-c') === pair.getAttribute('data-end')) {
        open += 1;
        cover(pair, false);
        kit.say(name + ': right, ' + pair.getAttribute('data-end') + '.');
      } else {
        chip.setAttribute('aria-disabled', 'true');
        kit.say(name + ': not that one. Try again.');
      }
      tell();
    });
  });
});
