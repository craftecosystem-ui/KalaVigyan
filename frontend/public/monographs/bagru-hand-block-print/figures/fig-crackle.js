BP.figure('fig-crackle', function (fig, kit) {
  'use strict';
  var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
  var near = one('near'), far = one('far'), range = one('r'), vat = one('vat'), run = one('run'), mud = one('mud'), left = one('left'), right = one('right');
  var steps = Array.prototype.slice.call(fig.querySelectorAll('ol.ck > li')), threads = Array.prototype.slice.call(fig.querySelectorAll('.ck-x'));
  var SAY = ['The mud dries, and splits.', 'The vat stands over it, and the blue runs down the crack to two threads.', 'The mud is washed off. The line stays.'], told = -1;
  function part(x, a, b) { return Math.max(0, Math.min(1, (x - a) / (b - a))); }
  function draw(quiet) {
    var x = Number(range.value), open = 11 * part(x, 4, 28), dip = part(x, 34, 48), down = part(x, 48, 64), off = part(x, 74, 98);
    left.setAttribute('transform', 'translate(' + -open.toFixed(1) + ' 0)');
    right.setAttribute('transform', 'translate(' + open.toFixed(1) + ' 0)');
    var lift = part(x, 66, 74);
    vat.setAttribute('transform', 'translate(0 ' + (-130 * (1 - dip) - 130 * lift).toFixed(1) + ')');
    run.setAttribute('d', 'M828 118H862V' + (118 + 120 * down).toFixed(1) + 'H828Z');
    run.style.opacity = down > 0 ? 1 - off : 0;
    mud.style.opacity = 1 - off;
    mud.setAttribute('transform', 'translate(0 ' + (-40 * off).toFixed(1) + ')');
    threads.forEach(function (thread) { thread.style.fillOpacity = part(x, 60, 68); });
    var n = x < 34 ? 0 : x < 74 ? 1 : 2;
    steps.forEach(function (step, i) { step.classList.toggle('is-on', i === n); });
    range.setAttribute('aria-valuetext', SAY[n]);
    if (!quiet && n !== told) kit.say(SAY[n]);
    told = n;
  }
  range.addEventListener('input', function () { draw(false); });
  far.addEventListener('click', function () {
    var on = near.classList.toggle('is-far');
    far.textContent = on ? 'Back to the crack' : 'See the whole cloth';
    kit.say(on ? 'More of the lotus cloth.' : 'Close on one crack.');
  });
  Array.prototype.forEach.call(fig.querySelectorAll('[data-live]'), function (el) { el.hidden = false; });
  range.value = 12;
  draw(true);
});
