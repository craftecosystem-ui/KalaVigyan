BP.figure('fig-mast-dip', function (fig, kit) {
  'use strict';
  var range = fig.querySelector('input');
  var box = fig.querySelector('.mast-dip');
  var tint = fig.querySelector('.mast-tint');
  var line = fig.querySelector('.mast-line');
  if (!range || !box || !tint || !line) return;
  var TOP = 5;
  var BOTTOM = 96;
  var frame = 0;
  var played = false;
  function show(value) {
    var level = BOTTOM - (BOTTOM - TOP) * value / 100;
    tint.style.clipPath = 'inset(0 0 ' + (value >= 100 ? 100 : 100 - level).toFixed(2) + '% 0)';
    line.style.insetBlockStart = level.toFixed(2) + '%';
    line.toggleAttribute('data-low', level < 16);
    range.setAttribute('aria-valuetext', value >= 100 ? 'Black all over' : value <= 0 ? 'Pale metal, not yet dipped' : 'Dipped ' + Math.round(value) + ' per cent of its height');
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  function settle() { stop(); range.value = 100; show(100); }
  function play() {
    var start = 0;
    played = true;
    function step(now) {
      if (!start) start = now;
      var time = now - start;
      var share = time < 1100 ? 0 : Math.min(1, (time - 1100) / 3400);
      var eased = share < 0.5 ? 2 * share * share : 1 - Math.pow(2 - 2 * share, 2) / 2;
      range.value = Math.round(eased * 100);
      show(eased * 100);
      frame = share < 1 ? requestAnimationFrame(step) : 0;
    }
    frame = requestAnimationFrame(step);
  }
  range.addEventListener('input', function () { stop(); played = true; show(Number(range.value)); });
  var hold = line.querySelector('.mast-hold');
  function drag(event) {
    var frameBox = line.parentNode.getBoundingClientRect();
    var level = (event.clientY - frameBox.top) / frameBox.height * 100;
    var value = Math.max(0, Math.min(100, (BOTTOM - level) / (BOTTOM - TOP) * 100));
    range.value = Math.round(value);
    show(value);
  }
  if (hold) {
    hold.addEventListener('pointerdown', function (event) { event.preventDefault(); stop(); played = true; hold.setPointerCapture(event.pointerId); });
    hold.addEventListener('pointermove', function (event) { if (hold.hasPointerCapture(event.pointerId)) drag(event); });
  }
  kit.onMotion(function () { if (kit.reduced()) settle(); });
  kit.seen(function (inside) {
    if (inside && !played && !kit.reduced()) setTimeout(function () { if (!played && !kit.reduced()) play(); }, 900);
    if (!inside && frame) settle();
  });
  box.hidden = false;
  if (kit.reduced()) show(100);
  else { range.value = 0; show(0); }
});
