BP.figure('fig-one-blow', function (fig, kit) {
  'use strict';
  var picks = Array.prototype.slice.call(fig.querySelectorAll('[data-pick]'));
  var strike = fig.querySelector('[data-strike]');
  var bar = fig.querySelector('[role="toolbar"]');
  var controls = picks.concat([strike]);
  var words = {
    khadi: 'Khadi, soft: struck through the chisel with a wooden mallet, it is scraped, and a curl of powder lifts from the groove.',
    kochila: 'Kochila, soft: struck with a wooden mallet, it is scraped, and a flake shaves off.',
    sahana: 'Sahana, semi-hard: struck with an iron hammer, it is chiselled out, and a chip lifts from its edge.',
    muguni: 'Muguni, hard: struck with an iron hammer, it is chiselled out; the edge crushes a crater and a chunk flies.'
  };
  var chosen = 'khadi';
  var timer = 0;

  function cells(stone) {
    return Array.prototype.slice.call(fig.querySelectorAll('.ob-cell[data-stone="' + stone + '"]'));
  }

  function pick(stone) {
    chosen = stone;
    picks.forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-pick') === stone)); });
    Array.prototype.forEach.call(fig.querySelectorAll('.ob-cell'), function (cell) {
      cell.classList.toggle('is-on', cell.getAttribute('data-stone') === stone);
    });
  }

  function rest(group) {
    group.removeAttribute('transform');
    group.style.opacity = '';
  }

  function play(cell) {
    var fly = cell.querySelector('.ob-fly');
    var striker = cell.querySelector('.ob-striker');
    if (!fly || !striker) return;
    var fx = Number(fly.getAttribute('data-fx'));
    var fy = Number(fly.getAttribute('data-fy'));
    var start = 0;
    function frame(now) {
      if (!start) start = now;
      var t = Math.min(1, (now - start) / 700);
      var lift = t < 0.3 ? -10 + (t / 0.3) * 12 : 2 - Math.min(2, (t - 0.3) * 10);
      striker.setAttribute('transform', 'translate(0 ' + lift.toFixed(2) + ')');
      var u = Math.max(0, (t - 0.3) / 0.7);
      var e = 1 - Math.pow(1 - u, 3);
      var s = 0.2 + 0.8 * e;
      fly.setAttribute('transform', 'translate(' + (fx * (1 - s)).toFixed(2) + ' ' + (fy * (1 - s)).toFixed(2) + ') scale(' + s.toFixed(3) + ')');
      fly.style.opacity = String(u === 0 ? 0 : Math.min(1, 0.2 + e));
      if (t < 1) timer = requestAnimationFrame(frame);
      else { rest(fly); striker.removeAttribute('transform'); }
    }
    cancelAnimationFrame(timer);
    timer = requestAnimationFrame(frame);
  }

  function hit() {
    kit.say(words[chosen]);
    if (kit.reduced()) return;
    cells(chosen).forEach(play);
  }

  picks.forEach(function (button) {
    button.addEventListener('click', function () { pick(button.getAttribute('data-pick')); kit.say(words[chosen]); });
  });
  strike.addEventListener('click', hit);

  controls.forEach(function (control, index) { control.tabIndex = index === 0 ? 0 : -1; });
  bar.addEventListener('keydown', function (event) {
    var at = controls.indexOf(document.activeElement);
    if (at < 0) return;
    var next = at;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (at + 1) % controls.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (at - 1 + controls.length) % controls.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = controls.length - 1;
    else return;
    event.preventDefault();
    controls[at].tabIndex = -1;
    controls[next].tabIndex = 0;
    controls[next].focus();
  });

  kit.onMotion(function () {
    cancelAnimationFrame(timer);
    Array.prototype.forEach.call(fig.querySelectorAll('.ob-fly'), rest);
    Array.prototype.forEach.call(fig.querySelectorAll('.ob-striker'), function (g) { g.removeAttribute('transform'); });
  });

  pick('khadi');
  var bench = fig.querySelector('[data-obb]');
  var tabs = Array.prototype.slice.call(bench.querySelectorAll('[data-s]'));
  var board = bench.querySelector('.obb-svg');
  var marks = bench.querySelector('[data-marks]');
  var flying = bench.querySelector('[data-fly]');
  var tool = bench.querySelector('[data-tool]');
  var lean = bench.querySelector('[data-lean]');
  var swing = bench.querySelector('[data-swing]');
  var line = bench.querySelector('[data-obb-say]');
  var acts = { strike: bench.querySelector('[data-do="strike"]'), scrape: bench.querySelector('[data-do="scrape"]'), fresh: bench.querySelector('[data-do="fresh"]') };
  var spots = [[250, 262], [404, 276], [318, 318], [470, 300], [232, 336], [388, 344], [512, 344], [300, 370]];
  var scars = { khadi: [], kochila: [], sahana: [], muguni: [] };
  var soft = { khadi: true, kochila: true };
  var names = { khadi: 'Khadi', kochila: 'Kochila', sahana: 'Sahana', muguni: 'Muguni' };
  var onBench = 'khadi';
  var run = 0;
  var told = {
    scrape: { khadi: 'Khadi, scraped, as Odisha Tourism writes: the flat edge goes along the face, powder comes off, a shallow groove stays.', kochila: 'Kochila, scraped, as Odisha Tourism writes: a thin curl comes off along its sheets, a groove stays.' },
    strike: { khadi: 'Khadi, struck with a wooden mallet, as a carver does: a small clean cut, and powder.', kochila: 'Kochila, struck with a wooden mallet, as a carver does: a small clean cut and a flake.', sahana: 'Sahana, struck with an iron hammer: the edge breaks out a chip, and the notch stays.', muguni: 'Muguni, struck with an iron hammer: the point crushes a crater, cracks run out like a star.' }
  };
  function scar(stone, way, x, y, n) {
    var turn = (n * 47) % 40 - 20;
    var at = 'translate(' + x + ' ' + y + ') rotate(' + turn + ')';
    if (way === 'scrape') return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (turn / 4) + ')"><path class="obb-deep" d="M-46 -4Q0 -9 46 -4L46 5Q0 0 -46 5Z"/><path class="obb-lit" d="M-46 7Q0 2 46 7"/></g>';
    if (stone === 'sahana') return '<g transform="' + at + '"><path class="obb-deep" d="M-24 -9L4 -18L26 -5L20 14L-8 18L-22 8Z"/><path class="obb-lit" d="M-22 8L-8 18L20 14M-6 -2L4 -18M-6 -2L-22 8M-6 -2L20 14"/></g>';
    if (stone === 'muguni') return '<g transform="' + at + '"><path class="obb-deep" d="M-10 -4L-3 -10L7 -8L11 1L4 9L-7 7Z"/><path class="obb-star" d="M-10 -4L-30 -12M-3 -10L-6 -30L-1 -38M7 -8L22 -24M11 1L36 4M4 9L12 28L8 38M-7 7L-26 22M-10 -4L-3 -10L7 -8L11 1L4 9L-7 7Z"/></g>';
    return '<g transform="' + at + '"><path class="obb-deep" d="M-17 -4L15 -6L17 1L-15 5Z"/><path class="obb-lit" d="M-15 6L17 2"/></g>';
  }
  function draw() {
    marks.innerHTML = scars[onBench].join('');
    Object.keys(scars).forEach(function (stone) { bench.querySelector('[data-mini="' + stone + '"]').innerHTML = scars[stone].join(''); });
    acts.fresh.hidden = !Object.keys(scars).some(function (stone) { return scars[stone].length > 0; });
  }
  function spot() { return spots[scars[onBench].length % spots.length]; }
  function place(x, y) { tool.setAttribute('transform', 'translate(' + (x - 320) + ' ' + (y - 424) + ')'); }
  function still() {
    cancelAnimationFrame(run);
    run = 0;
    flying.innerHTML = '';
    lean.removeAttribute('transform');
    swing.removeAttribute('transform');
    swing.style.opacity = '';
    var p = spot();
    place(p[0], p[1]);
  }
  function turnTo(stone) {
    onBench = stone;
    bench.setAttribute('data-s', stone);
    tabs.forEach(function (tab) { tab.setAttribute('aria-pressed', String(tab.getAttribute('data-s') === stone)); });
    acts.scrape.hidden = !soft[stone];
    acts.strike.textContent = soft[stone] ? 'Strike it, as a carver says' : 'Strike it with the iron hammer';
    acts.scrape.textContent = 'Scrape it, as Odisha Tourism says';
    line.textContent = soft[stone] ? names[stone] + ', soft. Two accounts, two ways: struck with a wooden mallet, or scraped with a flat-edged iron tool.' : names[stone] + (stone === 'sahana' ? ', semi-hard' : ', hard') + '. The iron hammer drives the chisel, and the stone is chiselled out.';
    draw();
    still();
  }
  function bits(stone, way, x, y) {
    var out = '';
    var many = way === 'scrape' || soft[stone] ? 14 : stone === 'sahana' ? 5 : 9;
    for (var i = 0; i < many; i += 1) {
      var size = many === 14 ? 2 + (i % 3) : 6 + (i * 5) % 8;
      var a = -2.7 + (i / many) * 2.4;
      out += '<path class="obb-bit ob-' + stone + '" data-a="' + a.toFixed(2) + '" data-v="' + (60 + (i * 37) % 70) + '" d="M' + (-size) + ' 0L0 ' + (-size * 0.8).toFixed(1) + 'L' + size + ' 0L' + (size * 0.3).toFixed(1) + ' ' + size + 'Z"/>';
    }
    flying.innerHTML = '<g transform="translate(' + x + ' ' + y + ')">' + out + '</g>';
    return Array.prototype.slice.call(flying.querySelectorAll('.obb-bit'));
  }
  function act(way) {
    if (run) still();
    var stone = onBench, p = spot(), x = p[0], y = p[1];
    var mark = scar(stone, way, x, y, scars[stone].length + 1);
    line.textContent = told[way][stone];
    if (kit.reduced()) { scars[stone].push(mark); draw(); still(); return; }
    var start = 0, cut = false, loose = [];
    function frame(now) {
      if (!start) start = now;
      var t = Math.min(1, (now - start) / 1300), hit = way === 'scrape' ? 0.15 : 0.34;
      if (way === 'scrape') {
        lean.setAttribute('transform', 'rotate(32 320 424)');
        swing.style.opacity = '0';
        var along = Math.max(0, Math.min(1, (t - 0.15) / 0.5));
        place(x + 46 - 92 * along, y);
      } else {
        var back = t < 0.22 ? t / 0.22 : t < hit ? 1 - (t - 0.22) / (hit - 0.22) : 0;
        swing.setAttribute('transform', 'rotate(' + (-24 * back + (t >= hit ? 3 : 0)).toFixed(1) + ' 120 400)');
      }
      if (!cut && t >= hit) { cut = true; scars[stone].push(mark); draw(); loose = bits(stone, way, x, y); }
      if (cut) {
        var u = (t - hit) / (1 - hit);
        loose.forEach(function (bit) {
          var a = Number(bit.getAttribute('data-a')), v = Number(bit.getAttribute('data-v'));
          bit.setAttribute('transform', 'translate(' + (Math.cos(a) * v * u * 1.5).toFixed(1) + ' ' + (Math.sin(a) * v * u + 190 * u * u).toFixed(1) + ') rotate(' + (a * 200 * u).toFixed(0) + ')');
          bit.style.opacity = String(1 - u * u);
        });
      }
      if (t < 1) run = requestAnimationFrame(frame); else still();
    }
    run = requestAnimationFrame(frame);
  }
  tabs.forEach(function (tab) { tab.addEventListener('click', function () { turnTo(tab.getAttribute('data-s')); }); });
  acts.strike.addEventListener('click', function () { act('strike'); });
  acts.scrape.addEventListener('click', function () { act('scrape'); });
  acts.fresh.addEventListener('click', function () { Object.keys(scars).forEach(function (stone) { scars[stone] = []; }); turnTo(onBench); });
  board.addEventListener('click', function () { act('strike'); });
  kit.onMotion(still);
  bench.querySelector('.obb-tabs').hidden = false;
  acts.strike.hidden = false;
  turnTo('khadi');
});
