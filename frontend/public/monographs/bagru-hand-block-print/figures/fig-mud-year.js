BP.figure('fig-mud-year', function (fig, kit) {
  'use strict';
  var MONTHS = [["January",6.7,14.5,6,"cool"],["February",6.4,17.8,6,"cool"],["March",5.7,23.7,12,"dry"],["April",3.8,29.5,12,"dry"],["May",19.5,33.4,12,"dry"],["June",57,33.3,0,"rain"],["July",211.2,29.9,0,"rain"],["August",234.2,28.4,0,"rain"],["September",101.7,28.5,0,"rain"],["October",14.1,26,6,"cool"],["November",3.4,20.5,6,"cool"],["December",1.7,15.7,6,"cool"]];
  var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
  var list = function (query) { return Array.prototype.slice.call(fig.querySelectorAll(query)); };
  var range = one('range'), play = one('play'), scene = one('scene'), tell = one('tell'), pic = one('yh');
  var cloths = list('[data-cloth]'), folds = list('[data-fold]'), drops = list('[data-rain] path');
  var where = 4, last = -1, lastKind = '', playing = false, seen = false, before = 0;
  var WORD = { dry: 'The yard is full of cloth and the mud block is at work.', rain: 'The yard is empty, the cloth is folded under the roof and the mud block hangs idle.', cool: 'The yard is half full and the mud block is at work.' };

  function between(k) { var a = Math.floor(where), b = Math.min(a + 1, 11), t = where - a; t = t * t * (3 - 2 * t); return MONTHS[a][k] + (MONTHS[b][k] - MONTHS[a][k]) * t; }
  function draw() {
    var mm = between(1), warm = between(2), out = between(3), wet = Math.min(mm / 180, 1), n = Math.round(where), month = MONTHS[n], idle = Math.max(0, Math.min(1, (4 - out) / 4));
    one('cloud').style.opacity = wet * 0.85;
    one('wet').style.opacity = wet * 0.6;
    one('pools').style.opacity = Math.max(0, (mm - 60) / 170);
    one('sun').setAttribute('r', (16 + (warm - 14) * 1.05).toFixed(1));
    one('sun').setAttribute('cy', (98 - (warm - 14) * 2.6).toFixed(1));
    one('sun').style.opacity = 1 - wet * 0.92;
    cloths.forEach(function (cloth, i) { var on = Math.max(0, Math.min(1, out - (i * 5) % 12)); cloth.style.opacity = on; cloth.style.transform = 'translate(' + ((1 - on) * -90).toFixed(1) + 'px,' + ((1 - on) * -10).toFixed(1) + 'px)'; });
    folds.forEach(function (fold, i) { fold.style.opacity = Math.max(0, Math.min(1, 12 - out - i)); });
    drops.forEach(function (drop, i) { drop.style.opacity = i < (mm - 25) / 3 ? 0.8 : 0; });
    one('block').style.transform = 'translateY(' + (-idle * 74).toFixed(1) + 'px)';
    one('prints').style.opacity = 1 - idle;
    range.value = where;
    if (n === last) return;
    last = n;
    one('name').textContent = month[0];
    one('nums').textContent = Math.round(month[1]) + ' mm of rain · ' + Math.round(month[2]) + ' °C';
    range.setAttribute('aria-valuetext', month[0]);
    scene.setAttribute('aria-label', month[0] + ': ' + WORD[month[4]]);
    list('[data-month]').forEach(function (b) { if (Number(b.getAttribute('data-month')) === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (month[4] === lastKind) return;
    lastKind = month[4];
    tell.textContent = '';
    Array.prototype.forEach.call(fig.querySelector('[data-kind="' + lastKind + '"]').children, function (child) { tell.appendChild(child.cloneNode(true)); });
  }
  function rest() { playing = false; play.textContent = 'Play'; }
  function frame(time) {
    if (!playing) return;
    if (seen && before) { where += Math.min(time - before, 60) / 2200; if (where > 11) where = 0; draw(); }
    before = time;
    window.requestAnimationFrame(frame);
  }
  play.addEventListener('click', function () {
    if (playing) { rest(); return; }
    if (kit.reduced()) { where = (Math.round(where) + 1) % 12; draw(); return; }
    playing = true;
    before = 0;
    play.textContent = 'Pause';
    window.requestAnimationFrame(frame);
  });
  range.addEventListener('input', function () { rest(); where = Number(range.value); draw(); });
  range.addEventListener('change', function () { where = Number(range.value); draw(); });
  range.addEventListener('keydown', function (event) {
    var by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    rest();
    where = Math.max(0, Math.min(11, Math.round(where) + by));
    draw();
  });
  list('[data-month]').forEach(function (b) { b.addEventListener('click', function () { rest(); where = Number(b.getAttribute('data-month')); draw(); }); });
  kit.seen(function (yes) { seen = yes; pic.classList.toggle('is-seen', yes); });
  list('[data-tools]').forEach(function (box) { box.hidden = false; });
  one('all').hidden = true;
  tell.hidden = false;
  draw();
});
