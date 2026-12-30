BP.figure('fig-five-meetings', function (fig, kit) {
  'use strict';
  var rows = Array.prototype.slice.call(fig.querySelectorAll('[data-n]'));
  var goes = Array.prototype.slice.call(fig.querySelectorAll('[data-go]'));
  var play = fig.querySelector('[data-play]');
  var clock = 0;
  function show(n, moving) {
    rows.forEach(function (row, i) {
      row.hidden = i !== n;
      row.classList.remove('go');
    });
    goes.forEach(function (button, i) { button.setAttribute('aria-pressed', String(i === n)); });
    if (moving && !kit.reduced()) { void rows[n].offsetWidth; rows[n].classList.add('go'); }
    kit.say((n + 1) + ' of 5. ' + rows[n].querySelector('h4').textContent + '.');
  }
  function stop() { window.clearTimeout(clock); clock = 0; play.textContent = 'Play all five'; }
  function run(n) {
    show(n, true);
    if (n === rows.length - 1) { stop(); return; }
    clock = window.setTimeout(function () { run(n + 1); }, 5600);
  }
  goes.forEach(function (button, i) { button.addEventListener('click', function () { stop(); show(i, true); }); });
  play.addEventListener('click', function () {
    if (clock) { stop(); return; }
    play.textContent = 'Stop here';
    run(0);
  });
  fig.querySelector('[data-rail]').hidden = false;
  rows.forEach(function (row, i) { row.hidden = i !== 0; });
});
