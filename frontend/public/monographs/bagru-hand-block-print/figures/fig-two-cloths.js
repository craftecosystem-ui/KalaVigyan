BP.figure('fig-two-cloths', function (fig, kit) {
  'use strict';
  var box = fig.querySelector('[data-tc]');
  var label = fig.querySelector('[data-tc-l]');
  var range = fig.querySelector('[data-tc-r]');
  if (!box || !range) return;
  var back = 0;
  label.hidden = false;
  function put() {
    var at = Number(range.value);
    box.style.setProperty('--at', at + '%');
    kit.say(at < 5 ? 'All of it washed and dry.' : at > 95 ? 'All of it as it leaves the table.' : 'Left of the line, on the table. Right of it, washed and dry.');
  }
  range.addEventListener('input', function () { clearTimeout(back); put(); });
  box.addEventListener('click', function (event) {
    var edge = box.getBoundingClientRect();
    range.value = Math.round((event.clientX - edge.left) / edge.width * 100);
    put();
  });
  var cards = Array.prototype.slice.call(fig.querySelectorAll('[data-ans]')), at = [[52, 52], [105, 63], [84, 141], [211, 160], [181, 139]];
  function shut(card, on) { card.classList.toggle('is-shut', on); card.querySelector('.tq-b').hidden = !on; }
  function open(n) {
    shut(cards[n], false);
    box.style.setProperty('--at', '0%');
    clearTimeout(back);
    back = setTimeout(function () { box.style.setProperty('--at', range.value + '%'); }, 3500);
    kit.say(cards[n].querySelector('h4').textContent + '. ' + ['It stays black.', 'Red.', 'Cream.', 'Blue, of two dips.', 'Pale blue, of one dip.'][n]);
  }
  cards.forEach(function (card, n) {
    var look = document.createElement('button');
    look.type = 'button'; look.className = 'tq-b'; look.textContent = 'What colour will this be?';
    look.addEventListener('click', function () { open(n); });
    card.appendChild(document.createTextNode(' '));
    card.appendChild(look);
    var spot = document.createElement('button');
    spot.type = 'button'; spot.className = 'tq-n'; spot.style.left = at[n][0] / 3.2 + '%'; spot.style.top = at[n][1] / 3.2 + '%';
    spot.setAttribute('aria-label', 'Place ' + (n + 1) + ': what colour will it be?');
    spot.addEventListener('click', function (event) { event.stopPropagation(); open(n); });
    box.appendChild(spot);
    shut(card, false);
  });
  var keys = fig.querySelector('[data-keys]');
  keys.hidden = false;
  var all = keys.querySelector('[data-all]');
  all.addEventListener('click', function () {
    var hide = all.getAttribute('aria-pressed') !== 'true';
    all.setAttribute('aria-pressed', String(hide));
    all.textContent = hide ? 'Show all' : 'Hide the answers and guess';
    cards.forEach(function (card) { shut(card, hide); });
    clearTimeout(back);
    range.value = 100;
    box.style.setProperty('--at', '100%');
    kit.say(hide ? 'The answers are hidden.' : 'All five are shown.');
  });
});
