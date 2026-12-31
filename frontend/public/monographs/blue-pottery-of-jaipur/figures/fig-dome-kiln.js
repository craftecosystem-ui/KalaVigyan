BP.figure('fig-dome-kiln', function (fig, kit) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var FROM = '/monographs/blue-pottery-of-jaipur/drawings/piece-';
  var broad = window.matchMedia('(min-width: 768px)');
  var stage = fig.querySelector('.dk-stage');
  var svg = stage.querySelector('svg');
  var piecesLayer = svg.querySelector('[data-pieces]');
  var ringsLayer = svg.querySelector('[data-rings]');
  var blockLayer = svg.querySelector('[data-block]');
  var tray = Array.prototype.slice.call(fig.querySelectorAll('[data-tray] [data-kind]'));
  var emptyButton = fig.querySelector('[data-empty]');
  var lidButton = fig.querySelector('[data-lid-toggle]');
  var fireButton = fig.querySelector('[data-fire]');
  var KINDS = {
    vase: { name: 'vase', w: 18.2, h: 28 },
    bowl: { name: 'bowl', w: 21, h: 11.2 },
    plate: { name: 'plate', w: 25.2, h: 4.2 },
    cup: { name: 'cup', w: 12.6, h: 14 },
    tile: { name: 'tile', w: 9.8, h: 2.8 }
  };
  var PLACES = [
    { id: 'fl', name: 'the floor, left of the centre', x0: 90, x1: 144, y: 250, h: 34, box: [90, 214, 148, 253] },
    { id: 'fr', name: 'the floor, right of the centre', x0: 184, x1: 238, y: 250, h: 34, box: [180, 214, 238, 253] },
    { id: 'l1', name: 'the lower slab, left', x0: 106, x1: 144, y: 210, h: 34, box: [105, 174, 148, 213] },
    { id: 'r1', name: 'the lower slab, right', x0: 184, x1: 224, y: 210, h: 34, box: [180, 174, 224, 213] },
    { id: 'l3', name: 'the upper slab, left', x0: 112, x1: 144, y: 132, h: 30, box: [108, 96, 148, 135] },
    { id: 'r3', name: 'the upper slab, right', x0: 184, x1: 216, y: 132, h: 30, box: [180, 96, 220, 135] },
    { id: 'core', name: 'the open centre', x0: 150, x1: 178, y: 250, h: 150, box: [149, 96, 179, 256], core: true },
    { id: 'l2', name: 'the middle slab, left', x0: 90, x1: 144, y: 170, h: 32, box: [86, 134, 148, 173], added: true },
    { id: 'r2', name: 'the middle slab, right', x0: 184, x1: 238, y: 170, h: 32, box: [180, 134, 242, 173], added: true },
    { id: 'flw', name: 'the floor, by the left wall', x0: 72, x1: 90, y: 250, h: 34, box: [64, 214, 90, 253], added: true },
    { id: 'frw', name: 'the floor, by the right wall', x0: 238, x1: 256, y: 250, h: 34, box: [238, 214, 264, 253], added: true },
    { id: 'l1w', name: 'the lower slab, by the left wall', x0: 76, x1: 106, y: 210, h: 34, box: [72, 174, 105, 213], added: true },
    { id: 'r1w', name: 'the lower slab, by the right wall', x0: 224, x1: 252, y: 210, h: 34, box: [224, 174, 256, 213], added: true }
  ];
  var REST = { fl: ['vase', 'bowl'], fr: ['plate', 'cup'], l1: ['cup', 'cup'], r1: ['bowl', 'tile'], l3: ['vase'], r3: ['cup'], core: [], l2: ['cup', 'cup', 'tile'], r2: ['plate', 'cup'], flw: ['cup'], frw: ['cup'], l1w: ['tile', 'cup'], r1w: ['bowl'] };
  var load = {};
  var lid = 'shut';
  var chosen = null;
  var firing = null;
  var placeButtons = [];

  function cap(text) { return text.charAt(0).toUpperCase() + text.slice(1); }
  function round(n) { return Math.round(n * 100) / 100; }
  function make(name, attributes) {
    var node = document.createElementNS(NS, name);
    Object.keys(attributes).forEach(function (key) { node.setAttribute(key, String(attributes[key])); });
    return node;
  }
  function clear(layer) { while (layer.firstChild) layer.removeChild(layer.firstChild); }
  function reset() { PLACES.forEach(function (place) { load[place.id] = (REST[place.id] || []).slice(); }); }
  function empty() { PLACES.forEach(function (place) { load[place.id] = []; }); }

  function arrange(place, list) {
    var widths = list.map(function (kind) { return KINDS[kind].w; });
    var sum = widths.reduce(function (a, b) { return a + b; }, 0);
    var n = list.length;
    var room = place.x1 - place.x0;
    var xs = [];
    var touch = [];
    if (!n) return { xs: xs, touch: touch };
    if (place.core) return { xs: [164], touch: touch };
    var edge = (room - sum) / (n + 1);
    var x = place.x0;
    if (edge >= 2) {
      x += edge;
      widths.forEach(function (w) { xs.push(x + w / 2); x += w + edge; });
      return { xs: xs, touch: touch };
    }
    if (n === 1) return { xs: [(place.x0 + place.x1) / 2], touch: touch };
    var gap = (room - sum) / (n - 1);
    widths.forEach(function (w) { xs.push(x + w / 2); x += w + gap; });
    if (gap < 2) for (var i = 0; i < n - 1; i += 1) touch.push(i);
    return { xs: xs, touch: touch };
  }

  function words(list) {
    if (!list.length) return 'empty';
    return list.map(function (kind) { return KINDS[kind].name; }).join(', ');
  }

  function cool() {
    if (firing) clearTimeout(firing);
    firing = null;
    svg.classList.remove('is-firing');
    svg.removeAttribute('data-fired');
  }

  function render() {
    cool();
    clear(piecesLayer);
    clear(ringsLayer);
    clear(blockLayer);
    var touching = [];
    PLACES.forEach(function (place, index) {
      var list = load[place.id];
      var laid = arrange(place, list);
      list.forEach(function (kind, i) {
        var group = make('g', { transform: 'translate(' + round(laid.xs[i]) + ' ' + place.y + ')' });
        ['dull', 'fired'].forEach(function (state) {
          group.appendChild(make('image', { 'class': 'pc-' + state, href: FROM + kind + '-' + state + '.webp', x: -16.1, y: -31.64, width: 32.2, height: 35 }));
        });
        piecesLayer.appendChild(group);
      });
      laid.touch.forEach(function (i) {
        var a = KINDS[list[i]];
        var b = KINDS[list[i + 1]];
        var low = Math.min(a.h, b.h);
        ringsLayer.appendChild(make('circle', { 'class': 'ring', cx: round(laid.xs[i] + a.w / 2), cy: round(place.y - low / 2), r: Math.max(6, Math.min(10, low / 2 + 3)) }));
        touching.push({ place: place, a: a.name, b: b.name });
      });
      var label = placeButtons[index] && placeButtons[index].querySelector('.vh');
      if (label) label.textContent = cap(place.name) + ': ' + words(list);
    });
    var blocked = load.core.length > 0;
    svg.setAttribute('data-core', blocked ? 'blocked' : 'open');
    if (blocked) blockLayer.appendChild(make('path', { 'class': 'block' }));
    return { touching: touching, blocked: blocked };
  }

  function fits(place, kind) {
    var list = load[place.id];
    if (place.core) return list.length === 0;
    var sum = list.reduce(function (total, each) { return total + KINDS[each].w; }, 0);
    return sum + KINDS[kind].w <= place.x1 - place.x0;
  }

  function choose(kind) {
    chosen = kind;
    tray.forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-kind') === kind)); });
    if (kind) {
      stage.setAttribute('data-armed', '');
      kit.say('The ' + KINDS[kind].name + ' is chosen. Now choose a place in the kiln.');
    } else {
      stage.removeAttribute('data-armed');
      kit.say('No piece chosen. Choosing a place that holds pieces takes the last one out.');
    }
  }

  function pressPlace(place) {
    var list = load[place.id];
    if (chosen) {
      var kind = KINDS[chosen];
      if (place.core && list.length) { kit.say('The centre already holds a piece.'); return; }
      if (kind.h > place.h) { kit.say('The ' + kind.name + ' is too tall for ' + place.name + '.'); return; }
      if (!fits(place, chosen)) { kit.say('There is no room for the ' + kind.name + ' on ' + place.name + '.'); return; }
      list.push(chosen);
      var result = render();
      if (place.core) {
        kit.say('The ' + kind.name + ' now stands in the open centre, which is left open so heat can move freely. It blocks the centre.');
        return;
      }
      var here = result.touching.filter(function (pair) { return pair.place === place; });
      kit.say('The ' + kind.name + ' is on ' + place.name + '. ' + (here.length ? 'It is pressed against its neighbour: pieces that stick to each other may turn black.' : 'Nothing touches.'));
      return;
    }
    if (list.length) {
      var gone = list.pop();
      render();
      kit.say('The ' + KINDS[gone].name + ' is taken out of ' + place.name + '.');
      return;
    }
    kit.say(cap(place.name) + ' is empty. Choose a piece first.');
  }

  function roving(buttons, pressed) {
    buttons.forEach(function (button, at) {
      button.tabIndex = at === 0 ? 0 : -1;
      button.addEventListener('click', function () { pressed(at); });
      button.addEventListener('keydown', function (event) {
        var last = buttons.length - 1;
        var next = { ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        buttons.forEach(function (each, index) { each.tabIndex = index === next ? 0 : -1; });
        buttons[next].focus();
      });
    });
  }

  var places = document.createElement('div');
  places.setAttribute('role', 'toolbar');
  places.setAttribute('aria-label', 'Places in the kiln');
  PLACES.forEach(function (place) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'dk-place';
    if (place.added) button.setAttribute('data-drawing', '');
    var label = document.createElement('span');
    label.className = 'vh';
    button.appendChild(label);
    places.appendChild(button);
    placeButtons.push(button);
  });
  stage.appendChild(places);

  var stills = svg.querySelector('.stills');
  var stillWords = Array.prototype.map.call(stills.querySelectorAll('text'), function (word, index) {
    return { el: word, beside: [word.getAttribute('x'), word.getAttribute('y')], below: [20, [388, 404, 464, 480, 496, 512][index]] };
  });

  function lay() {
    var view = broad.matches ? [-16, 12, 492, 314] : [-16, 8, 360, 492];
    svg.setAttribute('viewBox', view.join(' '));
    stills.setAttribute('transform', broad.matches ? 'translate(290 -276)' : 'translate(0 42)');
    stills.querySelector('.still-two').setAttribute('transform', broad.matches ? 'translate(0 50)' : 'translate(0 0)');
    stillWords.forEach(function (word) {
      var spot = broad.matches ? word.below : word.beside;
      word.el.setAttribute('x', spot[0]);
      word.el.setAttribute('y', spot[1]);
    });
    PLACES.forEach(function (place, index) {
      var box = place.box;
      var style = placeButtons[index].style;
      style.left = (((box[0] + box[2]) / 2 - view[0]) / view[2] * 100).toFixed(3) + '%';
      style.top = (((box[1] + box[3]) / 2 - view[1]) / view[3] * 100).toFixed(3) + '%';
      style.width = ((box[2] - box[0]) / view[2] * 100).toFixed(3) + '%';
      style.height = ((box[3] - box[1]) / view[3] * 100).toFixed(3) + '%';
    });
    window.dispatchEvent(new Event('resize'));
  }
  broad.addEventListener('change', lay);
  lay();

  roving(placeButtons, function (at) { pressPlace(PLACES[at]); });
  roving(tray, function (at) {
    var kind = tray[at].getAttribute('data-kind');
    choose(chosen === kind ? null : kind);
  });

  emptyButton.addEventListener('click', function () {
    empty();
    render();
    kit.say('The kiln is empty. Choose a piece, then a place.');
  });

  lidButton.addEventListener('click', function () {
    lid = lid === 'shut' ? 'open' : 'shut';
    svg.setAttribute('data-lid', lid);
    lidButton.setAttribute('aria-pressed', String(lid === 'shut'));
    kit.say(lid === 'shut' ? 'The top is closed.' : 'The top is open: it is the kiln’s door and also its chimney.');
  });

  fireButton.addEventListener('click', function () {
    var result = render();
    var count = PLACES.reduce(function (total, place) { return total + load[place.id].length; }, 0);
    if (lid === 'open') { kit.say('Close the top first: the kiln is closed from the top before it is fired.'); return; }
    if (!count) { kit.say('The kiln is empty. Load it first.'); return; }
    svg.getBoundingClientRect();
    svg.setAttribute('data-fired', '');
    if (!kit.reduced()) {
      svg.classList.add('is-firing');
      if (firing) clearTimeout(firing);
      firing = setTimeout(function () { svg.classList.remove('is-firing'); firing = null; }, 5000);
    }
    var said = [result.blocked ? 'A piece blocks the centre, so the heat cannot rise freely through it.' : 'The heat rises through the open centre to every slab.'];
    if (result.touching.length === 1) said.push('One pair of pieces touches: they may turn black.');
    else if (result.touching.length > 1) said.push(result.touching.length + ' pairs of pieces touch: they may turn black.');
    else said.push('No two pieces touch.');
    kit.say('Fired with ' + count + (count === 1 ? ' piece. ' : ' pieces. ') + said.join(' '));
  });

  kit.onMotion(function () {
    if (kit.reduced()) svg.classList.remove('is-firing');
  });

  reset();
  render();
});
