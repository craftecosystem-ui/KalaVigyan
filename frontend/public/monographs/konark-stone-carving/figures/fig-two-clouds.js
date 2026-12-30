BP.figure('fig-two-clouds', function (fig, kit) {
  'use strict';
  var bar = fig.querySelector('.lt-keys');
  if (!bar) return;
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var parts = Array.prototype.slice.call(fig.querySelectorAll('svg [data-part]'));
  var plume = fig.querySelector('.du-plume');
  var remedies = ['cloth', 'water', 'syringe', 'fan'];
  function show(v, say) {
    var one = remedies.indexOf(v) >= 0;
    parts.forEach(function (p) {
      var part = p.getAttribute('data-part');
      p.classList.toggle('lt-dim', v !== 'all' && part !== v && !(one && part === 'machine'));
    });
    plume.classList.toggle('lt-dim', v === 'hand');
    if (one) plume.setAttribute('data-with', v); else plume.removeAttribute('data-with');
    buttons.forEach(function (b) {
      var on = b.getAttribute('data-v') === v;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      if (on && say) kit.say(b.getAttribute('data-say'));
    });
  }
  buttons.forEach(function (b, i) {
    b.addEventListener('click', function () { show(b.getAttribute('data-v'), true); });
    b.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      var n = buttons[(i + k + buttons.length) % buttons.length];
      n.focus();
      n.click();
    });
  });
  show('all', false);
  bar.hidden = false;
});
