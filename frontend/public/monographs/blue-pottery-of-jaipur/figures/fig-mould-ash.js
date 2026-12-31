BP.figure('fig-mould-ash', function (fig, kit) {
  'use strict';
  var svg = fig.querySelector('.fig-body svg');
  var moves = Array.prototype.slice.call(fig.querySelectorAll('.fig-key [data-mv]'));
  var panels = Array.prototype.slice.call(fig.querySelectorAll('.mv-st .mvp'));
  var sizes = Array.prototype.slice.call(fig.querySelectorAll('button[data-th]'));
  var names = { 1: 'Roll', 2: 'Line the mould', 3: 'Pack the ash', 4: 'Wait', 5: 'Tip out and brush', 6: 'Fill the pits', 7: 'Join the vase' };

  function words(element) {
    var copy = element.cloneNode(true);
    Array.prototype.slice.call(copy.querySelectorAll('button, .lk, figure, details')).forEach(function (node) { node.parentNode.removeChild(node); });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  }

  function pour() {
    svg.classList.remove('is-pour');
    if (kit.reduced()) return;
    svg.getBoundingClientRect();
    svg.classList.add('is-pour');
  }

  function show(n) {
    svg.setAttribute('data-mv', String(n));
    moves.forEach(function (move, index) {
      var on = index === n - 1;
      move.setAttribute('aria-pressed', String(on));
      move.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (panel) { panel.classList.toggle('is-on', panel.getAttribute('data-mv') === String(n)); });
    if (n === 3) pour();
    var panel = panels.filter(function (each) { return each.getAttribute('data-mv') === String(n); })[0];
    kit.say((n === 7 ? 'Then, ' : 'Move ' + n + ' of 6, ') + names[n] + ': ' + (panel ? words(panel) : ''));
  }

  moves.forEach(function (move, index) {
    move.tabIndex = move.getAttribute('aria-pressed') === 'true' ? 0 : -1;
    move.addEventListener('click', function () { show(index + 1); });
    move.addEventListener('keydown', function (event) {
      var last = moves.length - 1;
      var next = { ArrowRight: index === last ? 0 : index + 1, ArrowDown: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, ArrowUp: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      show(next + 1);
      moves[next].focus();
    });
  });

  sizes.forEach(function (button) {
    button.addEventListener('click', function () {
      var size = button.getAttribute('data-th');
      svg.setAttribute('data-th', size);
      sizes.forEach(function (each) { each.setAttribute('aria-pressed', String(each === button)); });
      kit.say(size === 'cm' ? 'The round drawn about 1 cm thick, as D’Source gives it.' : 'The round drawn 4 to 5 mm thick, as the CBSE manual and Outlook Traveller give it.');
    });
  });
});
