BP.figure('fig-gold-last', function (fig, kit) {
  'use strict';
  var PATH = '/monographs/bidriware/drawings/';
  var PETALS = new Path2D('M40.0 27.9Q46.0 24.0 51.2 25.7Q53.4 28.2 51.4 30.0Q53.4 31.8 51.2 34.3Q46.0 36.0 40.0 32.1ZM39.1 34.2Q46.1 35.7 48.6 40.5Q48.4 43.9 45.7 43.7Q45.9 46.4 42.5 46.6Q37.7 44.1 36.2 37.1ZM34.1 38.0Q38.0 44.0 36.3 49.2Q33.8 51.4 32.0 49.4Q30.2 51.4 27.7 49.2Q26.0 44.0 29.9 38.0ZM27.8 37.1Q26.3 44.1 21.5 46.6Q18.1 46.4 18.3 43.7Q15.6 43.9 15.4 40.5Q17.9 35.7 24.9 34.2ZM24.0 32.1Q18.0 36.0 12.8 34.3Q10.6 31.8 12.6 30.0Q10.6 28.2 12.8 25.7Q18.0 24.0 24.0 27.9ZM24.9 25.8Q17.9 24.3 15.4 19.5Q15.6 16.1 18.3 16.3Q18.1 13.6 21.5 13.4Q26.3 15.9 27.8 22.9ZM29.9 22.0Q26.0 16.0 27.7 10.8Q30.2 8.6 32.0 10.6Q33.8 8.6 36.3 10.8Q38.0 16.0 34.1 22.0ZM36.2 22.9Q37.7 15.9 42.5 13.4Q45.9 13.6 45.7 16.3Q48.4 16.1 48.6 19.5Q46.1 24.3 39.1 25.8Z');
  var SIZE = 640, LEFT = 80, TOP = 40, SCALE = SIZE / 56, FLOOR = 862;
  var SAID = [
    'Both flowers are cut into the metal.',
    'On the left silver and gold go in together. On the right only the silver goes in, and the heart is left empty.',
    'Buffing. On the left the soft gold is shaken out and lies at the foot; on the right there was none to lose.',
    'The bath turns both grounds black.',
    'On the right the gold goes in last, and stays. On the left there is a hole.'
  ];
  var SPAN = [500, 1100, 3000, 1500, 1200];
  var sheets = Array.prototype.slice.call(fig.querySelectorAll('canvas'));
  var panel = fig.querySelector('.gl-ctl');
  var steps = Array.prototype.slice.call(fig.querySelectorAll('[data-n]'));
  var runner = fig.querySelector('[data-run]');
  if (sheets.length !== 2 || !panel || !runner) return;
  var ink = getComputedStyle(fig);
  function token(name) { return ink.getPropertyValue(name).trim(); }
  var DARK = token('--dye-bidri-black'), LIGHT = token('--photo-ink-1'), GOLD = token('--dye-bdr-gold'), BRASS = token('--dye-bdr-brass'), CARD = token('--dye-bdr-card'), LEAD = token('--dye-bdr-lead'), WOOD = token('--dye-bdr-earth');
  var art = {}, step = 4, frame = 0, timer = 0;
  function clamp(value) { return Math.max(0, Math.min(1, value)); }
  function layer(make) {
    var leaf = document.createElement('canvas'), pen;
    leaf.width = SIZE; leaf.height = SIZE; pen = leaf.getContext('2d');
    pen.scale(SCALE, SCALE); pen.translate(-4, -2); make(pen);
    return leaf;
  }
  function sunk(pen, shape) {
    var deep;
    pen.save(); pen.fillStyle = LEAD; pen.fill(shape); pen.clip(shape); pen.strokeStyle = DARK; pen.lineJoin = 'round'; pen.globalAlpha = 0.16;
    for (deep = 6; deep > 0; deep -= 1) { pen.lineWidth = deep * 0.55; pen.stroke(shape); }
    pen.globalAlpha = 0.8; pen.lineWidth = 0.5; pen.stroke(shape); pen.restore();
  }
  function heart(x, y) { var shape = new Path2D(); shape.arc(x, y, 5.4, 0, 7); return shape; }
  function metal(pen, x, y, reach) {
    pen.save(); pen.shadowColor = DARK; pen.shadowBlur = 14; pen.shadowOffsetY = 6;
    var shine = pen.createRadialGradient(x - reach * 0.35, y - reach * 0.4, reach * 0.08, x, y, reach);
    shine.addColorStop(0, LIGHT); shine.addColorStop(0.28, GOLD); shine.addColorStop(1, BRASS);
    pen.fillStyle = shine; pen.beginPath(); pen.arc(x, y, reach, 0, 7); pen.fill(); pen.restore();
  }
  function wheel(pen, x, turn) {
    pen.save(); pen.translate(x, 360); pen.shadowColor = DARK; pen.shadowBlur = 30; pen.shadowOffsetX = 12; pen.fillStyle = CARD; pen.beginPath(); pen.arc(0, 0, 205, 0, 7); pen.fill();
    pen.shadowColor = 'transparent'; pen.rotate(turn); pen.strokeStyle = LEAD; pen.globalAlpha = 0.5; pen.lineWidth = 3;
    for (var i = 0; i < 72; i += 1) { pen.rotate(Math.PI / 36); pen.beginPath(); pen.moveTo(52, 0); pen.quadraticCurveTo(130, 18, 200 - (i % 3) * 5, 0); pen.stroke(); }
    pen.globalAlpha = 1; pen.fillStyle = LEAD; pen.beginPath(); pen.arc(0, 0, 50, 0, 7); pen.fill(); pen.fillStyle = DARK; pen.beginPath(); pen.arc(0, 0, 18, 0, 7); pen.fill(); pen.restore();
  }
  function paint(sheet, late, at) {
    var pen = sheet.getContext('2d');
    var set = step > 1 ? 1 : step === 1 ? at : 0;
    var dark = step > 3 ? 1 : step === 3 ? at : 0;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = CARD; pen.fillRect(0, 0, 800, 900);
    pen.fillStyle = WOOD; pen.fillRect(0, FLOOR, 800, 40);
    pen.save(); pen.shadowColor = DARK; pen.shadowBlur = 26; pen.shadowOffsetY = 14; pen.drawImage(art.pale, LEFT, TOP, SIZE, SIZE); pen.restore();
    if (dark) { pen.save(); pen.beginPath(); pen.rect(LEFT, TOP + SIZE * (1 - dark), SIZE, SIZE * dark); pen.clip(); pen.drawImage(art.black, LEFT, TOP, SIZE, SIZE); pen.restore(); }
    pen.drawImage(art.cuts, LEFT, TOP);
    if (set) { pen.save(); pen.globalAlpha = clamp(set * 1.6); pen.shadowColor = DARK; pen.shadowBlur = 7; pen.shadowOffsetY = 3; pen.drawImage(art.petals, LEFT, TOP); pen.restore(); }
    var x = LEFT + 28 * SCALE, y = TOP + 28 * SCALE, reach = 5.4 * SCALE;
    if (!late) {
      if (step === 1) { pen.globalAlpha = clamp(at * 2 - 0.6); metal(pen, x, y, reach); pen.globalAlpha = 1; }
      if (step === 2) {
        var fall = clamp((at - 0.42) / 0.33), roll = clamp((at - 0.75) / 0.25);
        metal(pen, x + fall * 50 + (1 - Math.pow(1 - roll, 2)) * 120, y + fall * fall * (FLOOR - reach * 0.86 - y), reach * (1 - fall * 0.1));
      }
      if (step > 2) metal(pen, x + 170, FLOOR - reach * 0.86, reach * 0.9);
    } else if (step === 4) { pen.globalAlpha = clamp(at * 1.5); metal(pen, x, y - (1 - clamp(at * 1.5)) * 70, reach); pen.globalAlpha = 1; }
    if (step === 2 && at < 1) wheel(pen, -230 + at * 1260, at * 60);
  }
  function draw(at) { paint(sheets[0], false, at); paint(sheets[1], true, at); }
  function stop() { cancelAnimationFrame(frame); clearTimeout(timer); frame = 0; timer = 0; runner.textContent = 'Run both'; }
  function mark() { steps.forEach(function (one, index) { one.setAttribute('aria-pressed', String(index === step)); }); }
  function go(index, then) {
    var from = 0;
    step = index; mark(); kit.say(SAID[step]);
    if (kit.reduced()) { draw(1); if (then) timer = setTimeout(then, 1600); return; }
    (function tick(now) {
      if (!from && now) from = now;
      var at = now ? Math.min(1, (now - from) / SPAN[step]) : 0;
      draw(at);
      if (at < 1) frame = requestAnimationFrame(tick);
      else { frame = 0; if (then) timer = setTimeout(then, 900); }
    }(0));
  }
  function chain() { if (step < 4) go(step + 1, chain); else stop(); }
  steps.forEach(function (one, index) { one.addEventListener('click', function () { stop(); go(index); }); });
  runner.addEventListener('click', function () { var on = Boolean(frame || timer); stop(); if (on) return; runner.textContent = 'Stop'; go(0, chain); });
  function load(name, file) { return new Promise(function (done, failed) { var one = new Image(); one.onload = function () { art[name] = one; done(); }; one.onerror = failed; one.src = PATH + file; }); }
  Promise.all([load('pale', 'tile-smoothed-900.webp'), load('black', 'tile-black-900.webp'), load('silver', 'silver-polished-900.webp')]).then(function () {
    art.cuts = layer(function (pen) { sunk(pen, PETALS); sunk(pen, heart(32, 30)); });
    art.petals = layer(function (pen) {
      pen.save(); pen.fillStyle = LIGHT; pen.fill(PETALS); pen.clip(PETALS); pen.drawImage(art.silver, 4, 2, 56, 56); pen.restore();
      pen.strokeStyle = DARK; pen.globalAlpha = 0.55; pen.lineWidth = 0.35; pen.stroke(PETALS);
    });
    draw(1); mark();
    sheets.forEach(function (one, index) { one.hidden = false; one.setAttribute('aria-label', index ? 'A silver flower on black metal, with a gold heart.' : 'The same flower with a hole for a heart. The gold lies at the foot of the plate.'); var still = one.parentNode.querySelector('svg'); still.setAttribute('hidden', ''); still.style.display = 'none'; });
    panel.hidden = false;
  }).catch(function (error) { console.error('KalaVigyan figure fig-gold-last', error); });
});
