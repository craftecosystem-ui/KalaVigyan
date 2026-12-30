BP.figure('fig-sf-lake-reaction', function (fig, kit) {
  'use strict';
  var art = fig.querySelector('.lr-art');
  var keys = Array.prototype.slice.call(fig.querySelectorAll('.lr-rail button[data-step]'));
  var items = Array.prototype.slice.call(fig.querySelectorAll('.lr-steps li[data-step]'));
  var play = fig.querySelector('[data-play]');
  var status = fig.querySelector('[data-fig-status]');
  var HOLD = 3400;
  var SAY = {
    1: 'Step 1 of 4: alum or another metal salt into madder extract gives a fine powder, a lake pigment.',
    2: 'Step 2 of 4: Hummel’s dilute aluminium sulphate, made basic with sodium carbonate, still clear.',
    3: 'Step 3 of 4: a little alizarin added, shaken hard or warmed a little.',
    4: 'Step 4 of 4: a red, insoluble precipitate, especially with a calcium salt.'
  };
  var state = { step: 4, playing: false, paused: false, inView: false, timer: 0 };

  function show(step) {
    state.step = step;
    art.setAttribute('data-step', String(step));
    keys.forEach(function (key) {
      var on = Number(key.getAttribute('data-step')) === step;
      key.setAttribute('aria-pressed', String(on));
      key.tabIndex = on ? 0 : -1;
    });
    items.forEach(function (item) {
      if (Number(item.getAttribute('data-step')) === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
  }

  function label() {
    play.hidden = kit.reduced();
    play.textContent = state.playing ? 'Pause' : 'Play';
    play.setAttribute('aria-pressed', String(state.playing));
    status.setAttribute('aria-live', state.playing ? 'off' : 'polite');
  }

  function tick() {
    if (!state.playing) return;
    show(state.step >= 4 ? 1 : state.step + 1);
    state.timer = window.setTimeout(tick, HOLD);
  }

  function start(from) {
    if (state.playing || kit.reduced()) return;
    state.playing = true;
    label();
    show(from);
    window.clearTimeout(state.timer);
    state.timer = window.setTimeout(tick, HOLD);
  }

  function stop() {
    window.clearTimeout(state.timer);
    state.playing = false;
    label();
  }

  keys.forEach(function (key, at) {
    key.addEventListener('click', function () {
      var step = Number(key.getAttribute('data-step'));
      if (state.playing) {
        show(step);
        window.clearTimeout(state.timer);
        state.timer = window.setTimeout(tick, HOLD);
        return;
      }
      show(step);
      kit.say(SAY[step]);
    });
    key.addEventListener('keydown', function (event) {
      var last = keys.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      keys[next].focus();
      keys[next].click();
    });
  });

  play.addEventListener('click', function () {
    if (state.playing) {
      state.paused = true;
      stop();
      kit.say('Paused at ' + SAY[state.step]);
    } else {
      state.paused = false;
      start(state.step);
    }
  });

  show(4);
  label();

  kit.seen(function (on) {
    state.inView = on;
    if (on && !state.paused) start(1);
    if (!on && state.playing) {
      stop();
      show(4);
    }
  });

  kit.onMotion(function () {
    if (kit.reduced()) {
      stop();
      show(4);
    } else if (state.inView && !state.paused) start(1);
    label();
  });
});
