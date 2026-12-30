BP.figure('fig-vat', function (fig, kit) {
  'use strict';
  var range = fig.querySelector('[data-r]');
  var cloth = fig.querySelector('[data-cloth]');
  var tone = fig.querySelector('[data-tone]');
  var was = 'under';
  fig.querySelector('[data-l]').hidden = false;
  range.addEventListener('input', function () {
    var at = Number(range.value);
    cloth.setAttribute('transform', 'translate(0 ' + Math.round(-160 + at * 4.76) + ')');
    var state = at > 28 ? 'under' : at < 8 ? 'air' : 'way';
    tone.style.fill = state === 'air' ? 'var(--dye-bgr-blue-2)' : '';
    if (state === was) return;
    was = state;
    kit.say(state === 'under' ? 'Under the dye.' : state === 'air' ? 'Lifted into the air: the blue comes.' : 'On the way.');
  });
});
