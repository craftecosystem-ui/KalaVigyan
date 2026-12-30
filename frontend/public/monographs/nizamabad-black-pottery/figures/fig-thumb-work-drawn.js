BP.figure('fig-thumb-work-drawn', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('[data-stage]');
  var rubbed = fig.querySelector('[data-rubbed]');
  var paste = fig.querySelector('[data-paste]');
  var thumb = fig.querySelector('[data-thumb]');
  var spots = rubbed.getAttribute('d');
  var last = null;
  var pressed = false;
  var frame = 0;
  function draw() {
    rubbed.setAttribute('d', spots || 'M0 0h0');
    paste.setAttribute('d', spots || 'M0 0h0');
  }
  function put(x, y) {
    thumb.setAttribute('transform', 'translate(' + (x + 34).toFixed(0) + ' ' + (y - 56).toFixed(0) + ') rotate(90) scale(0.62)');
  }
  function rub(x, y) {
    put(x, y);
    if (fig.hasAttribute('data-washed')) fig.removeAttribute('data-washed');
    if (last && Math.hypot(x - last[0], y - last[1]) < 6) return;
    spots += last ? 'L' + x.toFixed(0) + ' ' + y.toFixed(0) : 'M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'h0';
    last = [x, y];
    draw();
  }
  function stop() { if (frame) window.cancelAnimationFrame(frame); frame = 0; }
  function at(event) {
    var box = stage.getBoundingClientRect();
    return [(event.clientX - box.left) * 1000 / box.width, (event.clientY - box.top) * 640 / box.height];
  }
  stage.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    stop();
    pressed = true;
    last = null;
    if (stage.setPointerCapture) stage.setPointerCapture(event.pointerId);
    rub.apply(null, at(event));
  });
  stage.addEventListener('pointermove', function (event) {
    var p = at(event);
    if (pressed) rub(p[0], p[1]);
    else if (event.pointerType === 'mouse' && !frame) put(p[0], p[1]);
  });
  function lift(event) {
    if (!pressed) return;
    pressed = false;
    last = null;
    if (event.type === 'pointerup') kit.say('The paste lies over everything the thumb has passed, and stays pressed in the lines.');
  }
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  function whole() {
    stop();
    spots = '';
    for (var y = 84; y < 640; y += 34) spots += 'M40 ' + y + 'L975 ' + y;
    last = null;
    draw();
    put(900, 300);
    kit.say('The thumb has passed over the whole band: paste over all, and silver in every line.');
  }
  fig.querySelector('[data-replay]').addEventListener('click', function () {
    fig.removeAttribute('data-washed');
    stop();
    if (kit.reduced()) { whole(); return; }
    var began = null;
    last = null;
    function step(now) {
      if (began === null) began = now;
      var t = (now - began) / 3600;
      if (t >= 1) { whole(); return; }
      var row = t * 11;
      var side = row % 1;
      rub(60 + 880 * (Math.floor(row) % 2 ? 1 - side : side), 100 + row * 48);
      frame = window.requestAnimationFrame(step);
    }
    frame = window.requestAnimationFrame(step);
  });
  fig.querySelector('[data-wash]').addEventListener('click', function () {
    stop();
    fig.setAttribute('data-washed', '');
    kit.say(spots ? 'Washed: the paste is gone from the skin, and a line of silver stays wherever it was pressed in.' : 'Washed, but nothing was rubbed in: the lines stay empty.');
  });
  fig.querySelector('[data-again]').addEventListener('click', function () {
    stop();
    spots = '';
    last = null;
    fig.removeAttribute('data-washed');
    draw();
    put(120, 320);
    kit.say('A pot out of the fire, black all over, its lines empty.');
  });
});
