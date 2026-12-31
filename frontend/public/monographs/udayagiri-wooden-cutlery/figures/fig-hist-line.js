BP.figure('fig-hist-line', function (fig, kit) {
  'use strict';
  var row = fig.querySelector('.hf-ctl'), keys = Array.prototype.slice.call(row.querySelectorAll('button')), says = fig.querySelectorAll('.hf-says li');
  var fills = Array.prototype.map.call(fig.querySelectorAll('.hf-many'), function (svg) { return { rect: svg.querySelector('.hf-fill'), per: Number(svg.getAttribute('data-per')) }; });
  var now = 400, run = 0, begun = false;

  function width(count) { fills.forEach(function (one) { one.rect.setAttribute('width', Math.floor(count * one.per / 12) * 12); }); }
  function fill(count) {
    var from = begun ? now : 0, start = 0, long = 300 + Math.abs(count - from) * 5;
    begun = true; now = count;
    cancelAnimationFrame(run);
    keys.forEach(function (key) { key.setAttribute('aria-pressed', String(Number(key.dataset.n) === count)); });
    Array.prototype.forEach.call(says, function (one) { one.classList.toggle('now', Number(one.dataset.n) === count); });
    if (kit.reduced()) return width(count);
    run = requestAnimationFrame(function step(time) {
      start = start || time;
      var part = Math.min(1, (time - start) / long);
      width(from + (count - from) * part);
      if (part < 1) run = requestAnimationFrame(step);
    });
  }
  keys.forEach(function (key) { key.addEventListener('click', function () { fill(Number(key.dataset.n)); kit.say(says[keys.indexOf(key)].textContent.replace(/\s+/g, ' ').trim()); }); });
  row.hidden = false;
  kit.seen(function (on) { if (on && !begun) fill(90); });
});
