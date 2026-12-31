BP.figure('fig-working-cloth', function (fig, kit) {
  'use strict';
  return kit.need('bench').then(function () {
    var B = window.BP.bench;
    var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
    var list = function (query) { return Array.prototype.slice.call(fig.querySelectorAll(query)); };
    var DID = { harda: 'Harda', wait: 'Days in the sun', wash: 'Wash', pot: 'Red dye pot', vat: 'Indigo vat', yellow: 'Yellow', alum: 'Alum bath' };
    var PASTE = { iron: 'Iron', alum: 'Alum', mud: 'Mud' };
    var BLOCK = { line: 'outline', fill: 'flowers', whole: 'flowers and edge', ground: 'ground' };
    var SHOWN = { iron: B.INK.black, alum: B.INK.paste, mud: B.INK.wet };
    var BATH = { harda: B.INK.yellow, wash: '#8FB4C4', pot: B.INK.red, vat: B.INK.leuco, alum: '#DAD7C8' };
    var CAUSE = {};
    list('[data-cause]').forEach(function (item) { CAUSE[item.getAttribute('data-cause')] = item.querySelector('p'); });
    var stage = one('stage'), still = one('still'), air = one('air');
    var WIDE = 3 * B.CELL, SIZE = stage.clientWidth * Math.min(window.devicePixelRatio || 1, 2) > 640 ? 960 : 640, K = SIZE / WIDE, PAD = 44;
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    canvas.setAttribute('role', 'img');
    var pen = canvas.getContext('2d'), image = pen.createImageData(SIZE, SIZE), out = new Uint32Array(image.data.buffer);
    var weave = new Uint8Array(SIZE * SIZE), flaws = new Uint8Array(SIZE * SIZE), masks = {};
    var steps = [], view = 0, paste = 'alum', block = 'fill', shown = null, blown = 1, even = false, mark = 0, hand = { x: 1.5 * B.CELL, y: 1.5 * B.CELL }, run = 0;

    function dice(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
    function cloth() {
      var roll = dice(1851), warp = [], weft = [], i;
      for (i = 0; i < SIZE; i += 1) { warp.push(roll() * 12); weft.push(roll() * 12); }
      for (var y = 0; y < SIZE; y += 1) for (var x = 0; x < SIZE; x += 1) weave[y * SIZE + x] = 222 + ((x + y) % 4 < 2 ? 9 : 0) + warp[x] * 0.7 + weft[y] * 0.7 + roll() * 6;
    }
    function drawn(paint) {
      var board = document.createElement('canvas');
      board.width = board.height = SIZE;
      var c = board.getContext('2d', { willReadFrequently: true });
      c.scale(K, K);
      c.lineJoin = c.lineCap = 'round';
      paint(c);
      return c.getImageData(0, 0, SIZE, SIZE).data;
    }
    function cracks() {
      var roll = dice(77);
      [[2, 26, 1.5], [1, 60, 1.1]].forEach(function (kind) {
        var data = drawn(function (c) {
          c.lineWidth = kind[2];
          for (var n = 0; n < kind[1]; n += 1) {
            var x = roll() * WIDE, y = roll() * WIDE, turn = roll() * 6.28;
            c.beginPath();
            c.moveTo(x, y);
            for (var s = 0; s < 9; s += 1) { turn += (roll() - 0.5) * 1.3; x += Math.cos(turn) * 9; y += Math.sin(turn) * 9; c.lineTo(x, y); }
            c.stroke();
          }
        });
        for (var i = 0; i < flaws.length; i += 1) if (data[i * 4 + 3] > 120) flaws[i] = Math.max(flaws[i], kind[0]);
      });
    }
    function mask(name) {
      if (masks[name]) return masks[name];
      var side = Math.ceil((B.CELL + 2 * PAD) * K), board = document.createElement('canvas');
      board.width = board.height = side;
      var c = board.getContext('2d', { willReadFrequently: true });
      c.scale(K, K);
      c.translate(PAD, PAD);
      c.lineJoin = 'round';
      if (name === 'ground') {
        c.fillRect(0, 0, B.CELL, B.CELL);
        c.globalCompositeOperation = 'destination-out';
        c.lineWidth = B.LINE;
        var all = new Path2D(B.path(1));
        c.fill(all);
        c.stroke(all);
      } else B.SPOTS.forEach(function (spot) {
        c.save();
        c.translate(spot[0], spot[1]);
        var flower = new Path2D(B.FLOWER);
        if (name !== 'fill') { c.lineWidth = name === 'line' ? B.LINE : B.RIM; c.stroke(flower); }
        if (name === 'line') c.globalCompositeOperation = 'destination-out';
        c.fill(flower);
        c.restore();
      });
      var data = c.getImageData(0, 0, side, side).data, hits = [];
      for (var i = 0; i < side * side; i += 1) if (data[i * 4 + 3] > 127) hits.push(i);
      masks[name] = { side: side, hits: hits };
      return masks[name];
    }
    function straight(at) { return even ? [Math.round(at[0] / B.CELL) * B.CELL, Math.round(at[1] / B.CELL) * B.CELL] : at; }
    function press(move) {
      var m = mask(move.block);
      return function (touch) {
        move.at.forEach(function (where) {
          var at = straight(where), left = Math.round((at[0] - PAD) * K), top = Math.round((at[1] - PAD) * K);
          m.hits.forEach(function (hit) {
            var x = left + hit % m.side, y = top + Math.floor(hit / m.side);
            if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) touch(y * SIZE + x);
          });
        });
      };
    }
    function worked(count) {
      var state = B.bare(new Uint16Array(flaws), 2), lines = [];
      steps.slice(0, count).forEach(function (move) { lines.push(B.step(state, move, move.do === 'print' ? press(move) : null)); });
      return { cloth: state, lines: lines };
    }
    function paint(aired) {
      blown = aired;
      var c = shown.cloth, now = c.table.map(function (p) { return B.rgb(B.mix(B.tone(c, p, true), B.tone(c, p, false), aired)); });
      var red = now.map(function (t) { return t[0]; }), green = now.map(function (t) { return t[1]; }), blue = now.map(function (t) { return t[2]; }), px = c.px;
      for (var i = 0; i < px.length; i += 1) { var w = weave[i], n = px[i]; out[i] = 0xff000000 | (blue[n] * w >> 8) << 16 | (green[n] * w >> 8) << 8 | red[n] * w >> 8; }
      pen.putImageData(image, 0, 0);
      air.value = Math.round(aired * 100);
      one('air-says').textContent = aired < 0.25 ? 'yellow-green' : aired < 0.85 ? 'turning' : 'blue';
    }
    function tell() {
      var c = B.work(steps.slice(0, view)).cloth;
      canvas.setAttribute('aria-label', 'Your cloth after ' + view + (view === 1 ? ' step' : ' steps') + ', if every block lands true: ' + B.words(c) + '.');
    }
    function name(move) { return move.do === 'print' ? PASTE[move.paste] + ', ' + BLOCK[move.block] : DID[move.do]; }
    function say(head, keys, plain) {
      var box = one('said'), bold = document.createElement('b');
      box.textContent = '';
      bold.textContent = head;
      box.appendChild(bold);
      (keys || []).slice(0, 3).forEach(function (key) { box.appendChild(CAUSE[key].cloneNode(true)); });
      if (plain) { var p = document.createElement('p'); p.textContent = plain; box.appendChild(p); }
      box.classList.toggle('is-stop', (keys || []).some(function (key) { return B.STOPS[key]; }));
    }
    function diary() {
      var box = one('diary'), all = B.work(steps).lines;
      box.textContent = '';
      steps.forEach(function (move, at) {
        var item = document.createElement('li'), button = document.createElement('button'), number = document.createElement('b'), text = document.createElement('span');
        button.type = 'button';
        number.textContent = at + 1;
        text.textContent = name(move);
        button.appendChild(number);
        button.appendChild(text);
        if (at + 1 === (mark || view)) button.setAttribute('aria-current', 'step');
        item.classList.toggle('is-later', at + 1 > view);
        item.classList.toggle('is-off', B.STOPS[all[at][0]] === 1);
        button.addEventListener('click', function () { look(at + 1); });
        item.appendChild(button);
        box.appendChild(item);
      });
      one('empty').hidden = steps.length > 0;
      one('move').hidden = !steps.length;
      if (steps.length) one('move-name').textContent = 'Step ' + (mark || view) + ', ' + name(steps[(mark || view) - 1]) + ':';
      one('back').disabled = !steps.length;
      fig.querySelector('[data-shift="-1"]').disabled = (mark || view) < 2;
      fig.querySelector('[data-shift="1"]').disabled = (mark || view) >= steps.length;
      one('even').hidden = !steps.some(function (move) { return move.at && move.at.some(function (at) { return Math.abs(at[0] - Math.round(at[0] / B.CELL) * B.CELL) + Math.abs(at[1] - Math.round(at[1] / B.CELL) * B.CELL) > 1; }); });
    }
    function show(aired) {
      shown = worked(view);
      var fresh = view > 0 && steps[view - 1].do === 'vat' && shown.lines[view - 1][0] !== 'six';
      one('air-box').hidden = !fresh;
      paint(fresh ? aired : 1);
      tell();
      diary();
      return shown.lines[view - 1] || [];
    }
    function look(count) {
      run += 1;
      settle();
      view = count;
      var keys = show(1), row = list('[data-diary] button')[view - 1];
      if (view) say('Step ' + view + ': ' + name(steps[view - 1]), keys);
      if (row) row.focus({ preventScroll: true });
    }
    function settle() {
      mark = 0;
      canvas.style.transform = '';
      if (bath.getAnimations) bath.getAnimations().concat(canvas.getAnimations()).forEach(function (a) { a.cancel(); });
    }
    function breathe(mine) {
      var from = 0;
      function frame(time) {
        if (mine !== run) return;
        from = from || time;
        var part = Math.min((time - from) / 1900, 1);
        paint(part);
        if (part < 1) window.requestAnimationFrame(frame);
      }
      window.requestAnimationFrame(frame);
    }
    function add(move) {
      run += 1;
      settle();
      var mine = run, held = steps.length && steps[steps.length - 1], joined = move.do === 'print' && held && held.do === 'print' && held.paste === move.paste && held.block === move.block;
      if (joined) held.at = held.at.concat(move.at); else steps.push(move);
      view = steps.length;
      var moving = !kit.reduced() && BATH[move.do] && canvas.animate;
      function done() {
        var keys = show(move.do === 'vat' && moving ? 0 : 1);
        say('Step ' + view + ': ' + name(steps[view - 1]), keys);
        if (B.STOPS[keys[0]]) { steps.pop(); view = steps.length; show(1); }
      }
      if (!moving) { done(); return; }
      fig.style.setProperty('--bn-bath', BATH[move.do]);
      ghost.hidden = true;
      bath.animate([{ transform: 'translateY(105%)' }, { transform: 'none', offset: 0.2 }, { transform: 'none', offset: 0.8 }, { transform: 'translateY(105%)' }], { duration: 1500, easing: 'ease-in-out' });
      canvas.animate([{ transform: 'none' }, { transform: 'translateY(104%)', offset: 0.45 }, { transform: 'translateY(104%)', offset: 0.55 }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out' });
      window.setTimeout(function () {
        if (mine !== run) return;
        done();
        if (move.do === 'vat' && steps.length && steps[steps.length - 1] === move) window.setTimeout(function () { breathe(mine); }, 750);
      }, 750);
    }

    var ghost = document.createElement('div'), bath = document.createElement('div');
    ghost.className = 'bn-ghost';
    ghost.hidden = true;
    bath.className = 'bn-bath';
    function load() {
      list('[data-paste]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-paste') === paste)); });
      list('[data-block]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-block') === block)); });
      one('hint').textContent = PASTE[paste] + ' is on the block. Press the cloth where you want it.';
      var tint = SHOWN[paste], use = '<use href="#bn-d1" ';
      ghost.innerHTML = '<svg viewBox="0 0 160 160" aria-hidden="true">' + (block === 'ground' ? '<rect width="160" height="160" fill="' + tint + '" opacity="0.6"/>' : use + (block === 'line' ? 'fill="none" stroke="' + tint + '" stroke-width="5"' : 'fill="' + tint + '"' + (block === 'whole' ? ' stroke="' + tint + '" stroke-width="12"' : '')) + '/>') + '</svg>';
    }
    function hold(x, y) {
      hand = { x: Math.max(0, Math.min(WIDE, x)), y: Math.max(0, Math.min(WIDE, y)) };
      ghost.style.transform = 'translate(' + ((hand.x / B.CELL - 0.5) * 100) + '%,' + ((hand.y / B.CELL - 0.5) * 100) + '%)';
      ghost.hidden = false;
    }
    function place(event) {
      var box = canvas.getBoundingClientRect();
      hold((event.clientX - box.left) / box.width * WIDE, (event.clientY - box.top) / box.height * WIDE);
    }
    function snap(n) { var near = (Math.round(n / B.CELL - 0.5) + 0.5) * B.CELL; return Math.abs(near - n) < 4 ? near : n; }
    function strike() {
      if (!kit.reduced() && ghost.animate) ghost.animate([{ scale: 1.06 }, { scale: 0.98 }, { scale: 1 }], { duration: 220 });
      add({ do: 'print', paste: paste, block: block, at: [[snap(hand.x) - B.CELL / 2, snap(hand.y) - B.CELL / 2]] });
    }
    var down = null;
    stage.addEventListener('pointerdown', function (event) { down = event.pointerId; place(event); });
    stage.addEventListener('pointermove', function (event) { if (event.pointerType === 'mouse' || down === event.pointerId) place(event); });
    stage.addEventListener('pointerup', function (event) { if (down !== event.pointerId) return; down = null; place(event); strike(); if (event.pointerType !== 'mouse') ghost.hidden = true; });
    stage.addEventListener('pointercancel', function () { down = null; ghost.hidden = true; });
    stage.addEventListener('pointerleave', function () { ghost.hidden = true; });
    stage.addEventListener('blur', function () { ghost.hidden = true; });
    stage.addEventListener('keydown', function (event) {
      var far = event.shiftKey ? 3 : B.CELL, by = { ArrowLeft: [-far, 0], ArrowRight: [far, 0], ArrowUp: [0, -far], ArrowDown: [0, far] }[event.key];
      if (by) { event.preventDefault(); hold(hand.x + by[0], hand.y + by[1]); return; }
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); hold(hand.x, hand.y); strike(); }
    });
    list('[data-paste]').forEach(function (b) { b.addEventListener('click', function () { paste = b.getAttribute('data-paste'); load(); }); });
    list('[data-block]').forEach(function (b) { b.addEventListener('click', function () { block = b.getAttribute('data-block'); load(); }); });
    list('[data-do]').forEach(function (b) { b.addEventListener('click', function () { add({ do: b.getAttribute('data-do') }); }); });
    one('fill').addEventListener('click', function () {
      var last = steps[steps.length - 1], done = last && last.do === 'print' && last.paste === paste && last.block === block ? last.at : [];
      var rest = B.all().filter(function (at) { return !done.some(function (was) { return Math.abs(was[0] - at[0]) < 60 && Math.abs(was[1] - at[1]) < 60; }); });
      if (rest.length) add({ do: 'print', paste: paste, block: block, at: rest }); else say('The whole cloth has this print', [], 'Choose another block or paste, or take the cloth to a bath.');
    });
    one('back').addEventListener('click', function () {
      run += 1;
      settle();
      var last = steps[steps.length - 1];
      if (!last) return;
      if (last.at && last.at.length > 1 && last.at.length < 20) last.at = last.at.slice(0, -1); else steps.pop();
      view = steps.length;
      var keys = show(1);
      if (view) say('Back to step ' + view + ': ' + name(steps[view - 1]), keys); else say('A bare cloth', [], 'Take a paste and a block, or choose a bath.');
    });
    one('even').addEventListener('click', function () {
      even = !even;
      one('even').setAttribute('aria-pressed', String(even));
      one('even').textContent = even ? 'Show it with the slip' : 'Show it without the slip';
      run += 1;
      settle();
      show(1);
      say(even ? 'Every block landed true' : 'The blocks as they landed', [], even ? 'The same steps, with no slip of the hand.' : 'Look at the edges, where one print missed the other.');
    });
    list('[data-shift]').forEach(function (b) {
      b.addEventListener('click', function () {
        var by = Number(b.getAttribute('data-shift')), from = mark || view, was = [].concat.apply([], worked(steps.length).lines), held = steps.splice(from - 1, 1)[0];
        run += 1;
        settle();
        if (by) steps.splice(from - 1 + by, 0, held);
        mark = by ? from + by : 0;
        view = steps.length;
        show(1);
        var other = [].concat.apply([], shown.lines).filter(function (key, i, all) { return key !== 'nothing' && was.indexOf(key) < 0 && all.indexOf(key) === i; }).slice(0, 2);
        say(name(held) + (by ? ' is now step ' + mark : ' is taken out'), other, other.length ? '' : 'The cloth above is worked again to its end.');
      });
    });
    air.addEventListener('input', function () { run += 1; settle(); paint(Number(air.value) / 100); });
    list('[data-route]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-route');
        run += 1;
        settle();
        even = false;
        one('even').setAttribute('aria-pressed', 'false');
        one('even').textContent = 'Show it without the slip';
        steps = key ? B.ROUTES[key]() : [];
        view = steps.length;
        show(1);
        if (key) say(b.textContent, [], 'All ' + steps.length + ' steps are in the list. Press one to see the cloth at that moment, then move it or take it out.');
        else say('A bare cloth', [], 'Harda usually comes first. But try it your own way.');
      });
    });

    // On a phone everything one presses follows the cloth, in the cloth's own box, so that the cloth can stay in view.
    var phone = window.matchMedia('(max-width: 767px)'), under = ['.bn-tray', '.bn-air', '.bn-said', '.bn-start', '.bn-under', '.bn-diary'].map(function (part) {
      var box = fig.querySelector(part), home = document.createComment('');
      box.before(home);
      return { box: box, home: home };
    });
    function place() {
      if (phone.matches) stage.after.apply(stage, under.map(function (one) { return one.box; }));
      else under.forEach(function (one) { one.home.after(one.box); });
    }
    phone.addEventListener('change', place);

    cloth();
    cracks();
    place();
    stage.appendChild(canvas);
    stage.appendChild(bath);
    stage.appendChild(ghost);
    stage.tabIndex = 0;
    stage.setAttribute('role', 'application');
    stage.setAttribute('aria-label', 'The cloth. Arrow keys move the block, with Shift a little at a time, and Enter prints.');
    stage.classList.add('is-live');
    list('[data-tools]').forEach(function (box) { box.hidden = false; });
    one('said').hidden = false;
    one('bn').classList.add('is-live');
    load();
    steps = B.ROUTES.museum();
    view = steps.length;
    show(1);
    still.remove();
    say('Finished, and ready to be undone', [], 'Begin with a bare cloth, or press a step in the list to see the cloth at that moment.');
  });
});
