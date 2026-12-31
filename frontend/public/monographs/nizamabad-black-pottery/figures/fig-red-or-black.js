BP.figure('fig-red-or-black', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.rb-stage');
  var range = fig.querySelector('input');
  var held = false;
  function put(v) {
    stage.style.setProperty('--rb', Math.max(0, Math.min(100, v)) + '%');
  }
  function told() {
    var v = Number(range.value);
    kit.say(v > 71 ? 'Air all through the fire: the clay comes out red.' : v < 30 ? 'The air is shut out: the clay comes out black.' : 'Half and half: red where air came in, black where it did not.');
  }
  function drag(event) {
    var box = stage.getBoundingClientRect();
    range.value = String(Math.round((event.clientX - box.left) * 100 / box.width));
    put(Number(range.value));
  }
  range.addEventListener('input', function () { put(Number(range.value)); });
  range.addEventListener('change', told);
  stage.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    held = true;
    if (stage.setPointerCapture) stage.setPointerCapture(event.pointerId);
    drag(event);
  });
  stage.addEventListener('pointermove', function (event) { if (held) drag(event); });
  function lift() { if (held) told(); held = false; }
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  fig.querySelector('.rb-range').hidden = false;
});
