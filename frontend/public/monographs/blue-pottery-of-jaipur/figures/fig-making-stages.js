BP.figure('fig-making-stages', function (fig, kit) {
  'use strict';
  var all = function (query) { return Array.prototype.slice.call(fig.querySelectorAll(query)); };
  var stage = fig.querySelector('.mg-stage');
  var set = fig.querySelector('.mg-set');
  var pictures = all('.mg-f');
  var places = pictures.map(function (picture) { return Number(picture.getAttribute('data-at')); });
  var hot = places.indexOf(9.5);
  var buttons = all('.mg-b');
  var panels = all('.mg-p');
  var slider = fig.querySelector('.mg-ctl input');
  var back = fig.querySelector('[data-back]');
  var next = fig.querySelector('[data-next]');
  var play = fig.querySelector('[data-play]');
  var names = panels.map(function (panel) { return panel.querySelector('.mg-h').textContent; });
  var act = fig.querySelector('.mg-act');
  var doing = fig.querySelector('[data-act]');
  var early = fig.querySelector('[data-early]');
  var tale = fig.querySelector('[data-tell]');
  var now = -1;
  var MOVES = {
    2.4: { to: 2.6, does: 'Press in a handful of ash', says: 'The round lies in the mould. The hollow is still empty.' },
    2.6: { to: 2.8, does: 'Press in a second handful', says: 'One handful is pressed down.' },
    2.8: { to: 3, does: 'Press in a third handful', says: 'The hollow is nearly full.' },
    3: { to: 3.5, does: 'After 1 to 2 days, turn it over', says: 'The ash stands above the rim. The dough now has the shape of the mould.' },
    3.5: { to: 4, does: 'Lift the mould and brush the ash out', says: 'The mould stands on its face.' }
  };
  var at = 1;
  var shown = 0;
  var frame = 0;
  var rest = 0;
  var playing = false;

  function smooth(value) { var v = Math.min(1, Math.max(0, value)); return v * v * (3 - 2 * v); }

  function draw(place) {
    at = Math.min(10, Math.max(1, place));
    var low = 0;
    places.forEach(function (each, index) { if (each <= at + 0.0001) low = index; });
    var share = low === places.length - 1 ? 0 : smooth(((at - places[low]) / (places[low + 1] - places[low]) - 0.15) / 0.7);
    pictures.forEach(function (picture, index) {
      picture.style.opacity = index === low ? 1 : index === low + 1 ? share : 0;
    });
    var nearest = share > 0.5 ? low + 1 : low;
    if (nearest !== now) {
      now = nearest;
      pictures.forEach(function (picture, index) { picture.classList.toggle('is-now', index === now); });
      var move = MOVES[places[now]];
      act.hidden = !(places[now] >= 2.4 && places[now] <= 4);
      doing.hidden = !move;
      early.hidden = !(places[now] < 3);
      tale.textContent = move ? move.says : 'What is left of the ash is brushed off with the koochi.';
      if (move) doing.textContent = move.does;
    }
    set.classList.toggle('is-hot', (low === hot && share < 0.55) || (low === hot - 1 && share > 0.55));
    slider.value = String(at);
    var step = Math.max(1, Math.min(10, Math.ceil(at - 0.25)));
    if (step === shown) return;
    shown = step;
    buttons.forEach(function (button, index) { button.setAttribute('aria-pressed', String(index === step - 1)); });
    panels.forEach(function (panel, index) { panel.classList.toggle('is-on', index === step - 1); });
    slider.setAttribute('aria-valuetext', 'Stage ' + step + ' of 10, ' + names[step - 1]);
    stage.setAttribute('aria-label', 'Stage ' + step + ' of 10, ' + names[step - 1] + ', drawn large');
    back.disabled = step === 1;
    next.textContent = step === 10 ? 'Again from the dough' : 'Next: ' + names[step];
  }

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(rest);
    playing = false;
    play.setAttribute('aria-pressed', 'false');
    play.textContent = 'Play all ten';
  }

  function travel(target, done) {
    cancelAnimationFrame(frame);
    var from = at;
    if (kit.reduced() || Math.abs(target - from) > 1.5) { draw(target); if (done) done(); return; }
    var inner = places.filter(function (each) { return each > Math.min(from, target) && each < Math.max(from, target); }).length;
    var span = (900 + inner * 1100) * Math.max(0.4, Math.abs(target - from));
    var begun = 0;
    function tick(now) {
      begun = begun || now;
      var part = Math.min(1, (now - begun) / span);
      draw(from + (target - from) * part);
      if (part < 1) frame = requestAnimationFrame(tick);
      else if (done) done();
    }
    frame = requestAnimationFrame(tick);
  }

  function tell(step) { kit.say('Stage ' + step + ' of 10, ' + names[step - 1] + '.'); }

  function go(step) { stop(); travel(step); tell(step); }

  function onward() {
    if (!playing) return;
    if (at >= 10) { stop(); tell(10); return; }
    travel(Math.floor(at + 0.001) + 1, function () { rest = setTimeout(onward, 1700); });
  }

  function reach(step) {
    if (step === 3) { stop(); travel(2.4); tell(3); } else go(step);
  }
  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () { reach(index + 1); });
  });
  doing.addEventListener('click', function () {
    var move = MOVES[places[now]];
    if (!move) return;
    stop();
    travel(move.to, function () { kit.say(tale.textContent); });
  });
  early.addEventListener('click', function () {
    tale.textContent = 'Not yet. The dry ash gives the dough the exact shape of the mould: fill the hollow first.';
    kit.say(tale.textContent);
  });
  back.addEventListener('click', function () { reach(Math.max(1, Math.ceil(at - 0.001) - 1)); });
  next.addEventListener('click', function () { reach(at >= 9.999 ? 1 : at > 2.3 && at < 2.95 ? 4 : Math.floor(at + 0.001) + 1); });
  play.addEventListener('click', function () {
    if (playing) { stop(); return; }
    if (at >= 10) draw(1);
    playing = true;
    play.setAttribute('aria-pressed', 'true');
    play.textContent = 'Pause';
    rest = setTimeout(onward, 500);
  });
  slider.addEventListener('input', function () { stop(); draw(Number(slider.value)); });
  slider.addEventListener('change', function () { tell(shown); });
  slider.addEventListener('keydown', function (event) {
    var step = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[event.key];
    var target = event.key === 'Home' ? 1 : event.key === 'End' ? 10 : step ? Math.min(10, Math.max(1, shown + step)) : 0;
    if (!target) return;
    event.preventDefault();
    go(target);
  });
  fig.querySelector('.mg-ctl').hidden = false;
  draw(1);
});
