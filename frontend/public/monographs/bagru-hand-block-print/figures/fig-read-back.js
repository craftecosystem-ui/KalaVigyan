BP.figure('fig-read-back', function (fig, kit) {
  'use strict';
  var keys = fig.querySelector('[data-keys]');
  var hide = fig.querySelector('[data-hide]');
  var cards = Array.prototype.slice.call(fig.querySelectorAll('.rb > li'));
  keys.hidden = false;
  function set(card, hidden) {
    Array.prototype.forEach.call(card.querySelectorAll('[data-read]'), function (node) { node.hidden = hidden; });
    card.querySelector('[data-show]').hidden = !hidden;
  }
  cards.forEach(function (card) {
    card.querySelector('[data-show]').addEventListener('click', function () {
      set(card, false);
      kit.say('The reading of ' + card.querySelector('h4').textContent.toLowerCase() + ' is shown.');
    });
  });
  hide.addEventListener('click', function () {
    var on = hide.getAttribute('aria-pressed') !== 'true';
    hide.setAttribute('aria-pressed', String(on));
    cards.forEach(function (card) { set(card, on); });
    kit.say(on ? 'The readings are hidden. Say the order to yourself, and then look.' : 'All the readings are shown.');
  });
  var TRY = hide.textContent;
  hide.addEventListener('click', function () { hide.textContent = hide.getAttribute('aria-pressed') === 'true' ? 'Show all' : TRY; });
  var tell = kit.say;
  kit.say = function () {};
  hide.click();
  kit.say = tell;
});
