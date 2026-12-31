BP.figure('fig-dark', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('[data-stage]');
  if (!stage) return;
  var MID = -110;
  var HALF = 121.6;
  var WIDE = 7;
  var STARTS = [[8, -3], [-9, 2.5], [-7, -2], [10, 3.5], [9, 2], [-10, -3]];
  var high = fig.querySelector('#fig-dark-h');
  var lean = fig.querySelector('#fig-dark-l');
  var go = fig.querySelector('[data-act="go"]');
  var told = fig.querySelector('.dk-say');
  var drill = fig.querySelector('.dr');
  var bow = fig.querySelector('.bw');
  var bores = fig.querySelectorAll('.bo');
  var state = 'first';
  var tries = 0;
  var one = null;
  var running = 0;
  function put(tip) {
    var angle = Number(lean.value);
    var slope = Math.tan(angle * Math.PI / 180);
    var y = -Number(high.value) + slope * (MID + HALF - tip);
    drill.setAttribute('transform', 'translate(' + tip.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (-angle) + ')');
  }
  function rest() { put(MID + HALF + 5); }
  function start() {
    var from = STARTS[tries % STARTS.length];
    tries += 1;
    high.value = from[0];
    lean.value = from[1];
    rest();
  }
  function free(on) {
    high.disabled = !on;
    lean.disabled = !on;
    go.disabled = !on;
  }
  function tell(text) { told.textContent = text; kit.say(text); }
  function hole(side, aim, to) {
    var y0 = -aim.high;
    var y1 = y0 + Math.tan(aim.lean * Math.PI / 180) * (HALF - to);
    var x0 = MID + side * HALF;
    var x1 = MID + side * to;
    var h = WIDE / 2;
    return 'M' + [[x0, y0 - h], [x1, y1 - h], [x1, y1 + h], [x0, y0 + h]].map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
  }
  function bore(done) {
    var from = MID + HALF + 5;
    var to = MID - 5;
    var began = 0;
    free(false);
    if (kit.reduced()) { put(to); done(); return; }
    function step(now) {
      if (!began) began = now;
      var part = Math.min(1, (now - began) / 2200);
      put(from + (to - from) * part);
      bow.setAttribute('transform', 'translate(0 ' + (Math.sin(part * Math.PI * 10) * 24).toFixed(1) + ')');
      if (part < 1) running = window.requestAnimationFrame(step);
      else { bow.removeAttribute('transform'); done(); }
    }
    running = window.requestAnimationFrame(step);
  }
  function verdict(two) {
    var middle = function (aim) { return -aim.high + Math.tan(aim.lean * Math.PI / 180) * HALF; };
    var gap = Math.abs(middle(one) - middle(two));
    var most = Math.max(Math.abs(one.lean), Math.abs(two.lean));
    if (gap >= WIDE) return 'They miss. The two holes pass each other in the stone, and no thread will go through.';
    if (gap >= 2.5) return 'They meet with a step, like bead B below. A thread goes through; the hole is not straight.';
    if (most > 1.5) return 'They meet, but one of them leans, like bead C below.';
    return 'They meet, like bead A below: two holes that look like one.';
  }
  function read() { return { high: Number(high.value), lean: Number(lean.value) }; }
  high.addEventListener('input', rest);
  lean.addEventListener('input', rest);
  go.addEventListener('click', function () {
    var had = document.activeElement === go;
    if (state === 'first') {
      one = read();
      bore(function () {
        state = 'turn';
        free(true);
        high.disabled = lean.disabled = true;
        go.textContent = 'Turn the bead over';
        if (had) go.focus();
        tell('The drill has gone past the middle. From outside nothing shows.');
      });
    } else if (state === 'turn') {
      state = 'second';
      stage.classList.add('turned');
      free(true);
      start();
      go.textContent = 'Bore from the other end';
      tell('The first hole is now on the far side. Aim again, to meet it.');
    } else if (state === 'second') {
      var two = read();
      bore(function () {
        state = 'done';
        bores[0].setAttribute('d', hole(-1, one, -5));
        bores[1].setAttribute('d', hole(1, two, 0));
        rest();
        stage.setAttribute('data-at', 'seen');
        free(true);
        high.disabled = lean.disabled = true;
        go.textContent = 'Take another bead';
        if (had) go.focus();
        tell(verdict(two));
      });
    } else {
      state = 'first';
      stage.setAttribute('data-at', 'dark');
      stage.classList.remove('turned');
      free(true);
      start();
      go.textContent = 'Bore from this end';
      tell('A new bead, opaque again. Set the drill on the middle of its end, and straight.');
    }
  });
  fig.querySelector('.dk-ctl').hidden = false;
  stage.setAttribute('data-at', 'dark');
  start();
});
