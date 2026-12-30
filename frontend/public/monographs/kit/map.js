(function () {
  'use strict';
  if (window.KVMap) return;
  var NS = 'http://www.w3.org/2000/svg', DATA = '/monographs/kit/india.json';
  var ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var FLIGHT_MS = 1300, NEAREST = 6, MARK_PX = 20, REACH_PX = 30, GAP = 10;
  var still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var asked = null, count = 0;

  function reduced() { return still.matches || document.documentElement.getAttribute('data-reduced-motion') === 'true'; }
  function clamp(low, value, high) { return Math.max(low, Math.min(high, value)); }
  function make(name, attributes, parent) {
    var el = document.createElementNS(NS, name);
    Object.keys(attributes || {}).forEach(function (key) { el.setAttribute(key, attributes[key]); });
    if (parent) parent.appendChild(el);
    return el;
  }
  function button(text, className) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.textContent = text;
    return el;
  }
  function decoded(doc) {
    [{ rings: doc.around }].concat(doc.states).forEach(function (state, index) {
      var x = 0, y = 0, points = state.rings.map(function (text) {
        var at = 0, ring = [];
        function next() {
          var shift = 0, sum = 0, value;
          do { value = ALPHABET.indexOf(text[at++]); sum |= (value & 31) << shift; shift += 5; } while (value > 31);
          return sum & 1 ? ~(sum >> 1) : sum >> 1;
        }
        while (at < text.length) { x += next(); y += next(); ring.push([x / doc.scale, y / doc.scale]); }
        return ring;
      });
      if (index) state.points = points; else doc.near = points;
    });
    return doc;
  }
  function india() {
    asked = asked || fetch(DATA).then(function (answer) {
      if (!answer.ok) throw new Error('the outline of India did not load');
      return answer.json();
    }).then(decoded);
    asked.catch(function () { asked = null; });
    return asked;
  }
  function mercator(latitude) { return Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360)); }
  function placing(geo, kind) {
    var up = kind === 'mercator' ? mercator : function (latitude) { return latitude; };
    var kx = (geo[6] - geo[2]) / (geo[4] - geo[0]), ky = (geo[7] - geo[3]) / (up(geo[5]) - up(geo[1]));
    return function (longitude, latitude) { return [geo[2] + (longitude - geo[0]) * kx, geo[3] + (up(latitude) - up(geo[1])) * ky]; };
  }

  var CSS = '.kvm-stage{touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none}.kvm-stage.is-held{cursor:grabbing}.kvm-stage:focus-visible{outline:3px solid var(--indigo);outline-offset:2px}'
    + '.kvm-stage.is-taken{box-shadow:0 0 0 2px var(--indigo)}'
    + '.kvm-land path{fill:var(--map-land);stroke:var(--map-border-state);stroke-width:1;stroke-linejoin:round;vector-effect:non-scaling-stroke}.kvm-land path.is-own{fill:color-mix(in srgb,var(--terracotta) 16%,var(--map-land));stroke:var(--terracotta);stroke-width:1.6}'
    + '.kvm-land .kvm-around{fill:var(--map-land-foreign);stroke:var(--map-border-intl);stroke-width:.6}.kvm-sea{fill:var(--map-water)}.kvm-frame{fill:none;stroke:var(--terracotta);stroke-width:1.6;vector-effect:non-scaling-stroke}'
    + '.kvm-names text{font-family:var(--font-ui);font-weight:500;fill:var(--map-label-minor);stroke:var(--map-label-halo);paint-order:stroke;stroke-linejoin:round;text-anchor:middle}.kvm-names text.is-own{font-weight:600;fill:var(--map-label)}.kvm-names text.is-place{font-weight:700;fill:var(--map-label)}'
    + '.kvm-over .kvm-dot{fill:var(--terracotta);stroke:var(--map-label-halo);stroke-width:2.4px;vector-effect:non-scaling-stroke}.kvm-over .kvm-dot.is-district{fill:none;stroke:var(--terracotta)}'
    + '.kvm-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-top:12px}.kvm-set{display:flex;flex-wrap:wrap;row-gap:4px;min-width:0}'
    + '.kvm-key{min-height:44px;min-width:44px;margin:0 0 0 -1px;padding:4px 12px;border:1px solid var(--rule-strong);background:var(--raised);color:var(--ink-1);font:600 var(--text-label)/1.25 var(--font-ui);cursor:pointer;text-align:center}'
    + '.kvm-key:hover{background:var(--indigo-wash)}.kvm-key:focus-visible{outline:3px solid var(--indigo);outline-offset:2px;position:relative;z-index:1}.kvm-key[aria-pressed="true"]{background:var(--indigo-wash);box-shadow:inset 0 0 0 2px var(--indigo)}'
    + '.kvm-key.is-main{margin:0;border-color:var(--indigo);background:var(--indigo);color:var(--ground)}.kvm-key.is-main[aria-pressed="true"]{background:var(--indigo-wash);color:var(--ink-1)}.kvm-key[disabled]{opacity:.45;cursor:default}'
    + '.kvm-said{margin:6px 0 0!important;max-width:none!important;font:400 var(--text-label)/1.45 var(--font-ui)!important;color:var(--ink-2)!important}.kvm-hear{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
    + '@media print{.kvm-bar,.kvm-said{display:none}}';
  function dressed() {
    if (document.getElementById('kvm-style')) return;
    var style = document.createElement('style');
    style.id = 'kvm-style';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function steadied(own, perPx) {
    var into = own.getCTM().inverse(), marks = [], words = [];
    function placedIn(el) {
      var box = el.getBBox(), m = into.multiply(el.getCTM());
      var corners = [[box.x, box.y], [box.x + box.width, box.y], [box.x, box.y + box.height], [box.x + box.width, box.y + box.height]].map(function (p) { return [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]; });
      var xs = corners.map(function (p) { return p[0]; }), ys = corners.map(function (p) { return p[1]; });
      return { el: el, left: Math.min.apply(0, xs), right: Math.max.apply(0, xs), top: Math.min.apply(0, ys), bottom: Math.max.apply(0, ys) };
    }
    Array.prototype.forEach.call(own.querySelectorAll('text, circle, ellipse, rect, path, polygon, line, polyline, use, image'), function (el) {
      if (el.closest('defs, clipPath, mask, pattern, symbol, marker') || (el.parentNode.closest && el.parentNode.closest('text'))) return;
      var spot;
      try { spot = placedIn(el); } catch (error) { return; }
      var word = el.tagName === 'text', wide = (spot.right - spot.left) / perPx, high = (spot.bottom - spot.top) / perPx;
      if (word) { if (wide || high) words.push(spot); return; }
      if ((wide || high) && wide <= MARK_PX && high <= MARK_PX && el.tagName !== 'line' && el.tagName !== 'polyline' && !el.closest('[data-kvm-ground]')) { marks.push(spot); return; }
      var look = getComputedStyle(el);
      if (look.stroke === 'none' || look.vectorEffect === 'non-scaling-stroke') return;
      el.style.strokeWidth = 'calc(' + parseFloat(look.strokeWidth) + 'px * var(--kvm-z, 1))';
      if (look.strokeDasharray !== 'none') el.style.strokeDasharray = look.strokeDasharray.split(',').map(function (part) { return 'calc(' + parseFloat(part) + 'px * var(--kvm-z, 1))'; }).join(', ');
    });
    marks.forEach(function (spot) { spot.x = (spot.left + spot.right) / 2; spot.y = (spot.top + spot.bottom) / 2; });
    marks.forEach(function (spot) {
      var host = marks.filter(function (other) { return Math.abs(other.x - spot.x) / perPx < 4 && Math.abs(other.y - spot.y) / perPx < 4; })[0];
      spot.x = host.x; spot.y = host.y;
    });
    words.forEach(function (spot) {
      var best = null, far = REACH_PX;
      marks.forEach(function (mark) {
        var dx = Math.max(spot.left - mark.x, 0, mark.x - spot.right), dy = Math.max(spot.top - mark.y, 0, mark.y - spot.bottom), gap = Math.sqrt(dx * dx + dy * dy) / perPx;
        if (gap < far) { far = gap; best = mark; }
      });
      spot.x = best ? best.x : (spot.left + spot.right) / 2;
      spot.y = best ? best.y : (spot.top + spot.bottom) / 2;
    });
    return marks.concat(words).map(function (spot) {
      var back = into.multiply(spot.el.parentNode.getCTM()).inverse();
      return { el: spot.el, base: spot.el.getAttribute('transform') || '', x: back.a * spot.x + back.c * spot.y + back.e, y: back.b * spot.x + back.d * spot.y + back.f };
    });
  }

  function attach(stage, options) {
    if (stage.hasAttribute('data-kvm')) return Promise.resolve(null);
    stage.setAttribute('data-kvm', '');
    return india().then(function (doc) { return drawn(stage, options, doc); }, function (error) { stage.removeAttribute('data-kvm'); throw error; });
  }

  function drawn(stage, o, doc) {
    dressed();
    count += 1;
    var svg = o.svg || (stage.tagName.toLowerCase() === 'svg' ? stage : stage.querySelector('svg')), camera = o.camera || null, places = [].concat(o.place), place = places[0], within = places.map(function (one) { return one.state; }).filter(function (name, index, all) { return all.indexOf(name) === index; });
    var first = camera ? camera.get() : svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
    var home = (o.home || first).slice(), aspect = home[3] / home[2], at = placing(o.geo, o.projection), spots = places.map(function (one) { return at(one.at[0], one.at[1]); });
    var now = first.slice(), run = 0, here = -1, held = null, fingers = {}, spread = 0, taken = false, settle = 0;
    var ready = svg.querySelector(':scope > [data-kvm-own]'), own = o.own === false ? null : ready || make('g', { 'class': 'kvm-own' });
    if (own && !ready) {
      Array.prototype.slice.call(svg.childNodes).forEach(function (node) { if (!/^(title|desc|defs|style)$/i.test(node.nodeName)) own.appendChild(node); });
      svg.appendChild(own);
    }
    var under = make('g', { 'class': 'kvm-land', 'aria-hidden': 'true' }), over = make('g', { 'class': 'kvm-over', 'aria-hidden': 'true' });
    var holder = own || o.before || svg.querySelector(':scope > :not(title):not(desc):not(defs):not(style)');
    [under, over].forEach(function (el) { el.setAttribute('data-drawing', 'map'); });
    svg.insertBefore(under, holder && holder.parentNode === svg ? holder : null);
    svg.appendChild(over);
    over.style.pointerEvents = 'none';
    make('rect', { 'class': 'kvm-sea', x: -1e6, y: -1e6, width: 2e6, height: 2e6 }, under);
    function drawing(rings) { return rings.map(function (ring) { return 'M' + ring.map(function (p) { var q = at(p[0], p[1]); return q[0].toFixed(2) + ' ' + q[1].toFixed(2); }).join('L') + 'Z'; }).join(''); }
    make('path', { d: drawing(doc.near), 'fill-rule': 'evenodd', 'class': 'kvm-around' }, under);
    doc.states.forEach(function (state) {
      make('path', { d: drawing(state.points), 'fill-rule': 'evenodd', 'class': within.indexOf(state.name) > -1 ? 'is-own' : '' }, under);
    });
    var frame = make('rect', { 'class': 'kvm-frame', x: home[0], y: home[1], width: home[2], height: home[3] }, over);
    var dots = places.map(function (one, index) { return make('circle', { 'class': 'kvm-dot' + (one.district ? ' is-district' : ''), cx: spots[index][0], cy: spots[index][1] }, over); }), names = make('g', { 'class': 'kvm-names' }, over);

    function boxed(west, south, east, north, room) {
      var a = at(west, north), b = at(east, south), w = b[0] - a[0], h = b[1] - a[1], wide = Math.max(w, h / aspect) * room;
      return [(a[0] + b[0]) / 2 - wide / 2, (a[1] + b[1]) / 2 - wide * aspect / 2, wide, wide * aspect];
    }
    function whole(step) {
      if (step.view) return step.view.length === 4 ? step.view : [step.view[0], step.view[1], step.view[2], step.view[2] * aspect];
      if (step.start) return home;
      var state = step.state && doc.states.filter(function (one) { return one.name === step.state; })[0], box = step.box || (state && state.box) || doc.box;
      return boxed(box[0], box[1], box[2], box[3], 1.08);
    }
    var steps = [{ name: o.button || 'On the map of India', said: 'India' }].concat(o.steps || within.slice(0, 3).map(function (name) { return { name: name, state: name }; }).concat([{ name: o.homeName || 'This map', start: true }]));
    var views = steps.map(whole), widest = views[0][2] * 1.15, nearest = Math.min(home[2] / (o.nearest || NEAREST), Math.min.apply(0, views.map(function (view) { return view[2]; })));
    var limits = [Math.min(views[0][0], home[0]), Math.min(views[0][1], home[1]), Math.max(views[0][0] + views[0][2], home[0] + home[2]), Math.max(views[0][1] + views[0][3], home[1] + home[3])];
    var items = [];

    function px() { return (svg.getBoundingClientRect().width || 600); }
    function kept(view) {
      var w = clamp(nearest, view[2], widest), h = w * aspect, cx = clamp(limits[0], view[0] + view[2] / 2, limits[2]), cy = clamp(limits[1], view[1] + view[3] / 2, limits[3]);
      return [cx - w / 2, cy - h / 2, w, h];
    }
    function draw(view) {
      now = view;
      var ratio = view[2] / home[2], k = view[2] / px(), far = o.fade || [1.6, 3];
      if (camera) camera.set(view); else svg.setAttribute('viewBox', view.map(function (n) { return n.toFixed(3); }).join(' '));
      if (own) {
        own.style.setProperty('--kvm-z', ratio.toFixed(4));
        own.style.setProperty('--k', (home[2] / px()).toFixed(4));
        own.style.opacity = clamp(0, (far[1] - ratio) / (far[1] - far[0]), 1);
        own.style.pointerEvents = ratio > 1.4 ? 'none' : '';
        var z = Math.min(ratio, 1.6).toFixed(4), faint = clamp(0, (1.7 - ratio) / 0.4, 1);
        items.forEach(function (item) {
          item.el.setAttribute('transform', 'translate(' + item.x.toFixed(2) + ' ' + item.y.toFixed(2) + ') scale(' + z + ') translate(' + (-item.x).toFixed(2) + ' ' + (-item.y).toFixed(2) + ') ' + item.base);
          if (item.el.tagName === 'text') item.el.style.opacity = faint < 1 ? faint : '';
        });
      } else (o.fades || []).forEach(function (el) { el.style.opacity = clamp(0, (far[1] - ratio) / (far[1] - far[0]), 1); });
      var out = o.quiet ? !o.quiet(view) : ratio > 1.35;
      frame.style.display = out && home[2] / k > 26 ? '' : 'none';
      dots.forEach(function (dot, index) {
        dot.style.display = out ? '' : 'none';
        dot.setAttribute('r', (places[index].district ? 9 : 6) * k);
      });
      names.style.display = 'none';
      window.clearTimeout(settle);
      settle = window.setTimeout(function () { name(out, k); }, 60);
      minus.disabled = view[2] >= widest * 0.999;
      plus.disabled = view[2] <= nearest * 1.001;
      if (o.moved) o.moved(view, ratio);
    }
    function name(out, k) {
      while (names.firstChild) names.removeChild(names.firstChild);
      if (!out) return;
      names.style.display = '';
      var size = 13 * (parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1) * k, taken = spots.map(function (spot) { return [spot[0] - 9 * k, spot[1] - 9 * k, spot[0] + 9 * k, spot[1] + 9 * k]; });
      function free(box) { return box[0] > now[0] + 4 * k && box[2] < now[0] + now[2] - 4 * k && box[1] > now[1] + 4 * k && box[3] < now[1] + now[3] - 4 * k && taken.every(function (other) { return box[2] < other[0] || box[0] > other[2] || box[3] < other[1] || box[1] > other[3]; }); }
      function put(text, kind, spots, room) {
        var el = make('text', { 'class': kind, 'font-size': size, 'stroke-width': 3.4 * k }, names);
        el.textContent = text;
        var w = el.getComputedTextLength(), pad = 3 * k;
        if (room && w > room) { names.removeChild(el); return; }
        for (var i = 0; i < spots.length; i += 1) {
          var side = spots[i][2] || 0, cx = spots[i][0] + side * w / 2, cy = spots[i][1], box = [cx - w / 2 - pad, cy - size * 0.62, cx + w / 2 + pad, cy + size * 0.62];
          if (free(box)) { el.setAttribute('x', cx); el.setAttribute('y', cy + size * 0.34); taken.push(box); return; }
        }
        names.removeChild(el);
      }
      var half = home[2] / 2, gap = Math.max(GAP * k + 4 * k, 0), framed = frame.style.display !== 'none';
      places.forEach(function (one, index) {
      var spot = spots[index], side = framed ? half + 6 * k : gap, mid = framed ? [home[0] + half, home[1] + home[3] / 2] : spot, tall = framed ? home[3] / 2 + 12 * k : 20 * k;
      if (places.length > 1) { put(one.name, 'is-place', [[spot[0] + gap, spot[1], 1], [spot[0] - gap, spot[1], -1], [spot[0], spot[1] + 20 * k], [spot[0], spot[1] - 20 * k]]); return; }
      put(one.name + (one.district && !/district$/.test(one.name) ? ' district' : ''), 'is-place', [[mid[0] + side, spot[1], 1], [mid[0] - side, spot[1], -1], [mid[0], mid[1] + tall], [mid[0], mid[1] - tall], [spot[0] + gap, spot[1], 1], [spot[0], spot[1] + 20 * k]]);
      });
      doc.states.slice().sort(function (a, b) { return (within.indexOf(b.name) > -1) - (within.indexOf(a.name) > -1) || (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]) - (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]); }).forEach(function (state) {
        var p = at(state.at[0], state.at[1]), a = at(state.box[0], state.box[3]), b = at(state.box[2], state.box[1]), h = (b[1] - a[1]) / 5, w = (b[0] - a[0]) / 6;
        put(state.name, within.indexOf(state.name) > -1 ? 'is-own' : '', [[p[0], p[1]], [p[0], p[1] - h], [p[0], p[1] + h], [p[0] - w, p[1]], [p[0] + w, p[1]], [p[0], p[1] + 2 * h], [p[0], p[1] - 2 * h]], (b[0] - a[0]) * 0.92);
      });
    }
    function mark(step) {
      here = step;
      keys.forEach(function (key, index) { key.setAttribute('aria-pressed', String(index === step)); });
      if (o.stepped) o.stepped(step, step < 0 ? null : steps[step]);
    }
    function fly(to, done) {
      run += 1;
      var mine = run, from = now.slice(), start = 0, ratio = to[2] / from[2];
      if (reduced()) { draw(to); if (done) done(); return; }
      var a = [from[0] + from[2] / 2, from[1] + from[3] / 2], b = [to[0] + to[2] / 2, to[1] + to[3] / 2];
      function beat(time) {
        if (mine !== run) return;
        start = start || time;
        var t = Math.min((time - start) / FLIGHT_MS, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, w = from[2] * Math.pow(ratio, e), along = Math.abs(ratio - 1) < 0.01 ? e : (w - from[2]) / (to[2] - from[2]);
        draw([a[0] + (b[0] - a[0]) * along - w / 2, a[1] + (b[1] - a[1]) * along - w * aspect / 2, w, w * aspect]);
        if (t < 1) window.requestAnimationFrame(beat); else { draw(to); if (done) done(); }
      }
      window.requestAnimationFrame(beat);
    }
    function took() { run += 1; if (here !== -1) mark(-1); if (o.taken) o.taken(); }
    function go(step) {
      if (o.taken) o.taken();
      mark(step);
      hear.textContent = 'The map shows ' + (steps[step].said || steps[step].name) + '.';
      fly(views[step]);
    }
    function back() {
      if (o.taken) o.taken();
      mark(starts);
      hear.textContent = 'The map is back at the start.';
      fly(home);
      if (o.back) o.back();
    }
    function near(by, x, y) {
      var fx = x === undefined ? 0.5 : x, fy = y === undefined ? 0.5 : y, w = clamp(nearest, now[2] * by, widest), h = w * aspect;
      return kept([now[0] + (now[2] - w) * fx, now[1] + (now[3] - h) * fy, w, h]);
    }

    var starts = steps.reduce(function (found, step, index) { return step.start ? index : found; }, -1);
    var bar = document.createElement('div'), set = document.createElement('div'), sizes = document.createElement('div'), hear = document.createElement('p'), said = document.createElement('p');
    [bar, hear, said].forEach(function (el) { el.setAttribute('data-drawing', 'map'); });
    bar.className = 'kvm-bar'; set.className = sizes.className = 'kvm-set'; hear.className = 'kvm-hear'; said.className = 'kvm-said';
    set.setAttribute('role', 'group'); set.setAttribute('aria-label', 'From India to the place');
    sizes.setAttribute('role', 'group'); sizes.setAttribute('aria-label', 'Nearer or farther');
    hear.setAttribute('role', 'status');
    var keys = steps.map(function (step, index) {
      var key = button(step.name, 'kvm-key' + (index ? '' : ' is-main'));
      key.setAttribute('aria-pressed', 'false');
      key.addEventListener('click', function () { go(index); });
      (index ? set : bar).appendChild(key);
      return key;
    });
    if (set.firstChild) bar.appendChild(set);
    var plus = button('+', 'kvm-key'), minus = button('−', 'kvm-key'), rest = button('Back to the start', 'kvm-key');
    plus.setAttribute('aria-label', 'Nearer, on the map of India'); minus.setAttribute('aria-label', 'Farther, on the map of India');
    plus.addEventListener('click', function () { took(); fly(near(0.6)); });
    minus.addEventListener('click', function () { took(); fly(near(1 / 0.6)); });
    rest.addEventListener('click', back);
    if (o.sizes !== false) { sizes.appendChild(minus); sizes.appendChild(plus); bar.appendChild(sizes); }
    bar.appendChild(rest);
    said.textContent = (window.matchMedia('(pointer: coarse)').matches ? 'Drag the map sideways; two fingers bring it nearer. ' : 'Drag the map. Press it once, and the wheel brings it nearer. ') + doc.credit;
    var after = o.after || stage;
    after.parentNode.insertBefore(bar, after.nextSibling);
    bar.parentNode.insertBefore(hear, bar.nextSibling);
    bar.parentNode.insertBefore(said, hear.nextSibling);

    stage.classList.add('kvm-stage');
    if (!stage.hasAttribute('tabindex')) stage.tabIndex = 0;
    if (!stage.hasAttribute('role') || stage.getAttribute('role') === 'img') { if (stage !== svg) stage.setAttribute('role', 'group'); }
    if (stage !== svg && !stage.hasAttribute('aria-label')) stage.setAttribute('aria-label', 'The map. Arrow keys move it, plus and minus change its size, 0 goes back to the start.');

    function take(yes) { taken = yes; stage.classList.toggle('is-taken', yes); }
    function touching() { return Object.keys(fingers); }
    function apart() {
      var two = touching().map(function (id) { return fingers[id]; }), box = svg.getBoundingClientRect();
      return { gap: Math.hypot(two[0][0] - two[1][0], two[0][1] - two[1][1]), x: ((two[0][0] + two[1][0]) / 2 - box.left) / box.width, y: ((two[0][1] + two[1][1]) / 2 - box.top) / box.height };
    }
    if (!o.ownDrag) {
      stage.addEventListener('pointerdown', function (event) {
        if (event.button || event.target.closest('button, a, input, summary')) return;
        fingers[event.pointerId] = [event.clientX, event.clientY];
        if (touching().length === 2) { held = null; spread = apart().gap; run += 1; return; }
        held = { id: event.pointerId, x: event.clientX, y: event.clientY, view: now.slice(), moved: false };
        if (event.pointerType === 'mouse') take(true);
      });
      stage.addEventListener('pointermove', function (event) {
        if (fingers[event.pointerId]) fingers[event.pointerId] = [event.clientX, event.clientY];
        if (touching().length === 2 && spread) {
          var both = apart();
          if (Math.abs(both.gap - spread) > 2) { took(); draw(near(spread / Math.max(both.gap, 1), both.x, both.y)); spread = both.gap; }
          return;
        }
        if (!held || held.id !== event.pointerId) return;
        var dx = event.clientX - held.x, dy = event.clientY - held.y;
        if (!held.moved && Math.hypot(dx, dy) < 5) return;
        if (!held.moved) { held.moved = true; took(); stage.classList.add('is-held'); try { stage.setPointerCapture(event.pointerId); } catch (error) { held.id = event.pointerId; } }
        var k = now[2] / px();
        draw(kept([held.view[0] - dx * k, held.view[1] - dy * k, now[2], now[3]]));
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (kind) {
        stage.addEventListener(kind, function (event) {
          if (kind === 'pointerleave' && held && held.moved) return;
          delete fingers[event.pointerId];
          spread = 0;
          if (held && held.id === event.pointerId) held = null;
          stage.classList.remove('is-held');
          if (kind === 'pointerleave' && event.pointerType === 'mouse') take(false);
        });
      });
      stage.addEventListener('keydown', function (event) {
        if (event.target !== stage || event.ctrlKey || event.metaKey || event.altKey) return;
        var by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (event.key === 'Escape') { take(false); return; }
        if (!by && !/^[-+=_0]$/.test(event.key)) return;
        event.preventDefault();
        if (event.key === '0') { back(); return; }
        took();
        draw(by ? kept([now[0] + by[0] * now[2] * 0.12, now[1] + by[1] * now[3] * 0.12, now[2], now[3]]) : near(/[+=]/.test(event.key) ? 0.75 : 1 / 0.75));
      });
    }
    stage.addEventListener('touchmove', function (event) { if (event.touches.length > 1) event.preventDefault(); }, { passive: false });
    if (o.ownDrag) {
      stage.addEventListener('pointerdown', function (event) { if (event.pointerType === 'mouse') take(true); });
      stage.addEventListener('pointerleave', function () { take(false); });
      stage.addEventListener('keydown', function (event) { if (event.key === 'Escape') take(false); });
    }
    stage.addEventListener('wheel', function (event) {
      if (!taken) return;
      event.preventDefault();
      var box = svg.getBoundingClientRect();
      took();
      draw(near(Math.exp(clamp(-60, event.deltaY, 60) * 0.004), (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height));
    }, { passive: false });
    window.addEventListener('beforeprint', function () { run += 1; draw(home); });
    if ('ResizeObserver' in window) new ResizeObserver(function () { draw(now); }).observe(svg);
    if (own) { own.style.setProperty('--k', (home[2] / px()).toFixed(4)); items = steadied(own, home[2] / px()); }
    draw(now);
    if (first.every(function (n, at) { return Math.abs(n - home[at]) < 0.5; })) keys.forEach(function (key, index) { key.setAttribute('aria-pressed', String(index === starts)); });
    return { go: go, fly: function (view, done) { mark(-1); fly(view.length === 4 ? view : [view[0], view[1], view[2], view[2] * aspect], done); }, stop: function () { run += 1; mark(-1); }, view: function () { return now.slice(); }, set: function (view) { run += 1; if (here !== -1) mark(-1); draw(kept(view)); }, start: back, steps: steps.length };
  }

  function read(el) {
    try { return JSON.parse(el.getAttribute('data-kv-map')); } catch (error) { console.error('KalaVigyan map: data-kv-map is not JSON', el, error); return null; }
  }
  function all() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-kv-map]:not([data-kvm])'), function (el) {
      var o = read(el);
      if (o) attach(el, o).catch(function (error) { console.error('KalaVigyan map', error); });
    });
  }
  window.KVMap = { attach: attach, all: all };
  all();
})();
