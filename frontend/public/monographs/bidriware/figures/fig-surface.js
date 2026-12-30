BP.figure('fig-surface', function (fig, kit) {
  'use strict';
  var PATH = '/monographs/bidriware/drawings/';
  var WIDE = 1600, HIGH = 670, FACE = 250, STEP = 32;
  var SUNK = [59, 58, 63, 71, 82, 84, 83, 91, 95, 93, 98, 114, 124, 113, 91, 73, 79, 101, 108, 116, 129, 128, 122, 126, 127, 127, 123, 120, 112, 93, 80, 84, 90, 85, 84, 85, 85, 90, 94, 87, 84, 94, 119, 123, 106, 96, 100, 114, 121, 113, 101];
  var SAID = ['Before the bath the face is flat and polished.', 'Zinc is leaving. The ground between the branches sinks.', 'The copper-rich branches stand bare, and the voltage holds steady.', 'Broken line, because this is a suggestion: the bare copper turns to oxide.'];
  var stage = fig.querySelector('.sf-stage'), canvas = fig.querySelector('canvas'), range = fig.querySelector('input'), panel = fig.querySelector('.sf-ctl');
  var then = fig.querySelector('[data-a="then"]'), run = fig.querySelector('[data-a="run"]'), needle = fig.querySelector('.nd'), mark = fig.querySelector('.sf-tag.q');
  var rows = Array.prototype.slice.call(fig.querySelectorAll('[data-row]'));
  var paper = getComputedStyle(fig), DARK = paper.getPropertyValue('--dye-bidri-black').trim(), LIGHT = paper.getPropertyValue('--photo-ink-1').trim(), ZINC = paper.getPropertyValue('--dye-bidri-white').trim();
  var view = canvas.getContext('2d'), art = {}, shade, t = 0, oxide = false, frame = 0, spoken = -1, dots = [];
  for (var i = 0; i < 110; i += 1) dots.push({ x: (i * 397.3) % WIDE, born: ((i * 61) % 110) / 128, size: 4 + (i * 7) % 4, sway: i % 7 });
  function sunk(x) { var at = Math.max(0, Math.min(SUNK.length - 1.001, x / STEP)), low = Math.floor(at); return SUNK[low] + (SUNK[low + 1] - SUNK[low]) * (at - low); }
  function edge(lift) { for (var x = 0; x <= WIDE; x += 8) view.lineTo(x, FACE + t * sunk(x) - lift); }
  function paint() {
    var narrow = stage.clientWidth < 600, wide = narrow ? 760 : WIDE;
    if (canvas.width !== wide) canvas.width = wide;
    view.setTransform(1, 0, 0, 1, narrow ? -60 : 0, 0);
    view.drawImage(art.mud, 0, 0, WIDE, 815);
    view.globalAlpha = 0.4; view.drawImage(shade, 5, 7); view.globalAlpha = 1;
    view.save(); view.beginPath(); view.moveTo(0, HIGH); edge(0); view.lineTo(WIDE, HIGH); view.closePath();
    view.save(); view.shadowColor = DARK; view.shadowBlur = 22; view.fillStyle = ZINC; view.fill(); view.restore();
    view.clip(); view.drawImage(art.zinc, 0, 0); view.restore();
    view.drawImage(art.copper, 0, 0);
    view.beginPath(); edge(0); view.strokeStyle = DARK; view.lineWidth = 2; view.stroke();
    dots.forEach(function (dot) {
      var age = t - dot.born;
      if (age <= 0 || age > 0.42) return;
      var y = FACE + dot.born * sunk(dot.x) - age * 760, x = dot.x + Math.sin(age * 16 + dot.sway) * 9;
      if (y < -10) return;
      view.beginPath(); view.arc(x, y, dot.size, 0, 7); view.fillStyle = ZINC; view.fill(); view.strokeStyle = DARK; view.lineWidth = 2; view.stroke();
    });
    if (oxide) {
      view.beginPath(); edge(0); for (var x = WIDE; x >= 0; x -= 8) view.lineTo(x, FACE + t * sunk(x) - 20); view.closePath(); view.globalAlpha = 0.66; view.fillStyle = DARK; view.fill(); view.globalAlpha = 1;
      view.beginPath(); edge(20); view.setLineDash([18, 12]); view.strokeStyle = LIGHT; view.lineWidth = 4; view.stroke(); view.setLineDash([]);
    }
  }
  function show(value) {
    t = value;
    if (t < 1) oxide = false;
    var stop = oxide ? 3 : t < 0.02 ? 0 : t < 0.98 ? 1 : 2;
    paint();
    range.value = Math.round(t * 100);
    range.setAttribute('aria-valuetext', SAID[stop]);
    then.setAttribute('aria-pressed', String(oxide)); mark.hidden = !oxide;
    needle.setAttribute('cx', (22 + 164 * (1 - (1 - t) * (1 - t))).toFixed(1));
    rows.forEach(function (row, index) { row.classList.toggle('on', index === [0, 1, 1, 2][stop]); });
    if (stop !== spoken) { spoken = stop; kit.say(SAID[stop]); canvas.setAttribute('aria-label', 'The cut face of the metal. ' + SAID[stop]); }
  }
  function travel(from, end) {
    cancelAnimationFrame(frame);
    if (kit.reduced()) { show(1); if (end) end(); return; }
    var start = 0, span = Math.max(200, 4200 * (1 - from));
    show(from);
    frame = requestAnimationFrame(function tick(now) {
      if (!start) start = now;
      var part = Math.min(1, (now - start) / span);
      show(from + (1 - from) * part);
      if (part < 1) frame = requestAnimationFrame(tick); else if (end) end();
    });
  }
  function load(name, file) { return new Promise(function (done, failed) { var one = new Image(); one.onload = function () { art[name] = one; done(); }; one.onerror = failed; one.src = PATH + file; }); }
  range.addEventListener('input', function () { cancelAnimationFrame(frame); show(Number(range.value) / 100); });
  run.addEventListener('click', function () { oxide = false; travel(0); });
  then.addEventListener('click', function () {
    if (oxide) { oxide = false; show(1); return; }
    travel(t, function () { oxide = true; show(1); });
  });
  Promise.all([load('mud', 'soil-bath-1100.webp'), load('zinc', 'zinc-between-1600.webp'), load('copper', 'copper-branches-1600.webp')]).then(function () {
    shade = document.createElement('canvas'); shade.width = WIDE; shade.height = HIGH;
    var pen = shade.getContext('2d'); pen.drawImage(art.copper, 0, 0); pen.globalCompositeOperation = 'source-in'; pen.fillStyle = DARK; pen.fillRect(0, 0, WIDE, HIGH);
    stage.classList.add('awake'); fig.classList.add('live'); panel.hidden = false; show(0);
    new ResizeObserver(paint).observe(stage);
  }).catch(function (error) { console.error('KalaVigyan figure fig-surface', error); });
});
