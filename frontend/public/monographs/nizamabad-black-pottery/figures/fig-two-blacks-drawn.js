BP.figure('fig-two-blacks-drawn', function (fig, kit) {
  'use strict';
  var layers = Array.prototype.slice.call(fig.querySelectorAll('.bk-ctl button'));
  function roving(list) {
    list.forEach(function (button, index) {
      button.tabIndex = index === 0 ? 0 : -1;
      button.addEventListener('keydown', function (event) {
        var to = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') to = (index + 1) % list.length;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') to = (index + list.length - 1) % list.length;
        if (event.key === 'Home') to = 0;
        if (event.key === 'End') to = list.length - 1;
        if (to === null) return;
        event.preventDefault();
        list.forEach(function (b, i) { b.tabIndex = i === to ? 0 : -1; });
        list[to].focus();
      });
    });
  }
  function words() {
    var iron = fig.getAttribute('data-iron') === 'on';
    var carbon = fig.getAttribute('data-carbon') === 'on';
    if (iron && carbon) return 'Both blacks shown: iron as Fe₃O₄ and carbon, in the wall fired sealed.';
    if (iron) return 'Iron alone: Fe₂O₃, red, where air reached it, and Fe₃O₄, black, where it did not.';
    if (carbon) return 'Carbon alone: it stays only in the wall fired sealed, at and under the outer face.';
    return 'Both blacks hidden.';
  }
  layers.forEach(function (button) {
    button.addEventListener('click', function () {
      var name = button.getAttribute('data-layer');
      var on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(on));
      fig.setAttribute('data-' + name, on ? 'on' : 'off');
      kit.say(words());
    });
  });
  roving(layers);
});
