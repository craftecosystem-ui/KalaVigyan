BP.figure('fig-flask', function (fig, kit) {
  'use strict';
  var PATH = '/monographs/bidriware/drawings/';
  var WIDE = 1200, HIGH = 680, FLOOR = 560, LEAN = -0.122, PIVOT = { x: 110, y: 604 };
  var SAID = ['The pattern stands in its iron frame.', 'White dust falls on the pattern.', 'A thin, fine coat goes over it.', 'Red clay fills the frame to the top.', 'The box is lifted, the pattern goes, dust falls again. A hollow is left.', 'The worker stands on the lid.', 'Pull the slider: the box tilts, metal runs down the channel, and the hollow fills from below.', 'Five minutes later the box is opened, and the casting stands free.'];
  var stage = fig.querySelector('.fk-stage'), canvas = fig.querySelector('canvas'), panel = fig.querySelector('.fk-ctl'), range = fig.querySelector('input');
  var back = fig.querySelector('[data-a="back"]'), next = fig.querySelector('[data-a="next"]'), all = fig.querySelector('[data-a="all"]');
  var steps = Array.prototype.slice.call(fig.querySelectorAll('[data-t]'));
  var paper = getComputedStyle(fig);
  function ink(name) { return paper.getPropertyValue(name).trim(); }
  var DARK = ink('--dye-bidri-black'), LIGHT = ink('--photo-ink-1'), METAL = ink('--dye-bidri-white'), GROUND = ink('--dye-bdr-card');
  var view = canvas.getContext('2d'), art = {}, at = 0, part = 1, frame = 0, wait = 0, grains = [];
  for (var i = 0; i < 260; i += 1) { var u = ((i * 61.8) % 100) / 100; grains.push({ x: 200 + u * 800, late: ((i * 37) % 100) / 100, size: 1.6 + (i % 4) * 0.6 }); }
  function hold(value) { return Math.max(0, Math.min(1, value)); }
  function ease(value) { value = hold(value); return value * value * (3 - 2 * value); }
  function top(x) { var far = Math.abs(x - 560) / 215; return far >= 1 ? FLOOR : FLOOR - 232 * Math.pow(1 - Math.pow(far, 3.1), 0.62); }
  function state(step, k) {
    function had(index) { return step > index ? 1 : step === index ? k : 0; }
    return {
      dust: had(1), coat: ease(had(2)), clay: ease(had(3)), up: step === 4 ? ease(k * 3) * (1 - ease(k * 3 - 2)) : 0, out: step > 4 ? 1 : step === 4 ? ease(k * 3 - 0.9) : 0, again: step > 4 ? 1 : step === 4 ? hold(k * 4 - 3) : 0,
      feet: step === 7 ? 1 - ease(k * 4) : ease(had(5)), lean: step === 6 ? ease(k * 3) : step === 7 ? 1 - ease(k * 4) : 0, fill: step === 6 ? hold((k - 0.24) / 0.7) : step > 6 ? 1 : 0, open: step === 7 ? ease((k - 0.25) / 0.75) : 0, pour: step === 6 && k > 0.2 && k < 0.985
    };
  }
  function put(name, x, y) { view.drawImage(art[name], x || 0, y || 0); }
  function powder(share, inside) {
    view.fillStyle = LIGHT; view.strokeStyle = DARK; view.lineWidth = 0.6;
    grains.forEach(function (one) {
      var fall = hold(share * 2 - one.late); if (!fall) return;
      if (inside && Math.abs(one.x - 560) > 200) return;
      var rest = top(one.x) + (inside ? 6 : -3), y = inside ? rest : -20 + (rest + 20) * fall * fall;
      view.globalAlpha = inside ? fall : 1; view.beginPath(); view.arc(one.x, y, one.size, 0, 7); view.fill(); view.stroke();
    });
    view.globalAlpha = 1;
  }
  function world(s) { view.translate(PIVOT.x, PIVOT.y); view.rotate(LEAN * s.lean); view.translate(-PIVOT.x, -PIVOT.y); }
  function half(side, open) {
    view.save(); view.translate(side * open * 190, open * 26); view.translate(side < 0 ? 190 : 1010, FLOOR); view.rotate(side * open * 0.34); view.translate(side < 0 ? -190 : -1010, -FLOOR);
    view.beginPath(); if (side < 0) view.rect(0, 0, 560, HIGH); else view.rect(560, 0, 640, HIGH); view.clip(); view.globalAlpha = 1 - open * 0.35; put('coat'); put('clay'); view.restore();
  }
  function paint() {
    var narrow = stage.clientWidth < 600, wide = narrow ? 960 : WIDE, s = state(at, part);
    if (canvas.width !== wide) canvas.width = wide;
    var left = narrow ? -120 : 0;
    view.setTransform(1, 0, 0, 1, left, 0);
    view.fillStyle = GROUND; view.fillRect(0, 0, WIDE, HIGH);
    view.save(); view.filter = 'blur(12px)'; view.globalAlpha = 0.35; view.fillStyle = DARK; view.beginPath(); view.ellipse(600, 612, 480, 13, 0, 0, 7); view.fill(); view.restore();
    if (s.pour) {
      var fromX = PIVOT.x + 806 * Math.cos(LEAN * s.lean) + 414 * Math.sin(LEAN * s.lean), toY = PIVOT.y + 806 * Math.sin(LEAN * s.lean) - 414 * Math.cos(LEAN * s.lean);
      view.strokeStyle = METAL; view.lineWidth = 18; view.beginPath(); view.moveTo(fromX, -10); view.lineTo(fromX, toY + 24); view.stroke(); view.strokeStyle = LIGHT; view.lineWidth = 6; view.stroke();
    }
    if (s.lean) { view.globalAlpha = s.lean; view.drawImage(art.lid, 180, 158, 140, 30, 890, 604 - 98 * s.lean, 130, 98 * s.lean + 3); view.globalAlpha = 1; }
    view.save(); world(s);
    put('frame', 0, -s.up * 150 + (s.open ? 2000 : 0));
    if (s.up || s.open) { view.save(); view.beginPath(); view.rect(0, FLOOR, WIDE, 60); view.clip(); put('frame'); view.restore(); }
    if (s.open) [-1, 1].forEach(function (side) { view.save(); view.translate(side * s.open * 130, 0); view.globalAlpha = 1 - s.open * 0.2; view.beginPath(); if (side < 0) view.rect(0, 0, 190, FLOOR); else view.rect(1010, 0, 190, FLOOR); view.clip(); put('frame'); view.restore(); });
    if (s.out < 1) { view.globalAlpha = 1 - ease(s.out * 1.6 - 0.6); put('pattern', -s.out * 520); view.globalAlpha = 1; }
    view.save(); view.translate(0, -s.up * 150);
    if (s.clay && s.out === 0) { view.save(); view.beginPath(); view.rect(770, FLOOR - 372 * s.clay, 240, 372); view.clip(); put('hollow'); view.restore(); }
    if (s.out > 0 && s.clay && !s.open) { view.globalAlpha = s.up ? 0.9 : 1; put('hollow'); view.globalAlpha = 1; if (s.again) powder(s.again, true); }
    if (s.fill) {
      view.save();
      if (s.fill < 1) {
        view.setTransform(1, 0, 0, 1, left, 0); var level = 545 - s.fill * 460; view.beginPath(); view.rect(0, level, WIDE, HIGH); view.clip(); world(s);
      }
      put('metal'); view.restore();
      if (s.pour) { view.strokeStyle = METAL; view.lineWidth = 15; view.lineJoin = 'round'; view.beginPath(); view.moveTo(916, 192); view.lineTo(900, 300); view.lineTo(868, 470); view.lineTo(846, 540); view.lineTo(780, 552); view.stroke(); view.strokeStyle = LIGHT; view.lineWidth = 4; view.stroke(); }
    }
    if (s.coat) { view.save(); view.beginPath(); view.rect(0, 0, 190 + 820 * s.coat, HIGH); view.clip(); if (!s.open) put('coat'); view.restore(); }
    if (s.clay && !s.open) { view.save(); view.beginPath(); view.rect(0, FLOOR - 372 * s.clay, WIDE, HIGH); view.clip(); put('clay'); view.restore(); }
    if (s.open) { half(-1, s.open); half(1, s.open); }
    if (s.dust && s.out < 1 && !s.coat) powder(s.dust, false);
    view.restore();
    if (s.feet) {
      var drop = (1 - s.feet) * -330;
      put('lid', 0, drop * 0.5);
      [236, 470].forEach(function (x, index) { var late = ease(s.feet * 1.6 - index * 0.5); if (late) view.drawImage(art.foot, x, -103 - (1 - late) * 270, 264, 264); });
    }
    view.restore();
    if (s.pour) {
      view.save(); view.filter = 'blur(5px)'; view.strokeStyle = DARK; view.lineWidth = 8; view.lineCap = 'round';
      [140, 158, 860].forEach(function (x, index) { var rise = (s.fill * 5 + index * 0.33) % 1; view.globalAlpha = 0.32 * (1 - rise); view.beginPath(); for (var n = 0; n <= 10; n += 1) view.lineTo(x + Math.sin(n / 2 + index) * 10, (index === 2 ? 150 : 210) - rise * 90 - n * 8); view.stroke(); });
      view.restore();
    }
  }
  function show(step, k) {
    at = step; part = k; paint();
    range.disabled = false; if (step === 6) range.value = Math.round(k * 100);
    range.closest('.fk-pour').hidden = step !== 6;
    range.setAttribute('aria-valuetext', k < 0.05 ? 'Standing level' : k < 0.3 ? 'Tilting' : k < 0.98 ? 'Metal is running in' : 'Full');
    steps.forEach(function (one, index) { one.closest('li').classList.toggle('on', index === step); if (index === step) one.setAttribute('aria-current', 'step'); else one.removeAttribute('aria-current'); });
    back.disabled = step === 0; next.disabled = step === 7;
    canvas.setAttribute('aria-label', 'The mould, cut open. ' + SAID[step]);
  }
  function halt() { cancelAnimationFrame(frame); clearTimeout(wait); all.textContent = 'Run all eight'; }
  function go(step, end) {
    cancelAnimationFrame(frame);
    kit.say(SAID[step]);
    if (step === 6 && !end) { show(6, 0); return; }
    if (kit.reduced()) { show(step, 1); if (end) wait = setTimeout(end, 1600); return; }
    var start = 0, span = [500, 1500, 1200, 1300, 3400, 1300, 4600, 2200][step];
    show(step, 0);
    frame = requestAnimationFrame(function tick(now) {
      if (!start) start = now;
      var k = Math.min(1, (now - start) / span);
      show(step, k);
      if (k < 1) frame = requestAnimationFrame(tick); else if (end) wait = setTimeout(end, 900);
    });
  }
  function chain(step) { if (step > 7) { halt(); return; } go(step, function () { chain(step + 1); }); }
  steps.forEach(function (one, index) { one.disabled = false; one.addEventListener('click', function () { halt(); go(index); stage.scrollIntoView({ block: 'nearest', behavior: kit.reduced() ? 'auto' : 'smooth' }); }); });
  back.addEventListener('click', function () { halt(); go(Math.max(0, at - 1)); });
  next.addEventListener('click', function () { halt(); go(Math.min(7, at + 1)); });
  all.addEventListener('click', function () { if (all.textContent === 'Stop') { halt(); show(at, 1); return; } halt(); all.textContent = 'Stop'; chain(0); });
  range.addEventListener('input', function () { halt(); show(6, Number(range.value) / 100); if (range.value === '100') kit.say('Full. The metal has reached the top of the hollow and stands in the channel.'); });
  function load(name, file) { return new Promise(function (done, failed) { var one = new Image(); one.onload = function () { art[name] = one; done(); }; one.onerror = failed; one.src = PATH + file; }); }
  Promise.all([load('pattern', 'mould-pattern-1200.webp'), load('hollow', 'mould-hollow-1200.webp'), load('coat', 'mould-fine-coat-1200.webp'), load('clay', 'mould-red-clay-1200.webp'), load('metal', 'mould-metal-1200.webp'), load('frame', 'mould-frame-1200.webp'), load('lid', 'mould-lid-1200.webp'), load('foot', 'bare-foot-330.webp')]).then(function () {
    stage.classList.add('awake'); panel.hidden = false; show(0, 1); new ResizeObserver(paint).observe(stage);
  }).catch(function (error) { console.error('KalaVigyan figure fig-flask', error); });
});
