BP.figure('fig-petal-lamp', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.pl'), slab = fig.querySelector('.pl-slab'), words = fig.querySelector('.pl-say');
  var all = function (selector) { return Array.prototype.slice.call(fig.querySelectorAll(selector)); };
  var petals = all('.pt'), beds = all('.bed'), rings = all('.rings path'), stones = all('.pl-stones button');
  var lamp = fig.querySelector('[data-act="lamp"]'), fill = fig.querySelector('[data-act="beds"]'), move = fig.querySelector('.pl-move'), range = move.querySelector('input');
  var PLACE = beds.map(function (bed) { return bed.getAttribute('aria-label'); });
  var START = petals.map(function (petal) { return petal.getAttribute('data-s'); });
  var folder = petals[0].getAttribute('src').replace(/petals-.*$/, 'petals-');
  var name = {};
  stones.forEach(function (stone) { name[stone.getAttribute('data-k')] = stone.textContent.trim(); });
  var pick = 'cornelian';
  function lit() { return stage.getAttribute('data-lamp') === 'on'; }
  function label() {
    beds.forEach(function (bed, at) {
      var has = petals[at].getAttribute('data-s');
      bed.setAttribute('aria-label', PLACE[at] + ': ' + (has ? name[has].toLowerCase() : 'an empty bed') + '. Set ' + name[pick].toLowerCase() + ' here');
    });
    fill.textContent = petals.some(function (petal) { return petal.getAttribute('data-s'); }) ? 'Empty every bed' : 'Fill them for me';
  }
  function put(at, stone, still) {
    var petal = petals[at];
    petal.classList.remove('set');
    petal.setAttribute('data-s', stone);
    if (stone) petal.src = folder + stone + '-940.webp';
    if (stone && !still) { void petal.offsetWidth; petal.classList.add('set'); }
  }
  function light(x, y) {
    slab.style.setProperty('--lx', x.toFixed(1));
    slab.style.setProperty('--ly', y.toFixed(1));
    range.value = Math.round(x);
  }
  stones.forEach(function (stone) {
    stone.addEventListener('click', function () {
      pick = stone.getAttribute('data-k');
      stones.forEach(function (one) { one.setAttribute('aria-pressed', String(one === stone)); });
      words.setAttribute('data-k', pick);
      label();
      kit.say(name[pick] + ' is in your hand.');
    });
  });
  beds.forEach(function (bed, at) {
    bed.addEventListener('click', function () {
      put(at, pick, false);
      words.setAttribute('data-k', pick);
      label();
      kit.say(PLACE[at] + ': ' + name[pick].toLowerCase() + ' is set.');
    });
    ['pointerenter', 'focus'].forEach(function (type) { bed.addEventListener(type, function () { rings[at].classList.add('on'); }); });
    ['pointerleave', 'blur'].forEach(function (type) { bed.addEventListener(type, function () { rings[at].classList.remove('on'); }); });
  });
  lamp.addEventListener('click', function () {
    var on = !lit();
    stage.setAttribute('data-lamp', on ? 'on' : 'off');
    lamp.setAttribute('aria-pressed', String(on));
    lamp.textContent = on ? 'Take the lamp away' : 'Put a lamp behind the slab';
    move.hidden = !on;
    light(50, 50);
    kit.say(on ? 'The lamp is behind the slab. Cornelian glows; lapis lazuli and black marble stay dark.' : 'The lamp is gone. The slab is seen by daylight.');
  });
  fill.addEventListener('click', function () {
    var full = petals.some(function (petal) { return petal.getAttribute('data-s'); });
    petals.forEach(function (_, at) { put(at, full ? '' : START[at], true); });
    label();
    kit.say(full ? 'Every bed is empty.' : 'Every bed is filled.');
  });
  range.addEventListener('input', function () { light(Number(range.value), 50); });
  slab.addEventListener('pointermove', function (event) {
    if (!lit() || event.pointerType === 'touch') return;
    var box = slab.getBoundingClientRect();
    light((event.clientX - box.left) / box.width * 100, (event.clientY - box.top) / box.height * 100);
  });
  label();
  fig.querySelector('.pl-do').hidden = false;
  fig.querySelector('.pl-beds').hidden = false;
});
