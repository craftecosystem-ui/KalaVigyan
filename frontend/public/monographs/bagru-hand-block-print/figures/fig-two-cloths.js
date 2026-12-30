BP.figure('fig-two-cloths', function (fig, kit) {
  'use strict';
  var box = fig.querySelector('[data-tc]');
  var label = fig.querySelector('[data-tc-l]');
  var range = fig.querySelector('[data-tc-r]');
  if (!box || !range) return;
  label.hidden = false;
  function put() {
    var at = Number(range.value);
    box.style.setProperty('--at', at + '%');
    kit.say(at < 5 ? 'All of it washed and dry.' : at > 95 ? 'All of it as it leaves the table.' : 'Left of the line, on the table. Right of it, washed and dry.');
  }
  range.addEventListener('input', put);
  box.addEventListener('click', function (event) {
    var edge = box.getBoundingClientRect();
    range.value = Math.round((event.clientX - edge.left) / edge.width * 100);
    put();
  });
});
