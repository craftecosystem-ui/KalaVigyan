BP.figure('fig-kite', function (fig, kit) {
  'use strict';
  var all = function (selector) { return Array.prototype.slice.call(fig.querySelectorAll(selector)); };
  var bar = fig.querySelector('.kt-go');
  var pull = bar.querySelector('input');
  var self = bar.querySelector('[data-pull]');
  var read = bar.querySelector('[data-read]');
  var tales = all('.kt-tales > li');
  var glass = all('.kt-glass');
  var kites = all('.kt-own');
  var sparks = all('.kt-spark');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-reduced-motion') === 'true';
  var timers = [];
  var running = 0;

  function tell(now) {
    timers.forEach(clearTimeout);
    timers = [];
    tales.forEach(function (tale, at) {
      if (now) tale.classList.add('is-told');
      else timers.push(setTimeout(function () { tale.classList.add('is-told'); }, 500 + at * 900));
    });
  }

  function draw(value) {
    var cut = value >= 100;
    var was = fig.classList.contains('is-cut');
    glass.forEach(function (line) { line.style.strokeDashoffset = String(value * 1.4); });
    kites.forEach(function (kite) { kite.style.transform = 'rotate(' + (Math.sin(value / 9) * 5).toFixed(1) + 'deg)'; });
    sparks.forEach(function (spark) { spark.style.opacity = cut || !value ? '' : String((0.35 + 0.65 * Math.abs(Math.sin(value / 4))).toFixed(2)); });
    fig.classList.toggle('is-cut', cut);
    pull.setAttribute('aria-valuetext', cut ? 'The Maharaja’s string is cut' : value + ' per cent drawn');
    if (cut && !was) {
      tell(still);
      kit.say('The Maharaja’s string is cut and his kite drifts away. Three tellings of it follow.');
    }
  }

  function stop() {
    if (running) cancelAnimationFrame(running);
    running = 0;
  }

  pull.addEventListener('input', function () { stop(); draw(Number(pull.value)); });
  self.addEventListener('click', function () {
    stop();
    if (still) {
      pull.value = '100';
      draw(100);
      return;
    }
    var start = 0;
    draw(0);
    running = requestAnimationFrame(function step(time) {
      if (!start) start = time;
      var value = Math.min(100, (time - start) / 28);
      pull.value = String(value);
      draw(value);
      running = value < 100 ? requestAnimationFrame(step) : 0;
    });
  });
  read.addEventListener('click', function () {
    stop();
    pull.value = '100';
    draw(100);
    tell(true);
  });

  fig.classList.add('is-fight');
  bar.hidden = false;
});
