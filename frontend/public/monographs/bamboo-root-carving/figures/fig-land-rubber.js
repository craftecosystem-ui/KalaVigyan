BP.figure('fig-land-rubber', function (fig, kit) {
  'use strict';
  var YEARS = [['1963-64', 8], ['1972-73', 103], ['1980-81', 2746], ['1990-91', 17320], ['2000-01', 26495], ['2010-11', 53669], ['2015-16', 74335], ['March 2023', 97171.93]], STATE = 1049100;
  var live = fig.querySelector('.rb-live'), range = live.querySelector('input'), rub = live.querySelector('[data-rub]'), dot = live.querySelector('[data-dot]'), c = rub.getAttribute('data-c').split(' '), now = 97171.93, turning = 0;
  function put(ha) {
    now = ha;
    rub.setAttribute('transform', 'translate(' + c[0] + ' ' + c[1] + ') scale(' + Math.sqrt(ha / STATE).toFixed(5) + ') translate(' + -c[0] + ' ' + -c[1] + ')');
    dot.style.display = ha < 1000 ? '' : 'none';
  }
  function text(at) {
    var year = YEARS[at], of = year[1] / STATE * 1000, words = of < 1 ? 'Of every 1,000 ha of Tripura, less than one.' : 'Of every 1,000 ha of Tripura, ' + Math.round(of) + '.';
    live.querySelector('[data-year]').textContent = year[0];
    live.querySelector('[data-ha]').textContent = Math.round(year[1]).toLocaleString('en-IN');
    live.querySelector('[data-of]').textContent = words;
    range.setAttribute('aria-valuetext', year[0] + ': ' + Math.round(year[1]).toLocaleString('en-IN') + ' hectares');
  }
  function go(at) {
    var from = now, to = YEARS[at][1], start = 0;
    cancelAnimationFrame(turning);
    text(at);
    if (kit.reduced()) { put(to); return; }
    turning = requestAnimationFrame(function frame(t) {
      if (!start) start = t;
      var q = Math.min(1, (t - start) / 450);
      put(from + (to - from) * (1 - Math.pow(1 - q, 3)));
      if (q < 1) turning = requestAnimationFrame(frame);
    });
  }
  range.addEventListener('input', function () { go(Number(range.value)); });
  range.value = '7';
  text(7);
  put(now);
  live.hidden = false;
});
