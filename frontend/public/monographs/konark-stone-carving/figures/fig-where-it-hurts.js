BP.figure('fig-where-it-hurts', function (fig, kit) {
  'use strict';
  var buttons = Array.prototype.slice.call(fig.querySelectorAll('button[data-k]'));
  var marks = Array.prototype.slice.call(fig.querySelectorAll('svg .du-mk'));
  var lit = null;
  function show(k) {
    lit = lit === k ? null : k;
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === lit)); });
    marks.forEach(function (m, i) { m.classList.toggle('du-dim', lit !== null && String(i + 1) !== lit); });
    Array.prototype.forEach.call(fig.querySelectorAll('svg [data-body]'), function (part) { part.classList.toggle('du-hot', part.getAttribute('data-body') === lit); });
    if (lit === null) { kit.say('All seven hurts shown.'); return; }
    var b = buttons.filter(function (x) { return x.getAttribute('data-k') === lit; })[0];
    var found = b && b.parentNode.querySelector('.s');
    var words = found && found.cloneNode(true);
    if (words) Array.prototype.forEach.call(words.querySelectorAll('.kcite'), function (mark) { mark.remove(); });
    kit.say(lit + ': ' + (words ? words.textContent : ''));
  }
  buttons.forEach(function (button, index) {
    button.tabIndex = index === 0 ? 0 : -1;
    button.addEventListener('click', function () {
      buttons.forEach(function (o) { o.tabIndex = o === button ? 0 : -1; });
      show(button.getAttribute('data-k'));
    });
    button.addEventListener('keydown', function (event) {
      var at = buttons.indexOf(button), next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = at + 1;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = at - 1;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      if (next === null) return;
      event.preventDefault();
      var to = buttons[(next + buttons.length) % buttons.length];
      buttons.forEach(function (o) { o.tabIndex = o === to ? 0 : -1; });
      to.focus();
    });
  });
});
