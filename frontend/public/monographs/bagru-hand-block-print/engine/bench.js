(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else { root.BP = root.BP || {}; root.BP.bench = make(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CELL = 160;
  var SPOTS = [[25, 20], [105, 20], [65, 60], [145, 60], [25, 100], [105, 100], [65, 140], [145, 140]];
  var FLOWER = 'M-19.8 -0.9C-19.8 -4.3 -12 -3.4 -6.9 -3.4C-6 -10.3 -4.3 -17.2 0 -22.4C3.4 -25.8 8.6 -23.2 7.7 -19.8C6 -14.6 3.4 -10.3 4.3 -5.2L7.7 -4.3C9.5 -8.6 14.6 -12 18.9 -12C24.1 -10.3 30.1 -6 30.1 0C31 5.2 28.4 13.8 22.4 16.3C17.2 14.6 14.6 8.6 11.2 5.2C7.7 4.3 5.2 4.3 3.4 5.2C5.2 10.3 12 13.8 12 20.6C11.2 26.7 3.4 25.8 0.9 23.2C-3.4 18.1 -4.3 10.3 -5.2 4.3C-10.3 4.3 -18.9 5.2 -19.8 -0.9Z';
  var RIM = 9;
  var LINE = 5;
  var PARTS = ['ground', 'rim', 'line', 'fill'];
  var BLOCKS = { line: ['line'], fill: ['fill'], whole: ['rim', 'line', 'fill'], ground: ['ground', 'rim'] };
  var MOST_DIPS = 6;
  var MUD_TRIPS = 2;
  var INK = {
    cloth: '#F4F2EA', harda: '#E7D48D', cream: '#F0E7D0', stained: '#EBD0C2', black: '#2C1E1D', paste: '#C07F58', red: '#A5301F', brown: '#59393A', mud: '#8F877B', wet: '#5F574D',
    green: '#5B6A35', yellow: '#DDBB4A', leuco: '#A8A94F', blue: ['', '#A9C3DA', '#6F95BB', '#4C739F', '#395A85', '#2D4468', '#253045']
  };
  var STOPS = { again: 1, 'harda-late': 1, nothing: 1, six: 1 };

  function part(weak) { return { iron: 0, alum: 0, aged: false, loose: false, red: 0, brown: false, blue: 0, yellow: 0, fast: false, mud: '', trips: 0, weak: weak || 0, fresh: false }; }
  function bare(px, weaks) {
    var table = [];
    for (var i = 0; i <= (weaks || 0); i += 1) table.push(part(i));
    return { harda: false, washed: false, stained: false, dips: 0, table: table, px: px };
  }
  function parts() { return bare([0, 1, 2, 3].map(function () { return 0; })); }
  function every(cloth, fn) { cloth.table.forEach(fn); }
  function any(cloth, test) { return cloth.table.some(test); }
  function worked(p) { return p.iron || p.alum || p.mud || p.blue || p.yellow || p.red; }

  function stamp(cloth, move, touched, says) {
    var made = {};
    touched(function (at) {
      var from = cloth.px[at];
      if (made[from] === undefined) {
        var p = JSON.parse(JSON.stringify(cloth.table[from]));
        if (move.paste === 'mud') {
          says.push(p.mud ? 'mud-renew' : p.blue ? 'mud-blue' : 'mud-on');
          p.mud = 'wet';
          p.trips = 0;
        } else if (p.mud) says.push('over-mud');
        else {
          if (move.paste === 'iron') { p.iron = cloth.harda ? 2 : 1; says.push(cloth.harda ? 'iron-black' : 'iron-bare'); }
          else { p.alum = cloth.harda ? 2 : 1; says.push(cloth.harda ? 'alum-paste' : 'alum-bare'); }
          p.aged = false;
          p.loose = true;
        }
        made[from] = cloth.table.length;
        made[made[from]] = made[from];
        cloth.table.push(p);
      }
      cloth.px[at] = made[from];
    });
  }
  function fold(cloth) {
    var seen = {}, table = [], used = {}, to = [];
    for (var i = 0; i < cloth.px.length; i += 1) used[cloth.px[i]] = true;
    cloth.table.forEach(function (p, i) {
      if (!used[i]) return;
      var key = JSON.stringify(p);
      if (seen[key] === undefined) { seen[key] = table.length; table.push(p); }
      to[i] = seen[key];
    });
    for (var n = 0; n < cloth.px.length; n += 1) cloth.px[n] = to[cloth.px[n]];
    cloth.table = table;
  }
  var DO = {
    harda: function (cloth, says) {
      if (cloth.harda) { says.push('again'); return; }
      if (any(cloth, worked)) { says.push('harda-late'); return; }
      cloth.harda = true;
      says.push('harda');
    },
    wait: function (cloth, says) {
      var dry = false, age = false;
      every(cloth, function (p) {
        if (p.mud === 'wet') { p.mud = 'dry'; dry = true; }
        if (p.loose && !p.aged) { p.aged = true; age = true; }
      });
      if (age) says.push('age');
      if (dry) says.push('dry');
      if (!age && !dry) says.push('nothing');
    },
    wash: function (cloth, says) {
      var mud = false, rinse = false, early = false, fade = false;
      every(cloth, function (p) {
        if (p.mud) { p.mud = ''; p.trips = 0; mud = true; return; }
        if (p.loose) { if (!p.aged) { if (p.alum) p.alum = 1; early = true; } p.loose = false; rinse = true; }
        if (p.yellow && !p.fast) { p.yellow = 0.18; fade = true; }
      });
      if (mud) says.push('mud-off');
      if (early) says.push('rinse-early'); else if (rinse) says.push('rinse');
      if (fade) says.push('yellow-fades');
      if (!mud && !rinse && !fade) says.push('nothing'); else cloth.washed = true;
    },
    pot: function (cloth, says) {
      var red = false, pale = false, iron = false, black = false, loose = false, mud = false;
      every(cloth, function (p) { if (p.mud) { p.mud = ''; p.trips = 0; mud = true; } });
      every(cloth, function (p) {
        if (p.alum) { p.red = p.alum === 2 ? 1 : 0.45; red = true; if (p.alum < 2) pale = true; }
        if (p.iron === 1) { p.brown = true; iron = true; }
        if (p.iron) black = true;
        if (p.loose) loose = true;
      });
      cloth.stained = true;
      cloth.washed = true;
      if (red) says.push(pale ? 'red-pale' : 'red');
      if (iron) says.push('iron-madder');
      if (!red && !black) says.push('pot-empty');
      if (mud) says.push('mud-hot');
      if (loose) says.push('unrinsed');
    },
    vat: function (cloth, says) {
      if (cloth.dips >= MOST_DIPS) { says.push('six'); return; }
      var wet = false, worn = false, over = false, lines = false;
      cloth.dips += 1;
      cloth.washed = true;
      every(cloth, function (p) {
        if (p.mud) {
          var damp = p.mud === 'wet';
          p.mud = 'dry';
          p.trips += 1;
          if (damp || p.trips > MUD_TRIPS) { p.blue = Math.min(p.blue + 1, MOST_DIPS); if (damp) wet = true; else worn = true; }
          else if (p.weak && p.trips + p.weak > MUD_TRIPS) { p.blue = Math.min(p.blue + 1, MOST_DIPS); lines = true; }
          return;
        }
        if ((p.red || p.brown || p.alum) && !p.blue) over = true;
        p.blue = Math.min(p.blue + 1, MOST_DIPS);
        p.fresh = true;
      });
      says.push(cloth.dips === 1 ? 'vat' : 'deeper');
      if (wet) says.push('mud-wet');
      if (worn) says.push('mud-worn');
      if (over) says.push('no-mud');
      if (lines && !worn && !wet) says.push('cracks');
    },
    yellow: function (cloth, says) {
      var green = false, plain = false, wet = false;
      every(cloth, function (p) {
        if (p.mud === 'wet') { p.mud = ''; p.trips = 0; wet = true; }
        if (p.mud) return;
        p.yellow = 1;
        p.fast = false;
        if (p.blue) green = true; else plain = true;
      });
      if (green) says.push('green');
      if (plain && !green) says.push('yellow');
      if (wet) says.push('rubbed-off');
      if (!green && !plain) says.push('nothing');
    },
    alum: function (cloth, says) {
      var fast = false;
      every(cloth, function (p) { if (p.yellow === 1 && !p.fast) { p.fast = true; fast = true; } });
      says.push(fast ? 'fast' : 'nothing');
    }
  };
  function byPart(move) {
    return function (touch) { BLOCKS[move.block].forEach(function (name) { touch(PARTS.indexOf(name)); }); };
  }
  function step(cloth, move, touched) {
    var says = [];
    every(cloth, function (p) { p.fresh = false; });
    if (move.do === 'print') stamp(cloth, move, touched || byPart(move), says); else DO[move.do](cloth, says);
    fold(cloth);
    return says.filter(function (key, i) { return says.indexOf(key) === i; });
  }
  function work(steps) {
    var cloth = parts();
    var lines = steps.map(function (move) { return step(cloth, move); });
    return { cloth: cloth, lines: lines };
  }

  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function hex(list) { return '#' + list.map(function (n) { n = Math.max(0, Math.min(255, Math.round(n))); return (n < 16 ? '0' : '') + n.toString(16); }).join('').toUpperCase(); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (n, i) { return n + (y[i] - n) * t; })); }
  function over(a, b) { var x = rgb(a), y = rgb(b); return hex(x.map(function (n, i) { return n * y[i] / 255; })); }
  function plain(cloth) {
    if (cloth.stained) return INK.stained;
    if (!cloth.harda) return INK.cloth;
    return cloth.washed ? INK.cream : INK.harda;
  }
  function tone(cloth, p, leuco) {
    if (p.mud) return p.mud === 'wet' ? INK.wet : INK.mud;
    if (p.iron === 2) return INK.black;
    var ground = plain(cloth), colour = ground;
    if (p.brown) colour = INK.brown;
    else if (p.iron === 1) colour = mix(ground, INK.black, 0.14);
    if (p.alum && !p.red) colour = p.alum === 2 ? INK.paste : mix(ground, INK.paste, 0.55);
    if (p.red) colour = p.red === 1 ? INK.red : mix(ground, INK.red, 0.45);
    var dyed = p.red || p.brown || p.alum || p.iron;
    if (p.blue) {
      var blue = INK.blue[p.blue];
      colour = dyed || cloth.stained ? over(colour, blue) : blue;
      if (p.yellow && !dyed) colour = p.yellow === 1 ? INK.green : mix(blue, INK.green, p.yellow);
    } else if (p.yellow) colour = dyed ? over(colour, INK.yellow) : mix(ground, INK.yellow, p.yellow);
    if (leuco && p.fresh) colour = mix(colour, INK.leuco, 0.72);
    return colour;
  }
  var NAMES = [['#F4F2EA', 'white'], ['#E7D48D', 'yellow with harda'], ['#F0E7D0', 'cream'], ['#EBD0C2', 'pinkish cream'], ['#2C1E1D', 'black'], ['#C07F58', 'brown-red paste'], ['#A5301F', 'red'], ['#59393A', 'purple-brown'], ['#8F877B', 'grey mud'], ['#5F574D', 'wet mud'], ['#344967', 'slate blue'], ['#311613', 'dark purple-red'], ['#66798F', 'grey-blue'], ['#5B6A35', 'green'], ['#DDBB4A', 'yellow'], ['#A9C3DA', 'pale sky blue'], ['#6F95BB', 'light blue'], ['#4C739F', 'mid blue'], ['#395A85', 'blue'], ['#2D4468', 'deep blue'], ['#253045', 'the deepest blue'], ['#D2947E', 'pale red'], ['#3A1C1C', 'dark purple-brown']];
  function name(colour) {
    var c = rgb(colour), best = null, near = Infinity;
    NAMES.forEach(function (pair) { var d = rgb(pair[0]).reduce(function (sum, n, i) { return sum + (n - c[i]) * (n - c[i]); }, 0); if (d < near) { near = d; best = pair[1]; } });
    return best;
  }
  function at(cloth, name) { return tone(cloth, cloth.table[cloth.px[PARTS.indexOf(name)]]); }
  function words(cloth) { return 'flowers ' + name(at(cloth, 'fill')) + ', edges ' + name(at(cloth, 'line')) + ', ground ' + name(at(cloth, 'ground')); }
  function patch(cloth, across, slip, href) {
    var many = across || 1, ground = at(cloth, 'ground'), rim = at(cloth, 'rim'), line = at(cloth, 'line'), fill = at(cloth, 'fill'), d = href ? '' : flowerPath(many);
    function layer(colour, wide, move) { return (href ? '<use href="#' + href + '"' : '<path d="' + d + '"') + ' fill="' + colour + '"' + (wide ? ' stroke="' + colour + '" stroke-width="' + wide + '" stroke-linejoin="round"' : '') + (move ? ' transform="translate(' + move[0] + ' ' + move[1] + ')"' : '') + '/>'; }
    var out = '<rect width="' + many * CELL + '" height="' + many * CELL + '" fill="' + ground + '"/>';
    if (rim !== ground) out += layer(rim, RIM);
    if (line !== rim) out += layer(line, LINE);
    if (fill !== line) out += layer(fill, 0, slip);
    return out;
  }
  function flowerPath(many) {
    var numbers = FLOWER.replace(/([A-Z])/g, ' $1 ').trim().split(/\s+/), out = [];
    for (var x = -1; x <= many; x += 1) for (var y = -1; y <= many; y += 1) SPOTS.forEach(function (spot) {
      var cx = x * CELL + spot[0], cy = y * CELL + spot[1], even = true;
      if (cx < -40 || cy < -36 || cx > many * CELL + 28 || cy > many * CELL + 34) return;
      out.push(numbers.map(function (word) { if (/[A-Z]/.test(word)) return word; var n = Math.round((Number(word) + (even ? cx : cy)) * 10) / 10; even = !even; return n; }).join(' '));
    });
    return out.join('');
  }
  function print(block, paste, at) { return { do: 'print', block: block, paste: paste, at: at }; }
  var SLIP = [2.4, -1.6];
  function all(slip) {
    var out = [];
    for (var y = -1; y < 4; y += 1) for (var x = -1; x < 3; x += 1) out.push([x * CELL + (slip ? slip[0] : 0), y * CELL + (slip ? slip[1] : 0)]);
    return out;
  }
  var ROUTES = {
    museum: function () { return [{ do: 'harda' }, print('whole', 'alum', all()), { do: 'wait' }, { do: 'wash' }, { do: 'pot' }, print('fill', 'mud', all(SLIP)), { do: 'wait' }, { do: 'vat' }, { do: 'vat' }, print('fill', 'mud', all(SLIP)), { do: 'wait' }, { do: 'vat' }, { do: 'vat' }, { do: 'wash' }]; },
    journal: function () { return [{ do: 'harda' }, print('line', 'iron', all()), print('fill', 'alum', all()), { do: 'wait' }, { do: 'wash' }, { do: 'pot' }, print('whole', 'mud', all()), { do: 'wait' }, { do: 'vat' }, { do: 'vat' }, { do: 'yellow' }, { do: 'alum' }, { do: 'wash' }]; },
    wrong: function () { return [{ do: 'harda' }, print('line', 'iron', all()), print('fill', 'alum', all()), { do: 'wait' }, { do: 'wash' }, print('whole', 'mud', all()), { do: 'wait' }, { do: 'vat' }, { do: 'vat' }, { do: 'pot' }]; }
  };
  return { CELL: CELL, SPOTS: SPOTS, FLOWER: FLOWER, RIM: RIM, LINE: LINE, SLIP: SLIP, STOPS: STOPS, INK: INK, ROUTES: ROUTES, all: all, bare: bare, step: step, work: work, tone: tone, rgb: rgb, mix: mix, words: words, patch: patch, path: flowerPath };
});
