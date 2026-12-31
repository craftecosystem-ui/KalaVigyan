BP.figure('fig-long-cloth', function (fig, kit) {
  'use strict';
  var WIDE = 1160;
  var big = fig.querySelector('[data-big]');
  var was = fig.querySelector('[data-was]');
  var is = fig.querySelector('[data-is]');
  var front = fig.querySelector('[data-front]');
  var tell = fig.querySelector('[data-tell]');
  var play = fig.querySelector('[data-play]');
  var keys = Array.prototype.slice.call(fig.querySelectorAll('.wc-go'));
  var stages = fig.querySelectorAll('.mk-list .mk-st');
  if (stages.length !== keys.length) return;
  var now = keys.length;
  var frame = 0;
  var wait = 0;

  function card(n) {
    var copy = stages[n - 1].querySelector('.mk-tx').cloneNode(true);
    var chip = copy.querySelector('.chip');
    if (chip) chip.remove();
    var head = copy.querySelector('.mk-h');
    var line = document.createElement('p');
    line.className = 'mk-h';
    while (head.firstChild) line.appendChild(head.firstChild);
    head.replaceWith(line);
    Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (part) { part.removeAttribute('id'); });
    tell.replaceChildren.apply(tell, Array.prototype.slice.call(copy.childNodes));
  }

  function people() {
    return Array.prototype.slice.call(big.querySelectorAll('.wc-at-' + now + ' .wp'));
  }

  function stand(each, x) { each.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 0)'); }

  function settle() {
    cancelAnimationFrame(frame);
    big.removeAttribute('data-moving');
    front.setAttribute('width', WIDE);
    people().forEach(function (each) { stand(each, Number(each.getAttribute('data-at'))); });
  }

  function go(n, said) {
    settle();
    var from = now;
    now = n;
    was.setAttribute('class', 'wc-s' + (n > 1 ? n - 1 : 1));
    is.setAttribute('class', 'wc-s' + n);
    big.setAttribute('data-now', n);
    keys.forEach(function (key, at) { key.setAttribute('aria-pressed', String(at + 1 === n)); });
    card(n);
    if (said) kit.say(keys[n - 1].textContent.replace(/\s+/g, ' ').trim());
    if (kit.reduced() || from === n) return;
    var crew = people();
    var start = 0;
    var long = 3600;
    big.setAttribute('data-moving', '');
    front.setAttribute('width', 0);
    function step(time) {
      if (!start) start = time;
      var t = Math.min(1, (time - start) / long);
      front.setAttribute('width', (WIDE * t).toFixed(1));
      crew.forEach(function (each) {
        var home = Number(each.getAttribute('data-at'));
        var reach = 20 + WIDE * t - (each.classList.contains('wp-2') ? 320 : 0);
        stand(each, Math.min(home, Math.max(-120, reach)));
      });
      if (t < 1) frame = requestAnimationFrame(step);
      else settle();
    }
    frame = requestAnimationFrame(step);
  }

  function stop() {
    clearTimeout(wait);
    wait = 0;
    play.setAttribute('aria-pressed', 'false');
    play.textContent = 'Play the thirteen stages';
  }

  function run(n) {
    go(n, false);
    if (n === keys.length) { stop(); return; }
    wait = setTimeout(function () { run(n + 1); }, kit.reduced() ? 2600 : 5400);
  }

  play.addEventListener('click', function () {
    if (wait) { stop(); settle(); return; }
    play.setAttribute('aria-pressed', 'true');
    play.textContent = 'Stop here';
    kit.say('Playing the stages from the first.');
    run(now === keys.length ? 1 : now + 1);
  });
  fig.querySelector('[data-back]').addEventListener('click', function () { stop(); go(now === 1 ? keys.length : now - 1, true); });
  fig.querySelector('[data-on]').addEventListener('click', function () { stop(); go(now === keys.length ? 1 : now + 1, true); });
  keys.forEach(function (key, at) {
    key.addEventListener('click', function () { stop(); go(at + 1, true); });
    key.addEventListener('keydown', function (event) {
      var last = keys.length - 1;
      var to = { ArrowRight: Math.min(last, at + 1), ArrowLeft: Math.max(0, at - 1), Home: 0, End: last }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      stop();
      keys[to].focus();
      go(to + 1, true);
    });
  });
  fig.querySelector('.wc-keys').hidden = false;
});
