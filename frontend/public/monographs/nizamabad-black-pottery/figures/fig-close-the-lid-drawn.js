BP.figure('fig-close-the-lid-drawn', function (fig, kit) {
  'use strict';
  var buttons = Array.prototype.slice.call(fig.querySelectorAll('.an-ctl button'));
  var lid = fig.querySelector('[data-lid]');
  var drawing = lid.ownerSVGElement;
  var held = null;
  var said = {
    open: 'Air let in: the smoke escapes through the open mouth, and the pot inside fires red.',
    sealed: 'Lid sealed with clay: the smoke stays in the matka, and the pot inside fires black.'
  };
  function show(state, announce) {
    fig.setAttribute('data-state', state);
    buttons.forEach(function (button) {
      var on = button.getAttribute('data-state') === state;
      button.setAttribute('aria-pressed', String(on));
    });
    if (announce) kit.say(said[state]);
  }
  function height(event) {
    var box = drawing.getBoundingClientRect();
    return (event.clientY - box.top) * 900 / box.height;
  }
  function release(event) {
    if (!held) return;
    var moved = event.type === 'pointercancel' ? 0 : height(event) - held.from;
    var state = held.state;
    held = null;
    fig.removeAttribute('data-held');
    lid.style.removeProperty('--lift');
    if (event.type === 'pointercancel') return;
    if (Math.abs(moved) < 8) show(state === 'open' ? 'sealed' : 'open', true);
    else if (moved < -40) show('open', true);
    else if (moved > 40) show('sealed', true);
  }
  lid.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    event.preventDefault();
    held = { from: height(event), state: fig.getAttribute('data-state') };
    fig.setAttribute('data-held', '');
    lid.setPointerCapture(event.pointerId);
  });
  lid.addEventListener('pointermove', function (event) {
    if (!held) return;
    var base = held.state === 'open' ? -130 : 0;
    lid.style.setProperty('--lift', Math.max(-170, Math.min(0, base + height(event) - held.from)).toFixed(0) + 'px');
  });
  lid.addEventListener('pointerup', release);
  lid.addEventListener('pointercancel', release);
  buttons.forEach(function (button, index) {
    button.tabIndex = button.getAttribute('aria-pressed') === 'true' ? 0 : -1;
    button.addEventListener('click', function () { show(button.getAttribute('data-state'), true); });
    button.addEventListener('keydown', function (event) {
      var next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = buttons[(index + 1) % buttons.length];
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = buttons[(index + buttons.length - 1) % buttons.length];
      if (event.key === 'Home') next = buttons[0];
      if (event.key === 'End') next = buttons[buttons.length - 1];
      if (!next) return;
      event.preventDefault();
      buttons.forEach(function (b) { b.tabIndex = -1; });
      next.tabIndex = 0;
      next.focus();
    });
  });
});
