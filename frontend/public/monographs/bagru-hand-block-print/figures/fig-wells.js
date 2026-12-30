BP.figure('fig-wells', function (fig) {
  'use strict';
  var WATER = [20, 0, 112.5], WHERE = [91, 171, 271], NAME = ['well 1', 'well 2', 'well 3'];
  var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
  var range = one('range'), pails = fig.querySelectorAll('[data-pail]');
  function join(list) { return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]; }
  function draw() {
    var deep = Number(range.value), wet = [], dry = [];
    WATER.forEach(function (at, i) {
      var got = at && deep >= at, y = 34 + (got ? at : deep) * 0.6 + (got ? -3 : 0), top = Math.max(y, 36);
      if (!got) top = Math.min(top, 34 + 500 * 0.6 - 17);
      (got ? wet : dry).push(NAME[i]);
      pails[i].querySelector('[data-rope]').setAttribute('d', 'M' + WHERE[i] + ' 30V' + top.toFixed(1));
      pails[i].querySelector('[data-can]').setAttribute('transform', 'translate(' + WHERE[i] + ' ' + top.toFixed(1) + ')');
      pails[i].querySelector('[data-wet]').style.opacity = got ? 1 : 0;
    });
    one('deep').textContent = deep + ' feet';
    range.setAttribute('aria-valuetext', deep + ' feet');
    one('said').textContent = !deep ? 'All three buckets are at the top.' : (wet.length ? 'Water in ' + join(wet) + '. ' : 'No water yet. ') + (deep >= 500 ? 'Well 2 is dry to the bottom.' : wet.length ? 'Still dry: ' + join(dry) + '.' : '');
  }
  range.addEventListener('input', draw);
  one('tools').hidden = false;
  fig.querySelector('.x-g').classList.add('is-live');
  draw();
});
