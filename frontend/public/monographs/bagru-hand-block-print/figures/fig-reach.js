BP.figure('fig-reach', function (fig, kit) {
  'use strict';
  var row = fig.querySelector('[data-row]');
  var range = fig.querySelector('[data-range]');
  var arm = fig.querySelector('[data-arm]');
  var block = fig.querySelector('[data-block]');
  row.hidden = false;
  range.addEventListener('input', function () {
    var feet = Number(range.value) / 10;
    var x = 80 + feet * 42;
    arm.setAttribute('d', 'M58 117.3L' + x + ' 139');
    block.setAttribute('x', String(x - 13));
    var says = feet.toFixed(1) + ' feet from the near edge';
    range.setAttribute('aria-valuetext', says);
    kit.say(says + (feet > 2.5 ? ': nearer from the other side.' : '.'));
  });
});
