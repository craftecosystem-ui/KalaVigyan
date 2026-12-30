BP.figure('fig-words', function (fig, kit) {
  'use strict';
  function pick(bar, choose) {
    var list = Array.prototype.slice.call(bar.querySelectorAll('button'));
    function focusable(target) { list.forEach(function (one) { one.tabIndex = one === target ? 0 : -1; }); }
    function press(key) {
      list.forEach(function (one) { one.setAttribute('aria-pressed', String(one.getAttribute('data-c') === key)); });
      focusable(list.filter(function (one) { return one.getAttribute('data-c') === key; })[0] || list[0]);
    }
    focusable(list.filter(function (one) { return one.getAttribute('aria-pressed') === 'true'; })[0] || list[0]);
    list.forEach(function (one, index) {
      one.addEventListener('click', function () { press(one.getAttribute('data-c')); choose(one.getAttribute('data-c')); });
      one.addEventListener('keydown', function (event) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        var next = step ? list[(index + step + list.length) % list.length] : event.key === 'Home' ? list[0] : event.key === 'End' ? list[list.length - 1] : null;
        if (!next) return;
        event.preventDefault();
        focusable(next);
        next.focus();
      });
    });
    bar.hidden = false;
    return press;
  }
  var box = fig.querySelector('.wo-c');
  var cards = Array.prototype.slice.call(fig.querySelectorAll('.wo-q li'));
  if (!box || !cards.length) return;
  pick(box.querySelector('[role="toolbar"]'), function (choice) {
    var shown = 0;
    cards.forEach(function (one) {
      var on = choice === 'all' || one.getAttribute('data-g') === choice;
      one.classList.toggle('dim', !on);
      shown += on ? 1 : 0;
    });
    var first = cards.filter(function (one) { return !one.classList.contains('dim'); })[0];
    tell(cards.indexOf(first), true);
    kit.say(choice === 'all' ? 'All eight voices.' : (shown === 1 ? 'One of the eight voices speaks' : shown + ' of the eight voices speak') + ' of this.');
  });
  var big = document.createElement('div');
  var turn = document.createElement('div');
  var at = 0;
  big.className = 'wo-big';
  turn.className = 'wo-turn';
  function open(one) { return !one.classList.contains('dim'); }
  function tell(index, still) {
    at = index;
    big.textContent = '';
    ['blockquote', '.wo-b'].forEach(function (part) {
      var copy = cards[at].querySelector(part).cloneNode(true);
      copy.querySelectorAll('.kcite, sup').forEach(function (one) { one.remove(); });
      copy.querySelectorAll('[id]').forEach(function (one) { one.removeAttribute('id'); });
      copy.querySelectorAll('[data-src]').forEach(function (one) { one.removeAttribute('data-src'); });
      big.appendChild(copy);
    });
    cards.forEach(function (one, place) { one.classList.toggle('now', place === at); });
    if (!still) kit.say(big.textContent);
  }
  [['Back', -1], ['Next voice', 1]].forEach(function (move) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'kv-btn sm';
    button.textContent = move[0];
    button.addEventListener('click', function () {
      var next = at;
      do { next = (next + move[1] + cards.length) % cards.length; } while (!open(cards[next]));
      tell(next);
    });
    turn.appendChild(button);
  });
  box.insertBefore(turn, box.firstChild);
  box.insertBefore(big, turn);
  tell(0, true);
  fig.classList.add('live');
  box.hidden = false;
});
