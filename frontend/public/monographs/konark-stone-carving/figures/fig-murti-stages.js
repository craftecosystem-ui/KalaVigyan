BP.figure('fig-murti-stages', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('[data-stage]');
  var bar = fig.querySelector('.fig-key[role="toolbar"]');
  if (!stage || !bar) return;
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var words = {
    "s1": "State 1, Pencil: the outline drawn on the sized block.",
    "s2": "State 2, Scored: the pencil line cut in with a tool.",
    "s3": "State 3, Roughed out: the outer stone knocked away.",
    "s4": "State 4, Planes: the block broken into its main planes.",
    "s5": "State 5, Drilled: recesses drilled to depth.",
    "s6": "State 6, Detailed: features carved, tool marks left.",
    "s7": "State 7, Finished: tool marks gone, surfaces finished."
  };
  bar.hidden = false;
  buttons.forEach(function (button, index) { button.tabIndex = index === 0 ? 0 : -1; });
  function choose(button) {
    var key = button.getAttribute('data-c');
    var on = button.getAttribute('aria-pressed') !== 'true';
    buttons.forEach(function (other) {
      other.setAttribute('aria-pressed', String(on && other === button));
      other.tabIndex = other === button ? 0 : -1;
    });
    if (on) stage.setAttribute('data-on', key); else stage.removeAttribute('data-on');
    Array.prototype.forEach.call(stage.querySelectorAll('[data-k]'), function (el) {
      var keys = el.getAttribute('data-k').split(' ');
      el.classList.toggle('xx-dim', on && keys.indexOf(key) < 0);
    });
    var strip = fig.querySelector('.ms-strip');
    var still = strip.querySelector('[data-k="' + key + '"]');
    fig.querySelector('.ms-none').hidden = !on || Boolean(still);
    if (on && still) strip.scrollTo({ left: still.offsetLeft - strip.firstElementChild.offsetLeft, behavior: kit.reduced() ? 'auto' : 'smooth' });
    kit.say(on ? words[key] : "All seven states shown.");
  }
  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () { choose(button); });
    button.addEventListener('keydown', function (event) {
      var next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = buttons[(index + 1) % buttons.length];
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = buttons[(index + buttons.length - 1) % buttons.length];
      else if (event.key === 'Home') next = buttons[0];
      else if (event.key === 'End') next = buttons[buttons.length - 1];
      if (!next) return;
      event.preventDefault();
      buttons.forEach(function (other) { other.tabIndex = other === next ? 0 : -1; });
      next.focus();
    });
  });
});
