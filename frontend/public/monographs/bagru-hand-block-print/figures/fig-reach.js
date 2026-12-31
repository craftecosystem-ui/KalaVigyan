BP.figure('fig-reach', function (fig, kit) {
  'use strict';
  var UPPER = 28, FORE = 24.5, SCALE = 1.378, HIP = [44, 129.7], SHOULDER = [6, -43];
  var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
  var row = one('row'), range = one('range'), man = one('man'), block = one('b'), top = one('top');
  var arms = [[one('u1'), one('f1')], [one('u2'), one('f2')]];
  var turned = function (deg) { var a = deg * Math.PI / 180; return [HIP[0] + SHOULDER[0] * Math.cos(a) - SHOULDER[1] * Math.sin(a), HIP[1] + SHOULDER[0] * Math.sin(a) + SHOULDER[1] * Math.cos(a)]; };
  function place(part, x, y, deg) { part.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + deg.toFixed(1) + ')'); }
  function reach(arm, from, x, y) {
    var far = Math.min(Math.hypot(x - from[0], y - from[1]), (UPPER + FORE) * 0.995), way = Math.atan2(y - from[1], x - from[0]);
    var bend = way + Math.acos(Math.max(-1, Math.min(1, (UPPER * UPPER + far * far - FORE * FORE) / (2 * UPPER * far))));
    var elbow = [from[0] + UPPER * Math.cos(bend), from[1] + UPPER * Math.sin(bend)];
    var hand = [from[0] + far * Math.cos(way), from[1] + far * Math.sin(way)];
    place(arm[0], from[0], from[1], bend * 180 / Math.PI);
    place(arm[1], elbow[0], elbow[1], Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]) * 180 / Math.PI);
  }
  function stand(feet) {
    var other = feet > 2.5, px = 80 + feet * 42, x = (other ? 370 - px : px) / SCALE, y = 153 / SCALE, lean = 0, shoulder = turned(0);
    while (lean < 80 && Math.hypot(x - 9 - shoulder[0], y - 15 - shoulder[1]) > (UPPER + FORE) * 0.985) { lean += 1; shoulder = turned(lean); }
    man.setAttribute('transform', (other ? 'translate(370 0) scale(-1 1) ' : '') + 'scale(' + SCALE + ')');
    place(top, HIP[0], HIP[1], lean);
    block.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
    reach(arms[0], shoulder, x - 9, y - 15);
    reach(arms[1], shoulder, x - 20, y - 6);
  }
  row.hidden = false;
  range.addEventListener('input', function () {
    var feet = Number(range.value) / 10;
    var says = feet.toFixed(1) + ' feet from the near edge';
    stand(feet);
    range.setAttribute('aria-valuetext', says);
    kit.say(says + (feet > 2.5 ? ': nearer from the other side.' : '.'));
  });
});
