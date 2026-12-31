BP.figure('fig-one-figure', function (fig, kit) {
  'use strict';
  var PLACE = '/monographs/mahabalipuram-stone-sculpture/drawings/poet-';
  var LAST = 7;
  var TOOLS = {
    pencil: { wide: 0.46, x: 640 / 652, y: 376 / 384 },
    tool: { wide: 0.46, x: 353 / 700, y: 534 / 536 },
    point: { wide: 0.17, x: 288 / 307, y: 536 / 539 },
    narrow: { wide: 0.15, x: 312 / 331, y: 537 / 541 }
  };
  var ACTS = [
    { tool: 'pencil', size: 0.075, rest: [0.52, 0.29], hint: 'Next, the drawing. The hand is yours: take it across the block, and the red line appears.' },
    { tool: 'point', size: 0.095, rest: [0.24, 0.2], hint: 'Next, the crude shape. Strike off the corners: take the chisel across the stone.' },
    { tool: 'tool', size: 0.08, rest: [0.52, 0.5], hint: 'Next, limbs and holes. Bring out head, arms and knees: take the tool across the stone.' },
    { turn: true, hint: 'Next, his back. Pull him round, sideways.' },
    { turn: true, hint: 'Next, smooth. Pull him round again to his front.' },
    { tool: 'ring', size: 0.12, rest: [0.52, 0.5], hint: 'Next, the polish. Rub: go over the grey stone until it is dark.' },
    { tool: 'narrow', size: 0.06, rest: [0.57, 0.33], hint: 'Last, the ornament. The beard, the robe and the eyes: cut them into the dark.' },
    { hint: 'He looks back. Go one stage back, or begin again from the block.' }
  ];
  var box = fig.querySelector('.of');
  var way = fig.querySelector('.of-way');
  var work = fig.querySelector('.of-work');
  var stone = fig.querySelector('.of-stone');
  var canvas = stone.querySelector('canvas');
  var hand = stone.querySelector('.of-hand');
  var now = fig.querySelector('.of-now');
  var hint = fig.querySelector('.of-hint');
  var slide = fig.querySelector('.of-ctl input');
  var next = fig.querySelector('[data-do="next"]');
  var back = fig.querySelector('[data-do="back"]');
  var all = fig.querySelector('[data-do="all"]');
  var pen = canvas.getContext('2d');
  var close = fig.querySelector('.of-close canvas');
  var lens = close.getContext('2d');
  var spotted = [0.5, 0.5];
  var rows = Array.prototype.slice.call(way.querySelectorAll('li'));
  var says = rows.map(function (row) { return row.querySelector('.of-say'); });
  var names = rows.map(function (row) { return row.querySelector('.of-n').lastChild.textContent; });
  var size = window.innerWidth >= 1024 || window.innerWidth * (window.devicePixelRatio || 1) > 1000 ? 1200 : 700;
  var pictures = [];
  var at = 0;
  var part = 0;
  var worked = {};
  var held = null;
  var frame = 0;
  var turned = 0;
  var pause = 0;

  canvas.width = size;
  canvas.height = Math.round(size * 1846 / 1600);
  var W = canvas.width;
  var H = canvas.height;

  function picture(index, then) {
    if (index > LAST || index < 0) return null;
    var one = pictures[index];
    if (!one) {
      one = pictures[index] = new Image();
      one.src = PLACE + index + '-' + size + '.webp';
    }
    if (then) {
      if (one.complete && one.naturalWidth) then(one);
      else one.addEventListener('load', function () { then(one); }, { once: true });
    }
    return one.complete && one.naturalWidth ? one : null;
  }
  function tooth(index) { return (Math.sin(index * 12.9898 + at * 4.1) * 43758.5453 % 1) * 0.5; }
  function sweep(share) {
    var line = share * 1.08 * H - 0.04 * H;
    pen.beginPath();
    pen.moveTo(0, 0);
    for (var index = 0; index <= 40; index += 1) pen.lineTo(W * index / 40, line + tooth(index) * H * 0.045);
    pen.lineTo(W, 0);
    pen.closePath();
  }
  function through(shape, image) {
    pen.save();
    shape();
    pen.clip();
    pen.drawImage(image, 0, 0, W, H);
    pen.restore();
  }
  function near() { lens.drawImage(canvas, W * 0.36, H * 0.17, W * 0.31, H * 0.19, 0, 0, close.width, close.height); }
  function whole() {
    paint();
    near();
  }
  function paint() {
    var base = picture(at);
    if (!base) return;
    pen.globalAlpha = 1;
    pen.drawImage(base, 0, 0, W, H);
    if (!part) return;
    var over = picture(at + 1);
    if (!over) return;
    if (ACTS[at].turn) {
      var flat = Math.max(0.02, Math.abs(Math.cos(part * Math.PI)));
      pen.fillStyle = getComputedStyle(box).backgroundColor;
      pen.fillRect(0, 0, W, H);
      pen.drawImage(part < 0.5 ? base : over, W * (0.52 - 0.52 * flat), 0, W * flat, H);
    } else through(function () { sweep(part); }, over);
  }
  function rest() {
    var act = ACTS[at];
    Array.prototype.forEach.call(hand.children, function (one) { one.hidden = one.getAttribute('data-t') !== act.tool; });
    stone.style.cursor = act.turn ? 'ew-resize' : act.tool ? 'none' : 'default';
    if (act.rest) carry(act.rest[0], act.rest[1]);
  }
  function carry(x, y) {
    var act = ACTS[at];
    var tool = TOOLS[act.tool];
    spotted = [x, y];
    hand.style.left = x * 100 + '%';
    hand.style.top = y * 100 + '%';
    if (!tool) return;
    var one = hand.querySelector('[data-t="' + act.tool + '"]');
    var wide = stone.clientWidth * tool.wide;
    var high = wide * one.getAttribute('height') / one.getAttribute('width');
    one.style.width = wide + 'px';
    one.style.left = -wide * tool.x + 'px';
    one.style.top = -high * tool.y + 'px';
  }
  function tell() {
    rows.forEach(function (row, index) {
      var button = row.querySelector('.of-b');
      button.setAttribute('aria-pressed', String(index === at));
      button.classList.toggle('done', index < at);
    });
    says.forEach(function (one, index) { one.classList.toggle('on', index === at); });
    hint.textContent = ACTS[at].hint;
    next.textContent = at === LAST ? 'Begin again' : ACTS[at].turn ? 'Turn him' : at === 0 ? 'Draw him' : 'On to the next stage';
    back.disabled = at === 0;
    all.disabled = at === LAST;
    slide.value = String(Math.round((at + part) * 100));
    slide.setAttribute('aria-valuetext', names[at] + (part ? ', on the way to ' + names[at + 1].toLowerCase() : ''));
  }
  function put(stage, share) {
    var moved = stage !== at;
    at = stage;
    part = share;
    worked = {};
    turned = 0;
    picture(at, whole);
    picture(at + 1, share ? whole : null);
    tell();
    if (moved || !share) rest();
    if (share && !ACTS[at].turn && ACTS[at].tool) carry(0.52 + (share < 0.36 ? 0.1 : 0.1 + (share - 0.36) * 0.5) * Math.sin(share * 34), Math.min(0.97, share));
  }
  function stop() { cancelAnimationFrame(frame); clearTimeout(pause); frame = 0; }
  function run(onward) {
    stop();
    if (at >= LAST) return;
    var stage = at;
    var from = part;
    var began = 0;
    var long = ACTS[at].turn ? 1100 : 2300;
    function arrive() {
      frame = 0;
      put(stage + 1, 0);
      kit.say(names[at] + '. ' + says[at].querySelector('p').textContent.replace(/[\d,\s]+$/, ''));
      if (onward && at < LAST) pause = setTimeout(function () { run(true); }, kit.reduced() ? 1400 : 700);
    }
    picture(stage + 1, function () {
      if (kit.reduced()) return arrive();
      function step(time) {
        if (!began) began = time;
        var share = Math.min(1, from + (time - began) / long * (1 - from));
        if (share >= 1) return arrive();
        put(stage, share);
        frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    });
  }
  function spot(event) {
    var seat = stone.getBoundingClientRect();
    return [(event.clientX - seat.left) / seat.width, (event.clientY - seat.top) / seat.height];
  }
  function dab(x, y) {
    var over = picture(at + 1);
    if (!over) return;
    var radius = ACTS[at].size;
    var rubbed = ACTS[at].tool === 'ring';
    through(function () {
      pen.beginPath();
      for (var index = 0; index < 18; index += 1) {
        var far = radius * W * (rubbed ? 1 : 0.72 + 0.5 * Math.random());
        var turn = index / 18 * Math.PI * 2;
        pen.lineTo(x * W + Math.cos(turn) * far, y * H + Math.sin(turn) * far);
      }
      pen.closePath();
    }, over);
    for (var i = 0; i < 12; i += 1) for (var j = 0; j < 14; j += 1) {
      var dx = 0.13 + (i + 0.5) / 12 * 0.8 - x;
      var dy = (j + 0.5) / 14 - y;
      if (dx * dx + dy * dy < radius * radius * 1.3) worked[i + ' ' + j] = true;
    }
    near();
  }
  function finish() {
    var stage = at;
    var began = 0;
    held = null;
    var over = picture(stage + 1);
    function done() { frame = 0; put(stage + 1, 0); kit.say(names[at] + '. ' + says[at].querySelector('p').textContent.replace(/[\d,\s]+$/, '')); }
    if (kit.reduced() || !over) return done();
    stop();
    frame = requestAnimationFrame(function step(time) {
      if (!began) began = time;
      var share = (time - began) / 650;
      if (share >= 1) return done();
      through(function () { sweep(share); }, over);
      near();
      frame = requestAnimationFrame(step);
    });
  }
  function move(event) {
    var to = spot(event);
    var act = ACTS[at];
    if (act.tool && !frame) carry(to[0], to[1]);
    if (!held) return;
    if (act.turn) {
      turned += Math.abs(to[0] - held[0]) * 1.5;
      held = to;
      if (turned >= 1) { held = null; return put(at + 1, 0); }
      part = turned;
      whole();
      slide.value = String(Math.round((at + part) * 100));
      return;
    }
    if (!act.tool) return;
    var long = Math.hypot(to[0] - held[0], to[1] - held[1]);
    var count = Math.max(1, Math.ceil(long / (act.size * 0.6)));
    for (var index = 1; index <= count; index += 1) dab(held[0] + (to[0] - held[0]) * index / count, held[1] + (to[1] - held[1]) * index / count);
    held = to;
    if (Object.keys(worked).length > 12 * 14 * 0.42) finish();
  }

  rows.forEach(function (row, index) {
    var plain = row.querySelector('.of-b');
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'of-b';
    while (plain.firstChild) button.appendChild(plain.firstChild);
    plain.replaceWith(button);
    button.addEventListener('click', function () { stop(); put(index, 0); kit.say(says[index].querySelector('h4').textContent); });
    now.appendChild(says[index]);
  });
  slide.addEventListener('input', function () {
    var value = Number(slide.value);
    stop();
    put(Math.min(LAST, Math.floor(value / 100)), value >= LAST * 100 ? 0 : value % 100 / 100);
  });
  next.addEventListener('click', function () { if (at === LAST) { stop(); return put(0, 0); } run(false); });
  back.addEventListener('click', function () { stop(); put(part ? at : Math.max(0, at - 1), 0); });
  all.addEventListener('click', function () { run(true); });
  stone.addEventListener('pointerdown', function (event) {
    if (event.button || at === LAST) return;
    stop();
    held = spot(event);
    stone.setPointerCapture(event.pointerId);
    if (event.pointerType === 'mouse') event.preventDefault();
    if (part && !ACTS[at].turn) { part = 0; whole(); }
    picture(at + 1);
    if (!ACTS[at].turn) dab(held[0], held[1]);
  });
  stone.addEventListener('pointermove', move);
  ['pointerup', 'pointercancel'].forEach(function (name) { stone.addEventListener(name, function () { held = null; }); });
  if (window.ResizeObserver) new ResizeObserver(function () { carry(spotted[0], spotted[1]); }).observe(stone);
  box.classList.add('of-on');
  work.hidden = false;
  put(0, 0);
});
