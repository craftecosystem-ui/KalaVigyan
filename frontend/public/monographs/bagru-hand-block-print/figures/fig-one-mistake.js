BP.figure('fig-one-mistake', function (fig, kit) {
  'use strict';
  var keys = fig.querySelector('[data-keys]');
  var button = fig.querySelector('[data-hide]');
  var score = fig.querySelector('[data-score]');
  var cards = Array.prototype.slice.call(fig.querySelectorAll('[data-m]'));
  var names = cards.map(function (card) { return card.querySelector('b').textContent; });
  var right = 0;
  keys.hidden = false;
  function three(i) {
    var picks = [i, (i + 3) % names.length, (i + 5) % names.length];
    return [picks[i % 3], picks[(i + 1) % 3], picks[(i + 2) % 3]];
  }
  cards.forEach(function (card, i) {
    var box = card.querySelector('[data-pick]');
    three(i).forEach(function (k) {
      var pick = document.createElement('button');
      pick.type = 'button';
      pick.textContent = names[k].charAt(0).toUpperCase() + names[k].slice(1);
      pick.addEventListener('click', function () {
        if (pick.getAttribute('aria-disabled') === 'true') return;
        if (k === i) {
          right += 1;
          card.querySelector('[data-ans]').hidden = false;
          box.hidden = true;
          kit.say('Right: ' + names[i] + '.');
          score.textContent = right + ' of 8 found';
        } else {
          pick.setAttribute('aria-disabled', 'true');
          kit.say('Not that one.');
        }
      });
      box.appendChild(pick);
    });
  });
  button.addEventListener('click', function () {
    var on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    right = 0;
    score.textContent = on ? '0 of 8 found' : '';
    cards.forEach(function (card) {
      card.querySelector('[data-ans]').hidden = on;
      card.querySelector('[data-pick]').hidden = !on;
      Array.prototype.forEach.call(card.querySelectorAll('[data-pick] button'), function (pick) { pick.removeAttribute('aria-disabled'); });
    });
    kit.say(on ? 'The answers are hidden. Pick one for each piece.' : 'All the answers are shown.');
  });
  var TRY = button.textContent;
  button.addEventListener('click', function () { button.textContent = button.getAttribute('aria-pressed') === 'true' ? 'Show all' : TRY; });
  var tell = kit.say;
  kit.say = function () {};
  button.click();
  kit.say = tell;
});
