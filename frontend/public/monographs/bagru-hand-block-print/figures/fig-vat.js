BP.figure('fig-vat', function (fig, kit) {
  'use strict';
  var range = fig.querySelector('[data-r]');
  var cloth = fig.querySelector('[data-cloth]');
  var rope = fig.querySelector('[data-rope]');
  var tone = fig.querySelector('[data-tone]');
  var was = 'under';
  fig.querySelector('[data-l]').hidden = false;
  range.addEventListener('input', function () {
    var at = Number(range.value);
    var down = Math.round(-144 + at * 4.6);
    cloth.setAttribute('transform', 'translate(0 ' + down + ')');
    rope.setAttribute('d', 'M132 6V' + (170 + down));
    var state = at > 34 ? 'under' : at < 6 ? 'air' : 'way';
    tone.style.fill = state === 'air' ? 'var(--dye-bgr-blue-2)' : '';
    if (state === was) return;
    was = state;
    kit.say(state === 'under' ? 'Under the dye.' : state === 'air' ? 'Lifted into the air: the blue comes.' : 'On the way.');
  });
});
