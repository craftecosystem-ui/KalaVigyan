BP.figure('fig-ppl-rides', function (fig, kit) {
  'use strict';
  var range = fig.querySelector('.rd-do input'), way = fig.querySelector('.rd-done'), at = fig.querySelector('.rd-at'), head = fig.querySelector('.rd-head'), km = fig.querySelector('[data-km]'), all = way.getTotalLength(), told = -1;
  function draw(speak) {
    var t = Number(range.value) / 120, p = way.getPointAtLength(all * t), rides = Math.floor(t * 6 + 0.001);
    way.style.strokeDasharray = (all * t).toFixed(1) + ' ' + (all + 20);
    way.style.visibility = t ? 'visible' : 'hidden';
    at.setAttribute('cx', p.x.toFixed(1));
    at.setAttribute('cy', p.y.toFixed(1));
    km.textContent = Math.round(t * 54);
    head.setAttribute('data-s', rides >= 6 ? 'face' : rides >= 4 ? 'rough' : rides >= 1 ? 'planes' : 'dug');
    range.setAttribute('aria-valuetext', rides + ' of six rides, about ' + Math.round(t * 54) + ' kilometres');
    if (speak && rides !== told) kit.say(rides >= 6 ? 'Six rides, nearly 54 km: the head is finished.' : rides + ' of six rides.');
    told = rides;
  }
  range.addEventListener('input', function () { draw(true); });
  fig.querySelector('.rd-do').hidden = false;
  range.value = '0';
  draw(false);
});
