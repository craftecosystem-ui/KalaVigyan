(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else { root.BP = root.BP || {}; root.BP.cloth = make(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var REGIONS = ['open', 'leaf', 'round', 'petal', 'line'];
  var MUD_TRIPS = 2;
  var MOST_DIPS = 6;
  var BLUES = ['', 'sky', 'blue2', 'blue3', 'blue4', 'blue5', 'blue6'];
  var UNKNOWN = 'No source we found says what happens here, so the step is not worked.';

  function blank() {
    var cloth = { harda: false, rinsed: false, potted: false, dips: 0, trips: { round: 0, leaf: 0 }, part: {} };
    REGIONS.forEach(function (name) { cloth.part[name] = { iron: false, alum: false, mud: false, blue: 0, crack: 0, yellow: false }; });
    return cloth;
  }
  function copy(cloth) { return JSON.parse(JSON.stringify(cloth)); }
  function under(name) { return name === 'petal' || name === 'line' ? 'round' : name; }
  function each(cloth, fn) { REGIONS.forEach(function (name) { fn(cloth.part[name], name); }); }
  function some(cloth, fn) { return REGIONS.some(function (name) { return fn(cloth.part[name], name); }); }
  function printed(part) { return part.iron || part.alum; }
  function no(cloth, says) { return { cloth: cloth, ok: false, says: says + ' ' + UNKNOWN, rules: [] }; }
  function rest(cloth, says, rules) { return { cloth: cloth, ok: false, says: says, rules: rules || [] }; }
  function yes(cloth, says, rules) { return { cloth: cloth, ok: true, says: says, rules: rules }; }

  var DO = {
    harda: function (cloth) {
      if (cloth.harda) return rest(cloth, 'The cloth has had its harda already.', [1]);
      if (some(cloth, function (part) { return printed(part) || part.mud || part.blue || part.yellow; })) return no(cloth, 'Harda after the cloth has been worked.');
      cloth.harda = true;
      return yes(cloth, 'The harda bath leaves a creamish yellow tint.', [1]);
    },
    black: function (cloth) {
      if (cloth.part.line.iron) return rest(cloth, 'The outline is printed already.', [2]);
      if (!cloth.harda) return no(cloth, 'Iron paste on cloth without harda.');
      if (cloth.part.round.mud || some(cloth, function (part) { return part.blue || part.yellow; }) || cloth.potted) return no(cloth, 'Iron paste this late in the work.');
      cloth.part.line.iron = true;
      cloth.rinsed = false;
      return yes(cloth, 'The iron paste meets the harda and the outline is black at once.', [2]);
    },
    red: function (cloth) {
      if (cloth.part.petal.alum) return rest(cloth, 'The petals are printed already.', [3]);
      if (!cloth.harda) return no(cloth, 'Alum paste on cloth without harda.');
      if (cloth.part.round.mud || some(cloth, function (part) { return part.blue || part.yellow; }) || cloth.potted) return no(cloth, 'Alum paste this late in the work.');
      cloth.part.petal.alum = true;
      cloth.rinsed = false;
      return yes(cloth, 'The alum paste goes on the colour of red earth. Its own red is still to come.', [3]);
    },
    wash: function (cloth) {
      if (cloth.part.round.mud || cloth.part.leaf.mud) {
        each(cloth, function (part) { part.mud = false; });
        cloth.trips.round = 0;
        cloth.trips.leaf = 0;
        return yes(cloth, 'The mud softens in the tank and is beaten out. What it covered comes into view.', [12]);
      }
      if (!cloth.potted && !cloth.rinsed && some(cloth, printed)) {
        cloth.rinsed = true;
        return yes(cloth, 'After three or four days’ wait, running water takes away the mordant that did not hold.', [4]);
      }
      return rest(cloth, 'There is nothing here for the water to take away.', []);
    },
    pot: function (cloth) {
      if (cloth.potted) return rest(cloth, 'The cloth has been through the pot.', [5]);
      if (!some(cloth, printed)) return no(cloth, 'The pot with nothing printed for the dye to hold to.');
      if (cloth.part.round.mud || cloth.part.leaf.mud) return no(cloth, 'Mud in the hot pot. The Registry’s journal keeps mud for indigo.');
      if (some(cloth, function (part) { return part.blue || part.yellow; })) return no(cloth, 'The pot after the vat or the yellow.');
      if (!cloth.rinsed) return no(cloth, 'The pot with the loose mordant still on the cloth. The Registry’s journal washes it out first.');
      cloth.potted = true;
      return yes(cloth, 'One dye, two metals: red where the alum was, black where the iron was.', [5]);
    },
    mud: function (cloth) {
      var first = !cloth.part.round.mud;
      if (!first && cloth.part.leaf.mud) return rest(cloth, 'Both mud blocks are on the cloth.', [6]);
      if (first && !cloth.potted && some(cloth, printed)) return no(cloth, 'Mud over paste that has not been through the pot.');
      if (first && (cloth.part.round.blue || cloth.part.round.yellow)) {
        if (!cloth.part.leaf.mud) { cloth.part.leaf.mud = true; cloth.trips.leaf = 0; return yes(cloth, 'Mud on the leaves keeps the colour they have now.', [9]); }
        return rest(cloth, 'The rounds have taken colour already, and mud cannot take it back.', [6]);
      }
      if (first) {
        ['round', 'petal', 'line'].forEach(function (name) { cloth.part[name].mud = true; });
        cloth.trips.round = 0;
        return yes(cloth, 'Mud goes over each flower and its round of bare cloth, to keep the vat out.', [6]);
      }
      cloth.part.leaf.mud = true;
      cloth.trips.leaf = 0;
      return yes(cloth, cloth.part.leaf.blue ? 'Mud on the leaves keeps the blue they have now.' : 'Mud on the leaves keeps the vat out there too.', cloth.part.leaf.blue ? [9] : [6]);
    },
    dip: function (cloth) {
      if (cloth.dips >= MOST_DIPS) return rest(cloth, 'Six dips are the most a cloth is given.', [7]);
      if (some(cloth, function (part) { return part.yellow; })) return no(cloth, 'The vat after the yellow.');
      if (some(cloth, function (part) { return printed(part) && !part.mud; })) return no(cloth, 'The vat over printed black and red with no mud on them.');
      if ((cloth.part.round.mud && cloth.trips.round >= MUD_TRIPS) || (cloth.part.leaf.mud && cloth.trips.leaf >= MUD_TRIPS)) return no(cloth, 'This mud is good for about two trips to the vat, and it has made them (rule 10).');
      cloth.dips += 1;
      ['round', 'leaf'].forEach(function (name) { if (cloth.part[name].mud) cloth.trips[name] += 1; });
      each(cloth, function (part) { if (part.mud) part.crack += 1; else part.blue += 1; });
      if (cloth.dips === 1) return yes(cloth, 'Out of the vat, the air turns the bare cloth pale sky blue.', [7, 8]);
      return yes(cloth, 'Dip ' + cloth.dips + ': wherever there is no mud, the blue is deeper.', cloth.part.round.mud || cloth.part.leaf.mud ? [7, 10] : [7]);
    },
    yellow: function (cloth) {
      if (some(cloth, function (part) { return part.yellow; })) return rest(cloth, 'The yellow is on and fixed.', [11]);
      if (some(cloth, function (part) { return printed(part) && !part.mud; })) return no(cloth, 'Yellow over printed black and red with no mud on them.');
      var blue = cloth.part.open.blue > 0;
      each(cloth, function (part) { if (!part.mud) part.yellow = true; });
      return yes(cloth, blue ? 'Yellow is rubbed over the blue and turns it green. Alum makes the yellow fast.' : 'Yellow is rubbed on, and alum makes it fast. There is no blue under it to turn green.', [11]);
    }
  };

  function step(cloth, tool) {
    if (!DO[tool]) throw new Error('no such step: ' + tool);
    return DO[tool](copy(cloth));
  }
  function work(steps) {
    var cloth = blank();
    var lines = steps.map(function (tool) {
      var done = step(cloth, tool);
      if (done.ok) cloth = done.cloth;
      return { tool: tool, ok: done.ok, says: done.says, rules: done.rules };
    });
    return { cloth: cloth, lines: lines };
  }

  function dyed(part, cloth) {
    if (part.yellow) return part.blue ? 'green' : 'yellow';
    if (part.blue) return BLUES[part.blue];
    if (!cloth.harda) return 'white';
    return cloth.potted || cloth.dips ? 'cream' : 'harda';
  }
  function now(cloth, name) {
    var part = cloth.part[name];
    if (part.mud) return 'mud';
    if (part.iron) return 'black';
    if (part.alum) return cloth.potted ? 'red' : 'paste';
    return dyed(part, cloth);
  }
  function later(cloth, name) {
    var part = cloth.part[name];
    if (part.iron) return 'black';
    if (part.alum) return 'red';
    var tone = dyed(part, cloth);
    return tone === 'harda' ? 'cream' : tone;
  }
  function crack(cloth, name, view) {
    var part = cloth.part[name];
    if (view === 'now' && part.mud) return part.crack ? BLUES[Math.min(part.crack + 1, 6)] : '';
    return part.crack ? BLUES[part.crack] : '';
  }
  function look(cloth, view) {
    var out = { cracks: { round: crack(cloth, 'round', view), leaf: crack(cloth, 'leaf', view) } };
    REGIONS.forEach(function (name) { out[name] = view === 'now' ? now(cloth, name) : later(cloth, name); });
    return out;
  }

  var INK = {
    white: '--dye-cloth', harda: '--dye-harda-dry', cream: '--dye-bgr-cream', black: '--dye-bgr-black', paste: '--dye-bgr-paste', red: '--dye-bgr-red', mud: '--dye-bgr-mud',
    sky: '--dye-bgr-blue-1', blue2: '--dye-bgr-blue-2', blue3: '--dye-bgr-blue-3', blue4: '--dye-bgr-blue-4', blue5: '--dye-bgr-blue-5', blue6: '--dye-bgr-blue-6',
    green: '--dye-bgr-green', yellow: '--dye-bgr-yellow'
  };
  var WORD = {
    white: 'white, not yet treated', harda: 'yellow with harda', cream: 'cream', black: 'black', paste: 'the brown-red of the paste', red: 'red', mud: 'under grey mud',
    sky: 'pale sky blue', blue2: 'light blue', blue3: 'mid blue', blue4: 'blue', blue5: 'deep blue', blue6: 'the deepest blue', green: 'green', yellow: 'yellow'
  };
  function ink(tone) { return 'var(' + INK[tone] + ')'; }

  function f(value) { return String(Math.round(value * 10) / 10); }
  function at(cx, cy, r, a) { return f(cx + r * Math.cos(a)) + ' ' + f(cy + r * Math.sin(a)); }
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function petals(cx, cy, r) {
    var d = '';
    for (var i = 0; i < 8; i += 1) {
      var a = i * Math.PI / 4;
      d += 'M' + at(cx, cy, r * 0.27, a) + 'C' + at(cx, cy, r * 0.55, a - 0.42) + ' ' + at(cx, cy, r * 0.88, a - 0.36) + ' ' + at(cx, cy, r, a) + 'C' + at(cx, cy, r * 0.88, a + 0.36) + ' ' + at(cx, cy, r * 0.55, a + 0.42) + ' ' + at(cx, cy, r * 0.27, a) + 'Z';
    }
    return d;
  }
  function dots(cx, cy, r) {
    var d = '';
    for (var i = 0; i < 8; i += 1) {
      var a = (i + 0.5) * Math.PI / 4;
      var x = cx + r * Math.cos(a);
      var y = cy + r * Math.sin(a);
      d += 'M' + f(x - 2.6) + ' ' + f(y) + 'a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z';
    }
    return d;
  }
  function scallop(cx, cy, r) {
    var n = 16;
    var d = 'M' + at(cx, cy, r, 0);
    for (var i = 0; i < n; i += 1) d += 'Q' + at(cx, cy, r * 1.13, (i + 0.5) * 2 * Math.PI / n) + ' ' + at(cx, cy, r, (i + 1) * 2 * Math.PI / n);
    return d + 'Z';
  }
  function leaf(cx, cy, len, a) {
    var x = cx + len * Math.cos(a);
    var y = cy + len * Math.sin(a);
    return 'M' + at(cx, cy, len * 0.14, a) + 'C' + at(cx, cy, len * 0.5, a - 0.55) + ' ' + at(cx, cy, len * 0.8, a - 0.34) + ' ' + f(x) + ' ' + f(y) + 'C' + at(cx, cy, len * 0.8, a + 0.34) + ' ' + at(cx, cy, len * 0.5, a + 0.55) + ' ' + at(cx, cy, len * 0.14, a) + 'Z';
  }
  function cracks(cx, cy, r, next) {
    var d = '';
    for (var i = 0; i < 3; i += 1) {
      var a = next() * Math.PI * 2;
      var b = a + Math.PI * (0.62 + next() * 0.5);
      var x0 = cx + r * 0.97 * Math.cos(a);
      var y0 = cy + r * 0.97 * Math.sin(a);
      var x1 = cx + r * 0.97 * Math.cos(b);
      var y1 = cy + r * 0.97 * Math.sin(b);
      d += 'M' + f(x0) + ' ' + f(y0);
      var bow = (next() - 0.5) * 34;
      for (var k = 1; k < 13; k += 1) {
        var swell = Math.sin(k / 13 * Math.PI) * bow;
        d += 'L' + f(x0 + (x1 - x0) * k / 13 + (next() - 0.5) * 6 - Math.sin(b) * swell) + ' ' + f(y0 + (y1 - y0) * k / 13 + (next() - 0.5) * 6 + Math.cos(b) * swell);
        if (k === 5) { var fork = a + (next() - 0.5) * 2; d += 'l' + f(Math.cos(fork) * 7) + ' ' + f(Math.sin(fork) * 7) + 'l' + f(Math.cos(fork + 0.5) * 6) + ' ' + f(Math.sin(fork + 0.5) * 6) + 'M' + d.split('L').pop().split('l')[0]; }
      }
      d += 'L' + f(x1) + ' ' + f(y1);
    }
    return d;
  }
  var ROUNDS = [[84, 84], [236, 84], [84, 236], [236, 236]];
  var KNOTS = [[160, 160], [160, 8], [160, 312], [8, 160], [312, 160]];
  var SHAPE = (function () {
    var next = seeded(1729);
    var out = { round: '', petal: '', dots: '', leaf: '', crack: '', vein: '' };
    ROUNDS.forEach(function (c) {
      out.round += scallop(c[0], c[1], 62);
      out.petal += petals(c[0], c[1], 45);
      out.dots += dots(c[0], c[1], 46) + dots(c[0], c[1], 5.5).slice(0, 0) + 'M' + f(c[0] - 6) + ' ' + f(c[1]) + 'a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z';
      out.crack += cracks(c[0], c[1], 62, next);
    });
    KNOTS.forEach(function (c) {
      for (var i = 0; i < 4; i += 1) {
        var a = Math.PI / 4 + i * Math.PI / 2;
        out.leaf += leaf(c[0], c[1], 52, a);
        out.vein += 'M' + at(c[0], c[1], 24, a - 0.24) + 'L' + at(c[0], c[1], 28, a) + 'L' + at(c[0], c[1], 27, a + 0.25);
      }
    });
    return out;
  })();
  function patch(tones) {
    var mudRound = tones.round === 'mud';
    var out = '<rect width="320" height="320" style="fill:' + ink(tones.open) + '"/>';
    out += '<path d="' + SHAPE.leaf + '" style="fill:' + ink(tones.leaf) + '"/>';
    if (tones.cracks.leaf) out += '<path d="' + SHAPE.vein + '" style="fill:none;stroke:' + ink(tones.cracks.leaf) + ';stroke-width:1.1"/>';
    if (tones.round !== tones.open) out += '<path d="' + SHAPE.round + '" style="fill:' + ink(tones.round) + '"/>';
    if (!mudRound) {
      if (tones.petal !== tones.round) out += '<path d="' + SHAPE.petal + '" style="fill:' + ink(tones.petal) + '"/>';
      if (tones.line !== tones.round) out += '<path d="' + SHAPE.petal + '" style="fill:none;stroke:' + ink(tones.line) + ';stroke-width:2.6;stroke-linejoin:round"/><path d="' + SHAPE.dots + '" style="fill:' + ink(tones.line) + '"/>';
    }
    if (tones.cracks.round) out += '<path d="' + SHAPE.crack + '" style="fill:none;stroke:' + ink(tones.cracks.round) + ';stroke-width:' + (mudRound ? '1.5' : '1') + ';stroke-linejoin:round"/>';
    return out;
  }
  function words(tones) {
    var parts = ['open ground ' + WORD[tones.open], 'leaves ' + WORD[tones.leaf]];
    if (tones.round === 'mud') parts.push('flowers and rounds under grey mud');
    else parts.push('rounds ' + WORD[tones.round], 'petals ' + (tones.petal === tones.round ? 'not printed' : WORD[tones.petal]), 'outlines ' + (tones.line === tones.round ? 'not printed' : WORD[tones.line]));
    if (tones.cracks.round) parts.push('fine blue lines where the mud cracked');
    return parts.join(', ');
  }

  return {
    REGIONS: REGIONS, REGISTRY: ['harda', 'black', 'red', 'wash', 'pot', 'mud', 'dip', 'mud', 'yellow', 'wash'],
    blank: blank, step: step, work: work, look: look, patch: patch, words: words, ink: ink, SHAPE: SHAPE, WORD: WORD
  };
});
