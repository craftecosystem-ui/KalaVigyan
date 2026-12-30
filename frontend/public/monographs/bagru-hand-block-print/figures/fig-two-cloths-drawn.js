BP.figure('fig-two-cloths-drawn', function (fig, kit) {
  'use strict';
  var box = fig.querySelector('[data-tc]');
  var label = fig.querySelector('[data-tc-l]');
  var range = fig.querySelector('[data-tc-r]');
  if (!box || !range) return;
  label.hidden = false;
  function put() {
    var at = Number(range.value);
    box.style.setProperty('--at', at + '%');
    var words = at < 5 ? 'All of it washed and dry.' : at > 95 ? 'All of it as it leaves the table.' : 'Left of the seam, on the table. Right of it, washed and dry.';
    range.setAttribute('aria-valuetext', words);
    kit.say(words);
  }
  range.addEventListener('input', put);
  var held = false;
  function follow(event) {
    var edge = box.getBoundingClientRect();
    range.value = Math.round((event.clientX - edge.left) / edge.width * 100);
    put();
  }
  box.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    held = true;
    box.setPointerCapture(event.pointerId);
    follow(event);
  });
  box.addEventListener('pointermove', function (event) { if (held) follow(event); });
  box.addEventListener('pointerup', function () { held = false; });
  box.addEventListener('pointercancel', function () { held = false; });
});
