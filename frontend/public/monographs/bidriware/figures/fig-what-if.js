BP.figure('fig-what-if', function (fig, kit) {
  'use strict';
  var panel = fig.querySelector('.wi-c');
  var slot = fig.querySelector('[data-slot]');
  var mover = fig.querySelector('.wi-m');
  var tiles = Array.prototype.slice.call(fig.querySelectorAll('.wi-r li'));
  if (!panel || !slot || !mover || !tiles.length) return;
  var name = panel.querySelector('[data-name]');
  var ask = panel.querySelector('[data-ask]');
  var guess = panel.querySelector('.wi-g');
  var again = panel.querySelector('[data-again]');
  var cover = panel.querySelector('[data-cover]');
  var tally = panel.querySelector('[data-tally]');
  var now = tiles[0];
  var covered = false;
  var chosen = false;
  var first = ask.textContent;
  var same = fig.querySelector('[data-same]');
  var row = fig.querySelector('.wi-r');
  var right = 0;
  var tried = 0;
  var timers = [];
  function words(tile) {
    var copy = tile.querySelector('.wi-o').cloneNode(true);
    copy.querySelectorAll('.kcite, .wi-h').forEach(function (one) { one.remove(); });
    return copy.textContent.trim();
  }
  function wait(job, time) { timers.push(window.setTimeout(job, kit.reduced() ? 0 : time)); }
  function stop() { timers.forEach(window.clearTimeout); timers = []; }
  function dip(tile, before) {
    stop();
    mover.setAttribute('data-state', 'ready');
    wait(function () { mover.setAttribute('data-state', 'under'); }, 450);
    wait(function () { mover.setAttribute('data-state', 'done'); }, 1750);
    wait(function () {
      tile.classList.remove('cov');
      same.hidden = tile === tiles[0];
      ask.textContent = words(tile);
      kit.say((before || '') + name.textContent + ': ' + words(tile));
    }, 2350);
  }
  function hang(tile) {
    stop();
    now = tile;
    chosen = true;
    tiles.forEach(function (one) { one.querySelector('.wi-t').setAttribute('aria-pressed', String(one === tile)); });
    slot.innerHTML = tile.querySelector('svg').innerHTML;
    name.textContent = tile.querySelector('b').textContent;
    mover.setAttribute('data-state', 'ready');
    same.hidden = true;
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2, behavior: kit.reduced() ? 'auto' : 'smooth' });
    var hidden = tile.classList.contains('cov');
    guess.hidden = !hidden;
    again.hidden = hidden;
    if (hidden) {
      ask.textContent = 'What comes out of the bath?';
      kit.say(name.textContent + '. Make your guess.');
      return;
    }
    ask.textContent = 'Into the bath.';
    dip(tile);
  }
  function score() {
    tally.hidden = !covered;
    tally.textContent = tried ? right + ' right of ' + tried + (tried === tiles.length ? '. That is the whole rack.' : '') : 'Twelve tiles, twelve guesses.';
  }
  tiles.forEach(function (tile) {
    var button = tile.querySelector('.wi-t');
    button.disabled = false;
    button.addEventListener('click', function () { hang(tile); });
  });
  guess.querySelectorAll('button').forEach(function (one) {
    one.addEventListener('click', function () {
      var good = one.getAttribute('data-g') === now.getAttribute('data-r');
      tried += 1;
      right += good ? 1 : 0;
      guess.hidden = true;
      again.hidden = false;
      again.focus();
      score();
      dip(now, good ? 'You guessed it. ' : 'Not this time. ');
    });
  });
  again.addEventListener('click', function () { dip(now); });
  function hide() {
    covered = !covered;
    right = 0;
    tried = 0;
    cover.setAttribute('aria-pressed', String(covered));
    cover.textContent = covered ? 'Show all the answers' : 'Cover the answers and guess';
    tiles.forEach(function (one) { one.classList.toggle('cov', covered); });
    score();
    if (covered) hang(tiles[1]);
    else hang(now);
  }
  cover.addEventListener('click', hide);
  function start() {
    var open = cover.cloneNode(false);
    open.removeAttribute('aria-pressed');
    open.removeAttribute('data-cover');
    open.textContent = 'Show all the answers';
    covered = true;
    tiles.forEach(function (one) { one.classList.add('cov'); });
    score();
    ask.textContent = 'Change one thing: press a name. Then guess what comes out of the bath.';
    cover.hidden = true;
    cover.parentNode.insertBefore(open, cover);
    open.addEventListener('click', function () {
      open.remove();
      cover.removeAttribute('hidden');
      cover.focus({ preventScroll: true });
      covered = false;
      right = 0;
      tried = 0;
      tiles.forEach(function (one) { one.classList.remove('cov'); });
      score();
      tally.textContent = '';
      if (chosen) hang(now); else ask.textContent = first;
    });
  }
  same.querySelector('svg').innerHTML = tiles[0].querySelector('svg').innerHTML;
  panel.hidden = false;
  fig.classList.add('live');
  start();
});
