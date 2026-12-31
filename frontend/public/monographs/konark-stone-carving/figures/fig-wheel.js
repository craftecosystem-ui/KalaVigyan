BP.figure('fig-wheel', function (fig, kit) {
  'use strict';
  var bar = fig.querySelector('.lt-keys');
  if (!bar) return;
  var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
  var parts = Array.prototype.slice.call(fig.querySelectorAll('[data-part]'));
  function show(v, say) {
    fig.setAttribute('data-on', v);
    parts.forEach(function (p) {
      var keys = p.getAttribute('data-part').split(' ');
      p.classList.toggle('lt-dim', v !== 'all' && keys.indexOf(v) < 0);
    });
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
  show(buttons[0].getAttribute('data-v'), false);
  bar.hidden = false;
  var pick = fig.querySelector('.wp-pick');
  var teams = Array.prototype.slice.call(pick.querySelectorAll('button'));
  teams.forEach(function (button) {
    button.addEventListener('click', function () {
      var n = button.getAttribute('data-h');
      fig.setAttribute('data-h', n);
      teams.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      kit.say(n === '7' ? 'Seven horses, by the account of twelve pairs of wheels.' : 'Six horses, by UNESCO’s short description.');
    });
  });
  pick.hidden = false;
});
