BP.figure('fig-ask', function (fig, kit) {
  'use strict';
  var keys = fig.querySelector('[data-keys]');
  var hide = fig.querySelector('[data-hide]');
  var score = fig.querySelector('[data-score]');
  var cards = Array.prototype.slice.call(fig.querySelectorAll('[data-q]'));
  var asked = 0;
  var right = 0;
  keys.hidden = false;
  function first(card) { return card.querySelector('[data-o="' + card.getAttribute('data-q') + '"]'); }
  cards.forEach(function (card) {
    first(card).classList.add('is-first');
    Array.prototype.slice.call(card.querySelectorAll('[data-o]')).forEach(function (span) {
      var button = document.createElement('button');
      button.type = 'button';
      button.disabled = true;
      button.textContent = span.textContent;
      button.className = span.className;
      button.setAttribute('data-o', span.getAttribute('data-o'));
      button.addEventListener('click', function () {
        var good = button.getAttribute('data-o') === card.getAttribute('data-q');
        asked += 1;
        if (good) right += 1;
        close(card);
        score.textContent = right + ' right of ' + asked;
        kit.say((good ? 'Right. ' : 'The other way round. ') + card.querySelector('[data-a]').textContent.replace(/\d+(,\d+)*$/, ''));
      });
      span.parentNode.replaceChild(button, span);
    });
  });
  function close(card) {
    card.querySelector('[data-a]').hidden = false;
    first(card).classList.add('is-first');
    Array.prototype.forEach.call(card.querySelectorAll('button'), function (button) { button.disabled = true; });
  }
  function open(card) {
    card.querySelector('[data-a]').hidden = true;
    first(card).classList.remove('is-first');
    Array.prototype.forEach.call(card.querySelectorAll('button[data-o]'), function (button) { button.disabled = false; });
  }
  hide.addEventListener('click', function () {
    var on = hide.getAttribute('aria-pressed') !== 'true';
    hide.setAttribute('aria-pressed', String(on));
    asked = 0;
    right = 0;
    score.textContent = '';
    cards.forEach(on ? open : close);
    kit.say(on ? 'Pick the step that comes first in each pair.' : 'The step that comes first is marked in each pair.');
  });
  var TRY = hide.textContent;
  hide.addEventListener('click', function () { hide.textContent = hide.getAttribute('aria-pressed') === 'true' ? 'Show all' : TRY; });
  var tell = kit.say;
  kit.say = function () {};
  hide.click();
  kit.say = tell;
});
