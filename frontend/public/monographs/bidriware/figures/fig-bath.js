BP.figure('fig-bath', function (fig, kit) {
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
  var play = fig.querySelector('.bt-play');
  var guess = fig.querySelector('.bt-guess');
  var metals = fig.querySelector('[data-bar="metal"]');
  var guesses = fig.querySelector('[data-bar="guess"]');
  if (!play || !guess || !metals || !guesses) return;
  var TRUTH = { zinc: 'pale', alloy: 'black', brass: 'same', silver: 'same' };
  var SAID = {
    zinc: 'pure zinc comes out whitish grey, not black.',
    alloy: 'zinc with 2 to 10 per cent copper comes out black, and the silver set in it stays bright.',
    brass: 'brass comes out as it went in.',
    silver: 'silver comes out keeping its colour.'
  };
  var current = '';
  var timer = 0;
  function strips() { return Array.prototype.slice.call(fig.querySelectorAll('.st')); }
  function set(state) {
    strips().forEach(function (one) {
      if (one.getAttribute('data-m') === current && state) one.setAttribute('data-state', state);
      else if (known[one.getAttribute('data-m')]) one.removeAttribute('data-state');
      else one.setAttribute('data-state', 'bare');
    });
  }
  pick(metals, function (key) {
    clearTimeout(timer);
    current = key;
    set('bare');
    guess.hidden = false;
    clearGuess('');
    kit.say('The strip hangs clean above the bath. What will the bath do to it?');
  });
  var clearGuess = pick(guesses, function (key) {
    clearTimeout(timer);
    if (!current) { clearGuess(''); kit.say('Lift a strip out first.'); return; }
    var lead = key === TRUTH[current] ? 'Yes: ' : 'No: ';
    function finish() {
      known[current] = true;
      set('');
      words[current].classList.remove('wait');
      var all = Object.keys(known).length === 4;
      fig.classList.toggle('solved', all);
      kit.say(lead + SAID[current] + (all ? ' All four are out, and only the stretch from 2 to 10 per cent copper turned black.' : ''));
    }
    if (kit.reduced()) { finish(); return; }
    set('under');
    timer = setTimeout(finish, 1100);
  });
  var words = {};
  var known = {};
  Array.prototype.slice.call(fig.querySelectorAll('.bt-stage svg text.lab:not(.strong)')).forEach(function (one, index) { one.classList.add('wait'); words[['zinc', 'alloy', 'brass', 'silver'][index]] = one; });
  strips().forEach(function (one) { one.setAttribute('data-state', 'bare'); });
  fig.classList.add('live');
  guess.hidden = true;
  play.hidden = false;
});
