BP.figure('fig-one-pot-grows', function (fig, kit) {
  'use strict';
  var LAST = 11;
  var stage = fig.querySelector('.gp-big');
  var steps = Array.prototype.slice.call(fig.querySelectorAll('[data-go]'));
  var names = steps.map(function (b) { return b.querySelector('.gp-n').textContent; });
  var next = fig.querySelector('[data-next]');
  var back = fig.querySelector('[data-back]');
  var play = fig.querySelector('[data-play]');
  var mine = fig.querySelector('[data-mine]:not(figure)');
  var rubs = Array.prototype.slice.call(fig.querySelectorAll('[data-rub]'));
  var whole = rubs[0].getAttribute('d');
  var needle = fig.querySelector('[data-needle]');
  var thumb = fig.querySelector('[data-thumb]');
  var lines = [];
  var rubbed = whole;
  var held = false;
  var last = null;
  var timer = 0;
  var at = LAST;
  fig.setAttribute('data-live', '');
  function f(n) { return n.toFixed(0); }
  function drawMine() {
    mine.setAttribute('d', lines.join('') || 'M0 0');
    if (fig.getAttribute('data-mine') !== 'vine') fig.setAttribute('data-mine', lines.length ? 'yes' : 'open');
  }
  function drawRub() { rubs.forEach(function (p) { p.setAttribute('d', rubbed || 'M0 0'); }); }
  function move(hand, x, y) { hand.setAttribute('transform', 'translate(' + f(x) + ' ' + f(y) + ')'); }
  function show(n, say) {
    var from = at;
    at = Math.max(1, Math.min(LAST, n));
    if (at < 8 && from >= 8) { lines = []; fig.setAttribute('data-mine', 'open'); drawMine(); }
    if (at < 8) rubbed = '';
    if (at === 8 && from !== 8 && !lines.length) { fig.setAttribute('data-mine', 'open'); drawMine(); }
    if (at > 8 && fig.getAttribute('data-mine') === 'open') fig.setAttribute('data-mine', 'vine');
    if (at === 10 && from < 10) { rubbed = ''; move(thumb, 452, 392); }
    if (at === 11 && !rubbed) rubbed = whole;
    drawRub();
    fig.setAttribute('data-step', at);
    steps.forEach(function (b, i) {
      b.setAttribute('aria-pressed', String(i + 1 === at));
      b.tabIndex = i + 1 === at ? 0 : -1;
    });
    back.disabled = at === 1;
    next.textContent = at === LAST ? 'Start from the pond' : 'Next: ' + names[at].toLowerCase();
    if (say) kit.say('Step ' + at + ' of ' + LAST + ': ' + names[at - 1] + '.');
  }
  function stop() {
    if (timer) window.clearInterval(timer);
    timer = 0;
    play.setAttribute('aria-pressed', 'false');
    play.textContent = 'Play all steps';
  }
  function point(event) {
    var box = stage.getBoundingClientRect();
    var k = Math.min(box.width, box.height) / 760;
    return [(event.clientX - box.left - (box.width - 760 * k) / 2) / k, (event.clientY - box.top - (box.height - 760 * k) / 2) / k];
  }
  function touch(p) {
    if (at === 8) {
      move(needle, p[0], p[1]);
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 2.5) return;
      if (!last) lines.push('M' + f(p[0]) + ' ' + f(p[1]) + 'h.1');
      else lines[lines.length - 1] += 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
      drawMine();
    } else {
      move(thumb, p[0], p[1]);
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 6) return;
      rubbed += last ? 'L' + f(p[0]) + ' ' + f(p[1]) : 'M' + f(p[0]) + ' ' + f(p[1]) + 'h.1';
      drawRub();
    }
    last = p;
  }
  stage.addEventListener('pointerdown', function (event) {
    if (event.button || (at !== 8 && at !== 10)) return;
    event.preventDefault();
    stop();
    held = true;
    last = null;
    if (stage.setPointerCapture) stage.setPointerCapture(event.pointerId);
    touch(point(event));
  });
  stage.addEventListener('pointermove', function (event) {
    if (at !== 8 && at !== 10) return;
    var p = point(event);
    if (held) touch(p);
    else if (event.pointerType === 'mouse') move(at === 8 ? needle : thumb, p[0], p[1]);
  });
  function lift(event) {
    if (!held) return;
    held = false;
    last = null;
    if (event.type !== 'pointerup') return;
    kit.say(at === 8 ? 'Your line is cut: pale clay shows in the groove. Go on to the fire when the band is ready.' : 'The paste is pressed into the lines the thumb has passed. Go on, and wash the pot.');
  }
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  steps.forEach(function (b, i) {
    b.addEventListener('click', function () { stop(); show(i + 1, true); });
    b.addEventListener('keydown', function (event) {
      var to = event.key === 'ArrowRight' ? i + 1 : event.key === 'ArrowLeft' ? i - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? LAST - 1 : -1;
      if (to < 0 || to >= LAST) return;
      event.preventDefault();
      stop();
      show(to + 1, true);
      steps[to].focus();
    });
  });
  next.addEventListener('click', function () { stop(); show(at === LAST ? 1 : at + 1, true); });
  back.addEventListener('click', function () { stop(); show(at - 1, true); });
  play.addEventListener('click', function () {
    if (timer) { stop(); return; }
    show(1, true);
    play.setAttribute('aria-pressed', 'true');
    play.textContent = 'Stop';
    timer = window.setInterval(function () {
      if (at === 8 && fig.getAttribute('data-mine') === 'open') { fig.setAttribute('data-mine', 'vine'); return; }
      if (at === 10 && !rubbed) { rubbed = whole; drawRub(); return; }
      show(at + 1, true);
      if (at === LAST) stop();
    }, kit.reduced() ? 5200 : 4200);
  });
  fig.querySelector('[data-vine]').addEventListener('click', function () {
    fig.setAttribute('data-mine', 'vine');
    kit.say('The vine of flowers and leaves is cut into the band. Your own lines can go on top.');
  });
  fig.querySelector('[data-undo]').addEventListener('click', function () {
    lines.pop();
    drawMine();
    kit.say(lines.length ? 'The last line is gone.' : 'None of your lines is on the pot now.');
  });
  fig.querySelector('[data-clean]').addEventListener('click', function () {
    lines = [];
    fig.setAttribute('data-mine', 'open');
    drawMine();
    kit.say('The band is clean between its two borders.');
  });
  fig.querySelector('[data-all]').addEventListener('click', function () {
    rubbed = whole;
    drawRub();
    kit.say('The paste lies over the whole pot, and in every line.');
  });
  show(LAST, false);
});
