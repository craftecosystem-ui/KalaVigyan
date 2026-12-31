BP.figure('fig-whiten', function (fig, kit) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var svg = fig.querySelector('[data-cloth]');
  var white = fig.querySelector('[data-white]');
  var hand = fig.querySelector('[data-hand] .wp');
  var fall = fig.querySelector('[data-fall]');
  var day = fig.querySelector('[data-day]');
  var COLS = 29;
  var ROWS = 11;
  var REACH = 56;
  var wet = {};
  var line = null;
  var points = [];
  var last = null;
  var frame = 0;
  var said = '';

  function stand(x) {
    var box = svg.getBoundingClientRect();
    var win = svg.parentNode.getBoundingClientRect();
    var from = (win.left - box.left) * 1200 / box.width;
    var to = (win.right - box.left) * 1200 / box.width;
    hand.setAttribute('transform', 'translate(' + Math.max(220, from + 170, Math.min(1140, to - 60, x)).toFixed(0) + ' 0)');
  }

  function drops(x, y) {
    fall.replaceChildren();
    [[-26, -20], [-8, -34], [14, -18], [30, -30], [2, -6], [-18, 6], [22, 4]].forEach(function (at) {
      var drop = document.createElementNS(NS, 'ellipse');
      drop.setAttribute('class', 'wh-fall');
      drop.setAttribute('cx', x + at[0]);
      drop.setAttribute('cy', y + at[1]);
      drop.setAttribute('rx', 2.6);
      drop.setAttribute('ry', 5);
      fall.appendChild(drop);
    });
  }

  function count() {
    var part = Object.keys(wet).length / (COLS * ROWS);
    var word = part === 0 ? 'Out of the red bath' : part > 0.9 ? 'Day 8 to 10' : 'Day ' + Math.max(1, Math.ceil(part * 8));
    if (word === said) return;
    said = word;
    day.textContent = word;
    if (part > 0.9) kit.say('The ground is white. The red and the black have not moved.');
  }

  function begin(x, y) {
    points = [x + ' ' + y];
    line = document.createElementNS(NS, 'path');
    line.setAttribute('class', 'wh-line');
    white.appendChild(line);
  }

  function sprinkle(x, y) {
    y = Math.max(200, Math.min(640, y));
    if (!line || points.length > 160) begin(x, y);
    points.push(x.toFixed(0) + ' ' + y.toFixed(0));
    line.setAttribute('d', 'M' + points.join('L'));
    for (var c = 0; c < COLS; c += 1) {
      for (var r = 0; r < ROWS; r += 1) {
        if (Math.hypot(20 + (c + 0.5) * 40 - x, 200 + (r + 0.5) * 40 - y) < REACH) wet[c + '-' + r] = 1;
      }
    }
    stand(x);
    drops(x, y);
    count();
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    wet = {};
    line = null;
    last = null;
    white.replaceChildren();
    fall.replaceChildren();
    hand.setAttribute('transform', 'translate(470 0)');
    count();
  }

  function where(event) {
    var box = svg.getBoundingClientRect();
    return [(event.clientX - box.left) * 1200 / box.width, (event.clientY - box.top) * 1200 / box.width];
  }

  function first() {
    if (fig.hasAttribute('data-begun')) return;
    fig.setAttribute('data-begun', '');
    clear();
  }

  svg.addEventListener('pointermove', function (event) {
    if (frame) return;
    var at = where(event);
    if (at[1] < 190) { last = null; return; }
    if (last && Math.hypot(at[0] - last[0], at[1] - last[1]) < 14) return;
    first();
    if (!last) line = null;
    last = at;
    sprinkle(at[0], at[1]);
  });
  svg.addEventListener('pointerdown', function (event) {
    if (frame) return;
    var at = where(event);
    if (at[1] < 190) return;
    first();
    line = null;
    last = at;
    sprinkle(at[0], at[1]);
  });
  svg.addEventListener('pointerleave', function () { last = null; line = null; fall.replaceChildren(); });

  fig.querySelector('[data-sprinkle]').addEventListener('click', function () {
    first();
    clear();
    if (kit.reduced()) {
      for (var row = 230; row <= 640; row += 80) { line = null; for (var x = 20; x <= 1180; x += 40) sprinkle(x, row); }
      fall.replaceChildren();
      return;
    }
    var start = 0;
    var rows = [240, 330, 420, 510, 600];
    function step(time) {
      if (!start) start = time;
      var t = Math.min(1, (time - start) / 7000);
      var along = t * rows.length;
      var n = Math.min(rows.length - 1, Math.floor(along));
      var part = Math.min(1, along - n);
      sprinkle(n % 2 ? 1180 - part * 1160 : 20 + part * 1160, rows[n]);
      if (t < 1) { frame = requestAnimationFrame(step); return; }
      frame = 0;
      fall.replaceChildren();
    }
    frame = requestAnimationFrame(step);
  });
  fig.querySelector('[data-again]').addEventListener('click', function () {
    fig.setAttribute('data-begun', '');
    clear();
    kit.say('The cloth as it leaves the red bath, its ground dull yellow.');
  });
  fig.querySelector('[data-controls]').hidden = false;
});
