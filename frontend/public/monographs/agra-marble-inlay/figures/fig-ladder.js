BP.figure('fig-ladder', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.hd');
  var bar = fig.querySelector('.hd-keys');
  if (!stage || !bar) return;
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var marked = Array.prototype.slice.call(fig.querySelectorAll('[data-lo]'));
  var lines = Array.prototype.slice.call(fig.querySelectorAll('.tl'));
  var told = {
    s: 'The file, drawn as a hardened steel file at 6.5: harder than the marble, coral, malachite, lapis lazuli and turquoise, softer than cornelian and the other quartz stones. Mother of pearl and black marble have no rung.',
    e: 'The Saan and Kamaani’s emery, whose corundum is 9: harder than every inlay material on the scale. Mother of pearl and black marble have no rung.',
    d: 'The chheeni, 10 for the diamond tip in Outlook Traveller’s account: harder than every inlay material on the scale. Mother of pearl and black marble have no rung.'
  };
  var shown = '';

  function show(key) {
    shown = key;
    var chosen = null;
    buttons.forEach(function (button) {
      var on = button.getAttribute('data-t') === key;
      button.setAttribute('aria-pressed', String(on));
      if (on) chosen = button;
    });
    lines.forEach(function (line) { line.classList.toggle('on', line.getAttribute('data-t') === key); });
    if (!chosen) {
      stage.removeAttribute('data-tool');
      marked.forEach(function (el) { el.removeAttribute('data-state'); });
      return;
    }
    var level = parseFloat(chosen.getAttribute('data-h'));
    stage.setAttribute('data-tool', key);
    marked.forEach(function (el) {
      var hi = el.getAttribute('data-hi');
      var state = hi === '' ? 'unk' : (parseFloat(hi) < level ? 'under' : 'over');
      el.setAttribute('data-state', state);
    });
  }

  function focusable(target) {
    buttons.forEach(function (button) { button.tabIndex = button === target ? 0 : -1; });
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var key = button.getAttribute('data-t');
      var next = shown === key ? '' : key;
      show(next);
      focusable(button);
      kit.say(next ? told[next] : 'No tool chosen: every material shown.');
    });
  });

  bar.addEventListener('keydown', function (event) {
    var at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    var to = at;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') to = (at + 1) % buttons.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') to = (at - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') to = 0;
    else if (event.key === 'End') to = buttons.length - 1;
    else return;
    event.preventDefault();
    focusable(buttons[to]);
    buttons[to].focus();
  });

  focusable(buttons[0]);
  bar.hidden = false;
});
