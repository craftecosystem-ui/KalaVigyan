BP.figure('fig-words', function (fig, kit) {
  'use strict';
  var tools = fig.querySelector('[data-tools]');
  var find = fig.querySelector('[data-find]');
  var buttons = Array.prototype.slice.call(fig.querySelectorAll('[data-kind]'));
  var rows = Array.prototype.slice.call(fig.querySelectorAll('[data-w]'));
  var kind = '';
  tools.hidden = false;
  function show() {
    var want = find.value.trim().toLowerCase();
    var n = 0;
    rows.forEach(function (row) {
      var ok = (!kind || row.getAttribute('data-w') === kind) && (!want || row.textContent.toLowerCase().indexOf(want) !== -1);
      row.hidden = !ok;
      if (ok) n += 1;
    });
    kit.say(n === 1 ? 'One word.' : n + ' words.');
  }
  find.addEventListener('input', show);
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      kind = button.getAttribute('data-kind');
      buttons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      show();
    });
  });
});
