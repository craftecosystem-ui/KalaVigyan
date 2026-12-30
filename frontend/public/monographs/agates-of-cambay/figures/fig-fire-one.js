BP.figure('fig-fire-one', function (fig, kit) {
  'use strict';
  var one = fig.querySelector('[data-one]');
  if (!one) return;
  var RAW = ['rind', 'raw-dark', 'raw', 'raw-light', 'raw-dark', 'maize', 'raw', 'raw-light', 'raw-dark', 'amber', 'raw', 'maize', 'raw-dark', 'raw'], FIRED = ['blood', 'red', 'salmon', 'orange', 'white', 'blood', 'orange', 'white', 'red', 'salmon', 'red', 'white', 'red', 'orange'];
  var style = getComputedStyle(fig);
  function dye(name) { var hex = style.getPropertyValue('--dye-akik-' + name).trim(); return [1, 3, 5].map(function (at) { return parseInt(hex.substr(at, 2), 16); }); }
  function mix(a, b, t) { t = Math.max(0, Math.min(1, t)); return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
  var INK = dye('ink'), SALMON = dye('salmon'), LOST = dye('lost'), GLOW = dye('maize'), BLOOD = dye('blood');
  var raw = RAW.map(function (name) { return mix(dye(name), INK, 0.42); });
  var fired = FIRED.map(dye);
  var deepest = FIRED.map(function (name) { return name === 'white' ? mix(dye('rosy'), BLOOD, 0.2) : name === 'blood' ? mix(BLOOD, INK, 0.6) : mix(dye(name), mix(BLOOD, INK, 0.2), 0.8); });
  var bands = raw.map(function (_, at) { return Array.prototype.slice.call(one.querySelectorAll('[data-b="' + at + '"]')); });
  var hots = Array.prototype.slice.call(one.querySelectorAll('[data-hot]')), clouds = Array.prototype.slice.call(one.querySelectorAll('[data-cloud]')), whole = one.querySelector('[data-whole]'), halves = one.querySelectorAll('[data-half]'), dim = -1;
  var range = one.querySelector('input'), word = one.querySelector('[data-word]'), count = one.querySelector('[data-count]'), words = one.querySelector('.fo-say');
  var LAST = raw.length - 1;
  var heat, now, most, moist, fires, broken, reached, run, frame = 0, before = 0;
  function setWords(key) {
    if (words.getAttribute('data-k') === key) return;
    words.setAttribute('data-k', key);
    var line = words.querySelector('[data-c="' + key + '"]').cloneNode(true);
    line.querySelectorAll('.kcite, button').forEach(function (n) { n.remove(); });
    kit.say(line.textContent.replace(/\s+/g, ' ').trim());
  }
  function paint() {
    var deep = Math.max(0, Math.min(1, (fires - 1) / 6));
    bands.forEach(function (set, at) {
      var p = most[at], red = mix(fired[at], deepest[at], deep), pale = mix(raw[at], mix(SALMON, fired[at], 0.25), 0.8);
      var c = p < 42 ? mix(raw[at], pale, (p - 18) / 24) : mix(pale, red, (p - 42) / 14);
      c = mix(c, mix(raw[at], LOST, 0.6 + (at % 3) * 0.17), (p - 82) / 12);
      c = mix(c, GLOW, now[at] / 100 * 0.42);
      set.forEach(function (n) { n.style.fill = 'rgb(' + c.map(Math.round).join(' ') + ')'; });
    });
    hots.forEach(function (n) { n.style.opacity = (0.06 + heat / 100 * 0.94).toFixed(2); });
    var cloud = Math.round(22 * (1 - Math.max(0, Math.min(1, (most[LAST] - 26) / 26)))) / 2;
    if (cloud !== dim) { dim = cloud; clouds.forEach(function (n) { n.style.filter = cloud ? 'blur(' + cloud + 'px)' : ''; }); }
    whole.toggleAttribute('hidden', broken);
    halves.forEach(function (n) { n.toggleAttribute('hidden', !broken); });
    halves[0].setAttribute('transform', broken ? 'translate(-20 6) rotate(-2.5 520 740)' : '');
    halves[1].setAttribute('transform', broken ? 'translate(22 4) rotate(3 520 740)' : '');
    var said = heat < 21 ? 'none' : heat < 42 ? 'too little' : heat < 80 ? 'right' : 'too much';
    word.textContent = said;
    range.value = Math.round(heat);
    range.setAttribute('aria-valuetext', said);
    count.textContent = fires || 'none yet';
  }
  function blank(wet) {
    heat = 0; now = raw.map(function () { return 0; }); most = now.slice(); moist = wet; fires = 0; broken = false; reached = 0; run = '';
    paint();
    setWords(wet ? 'moist' : 'raw');
  }
  function crack(why) { broken = true; run = ''; setWords(why); }
  function settle() {
    if (broken) return;
    var heart = now[LAST];
    if (moist && now[0] > 22) { crack('damp'); return; }
    if (heat > 12) { reached = Math.max(reached, heart); setWords(reached > 84 ? 'lost' : reached >= 52 ? 'cool' : 'hot'); }
    else if (reached > 16 && heart < 16) { fires += 1; reached = 0; result(); }
  }
  function result() { var p = most[LAST]; setWords(p > 84 ? 'lost' : p < 48 ? 'salmon' : fires > 1 ? 'deep' : 'red'); }
  function tick(time) {
    frame = 0;
    var gone = Math.min(50, time - before); before = time;
    if (run === 'up') { heat = Math.min(68, heat + gone * 0.017); if (heat >= 68 && now[LAST] > 62) run = 'down'; }
    else if (run === 'down') { heat = Math.max(0, heat - gone * 0.05); if (heat === 0) run = ''; }
    var k = 1 - Math.pow(0.84, gone / 16.7), moving = 0;
    for (var i = 0; i <= LAST; i += 1) {
      var to = i ? now[i - 1] : heat;
      now[i] += (to - now[i]) * (i ? k : Math.min(1, k * 2.2));
      moving = Math.max(moving, Math.abs(to - now[i]));
      if (!broken) most[i] = Math.max(most[i], now[i]);
    }
    if (!broken && heat > 25 && now[0] - now[LAST] > 47) crack('fast');
    settle();
    paint();
    if (moving > 0.2 || run) frame = requestAnimationFrame(tick);
  }
  function go() { if (!frame) { before = performance.now(); frame = requestAnimationFrame(tick); } }
  range.addEventListener('input', function () {
    var to = Number(range.value), up = to - heat;
    run = ''; heat = to;
    if (!kit.reduced()) { go(); return; }
    if (!broken && up > 14 && to > 25) crack('fast');
    now = now.map(function () { return to; });
    if (!broken) most = most.map(function (p) { return Math.max(p, to); });
    settle();
    paint();
  });
  one.addEventListener('click', function (event) {
    var act = event.target.closest('[data-act]');
    if (!act) return;
    act = act.getAttribute('data-act');
    if (act !== 'auto') { blank(act === 'wet'); return; }
    if (broken) blank(false);
    if (!kit.reduced()) { run = 'up'; go(); return; }
    if (moist) crack('damp');
    else { most = most.map(function (p) { return Math.max(p, 68); }); fires += 1; result(); }
    paint();
  });
  blank(false);
  one.querySelector('[data-ctl]').hidden = false;
  fig.querySelector('[data-still]').hidden = true;
  fig.querySelector('[data-ask]').hidden = false;
});
