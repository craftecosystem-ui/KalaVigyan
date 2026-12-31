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
    + '.kvm-land path{fill:var(--map-land);stroke:var(--map-border-state);stroke-width:1;stroke-linejoin:round;vector-effect:non-scaling-stroke}.kvm-land path.is-own{fill:color-mix(in srgb,var(--terracotta) 16%,var(--map-land));stroke:var(--terracotta);stroke-width:1.6}.kvm-land path.is-whole{fill:color-mix(in srgb,var(--terracotta) 34%,var(--map-land));stroke-width:2.2}.kvm-land path.is-shown{fill:color-mix(in srgb,var(--terracotta) 62%,var(--map-land))}'
    + '.kvm-land .kvm-around{fill:var(--map-land-foreign);stroke:var(--map-border-intl);stroke-width:.6}.kvm-sea{fill:var(--map-water)}.kvm-frame{fill:none;stroke:var(--terracotta);stroke-width:1.6;vector-effect:non-scaling-stroke}'
    + '.kvm-names text{font-family:var(--font-ui);font-weight:500;fill:var(--map-label-minor);stroke:var(--map-label-halo);paint-order:stroke;stroke-linejoin:round;text-anchor:middle}.kvm-names text.is-own{font-weight:600;fill:var(--map-label)}.kvm-names text.is-place{font-weight:700;fill:var(--map-label)}'
    + '.kvm-over .kvm-dot{fill:var(--terracotta);stroke:var(--map-label-halo);stroke-width:2.4px;vector-effect:non-scaling-stroke}.kvm-over .kvm-dot.is-district{fill:none;stroke:var(--terracotta)}'
    + '.kvm-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-top:12px}.kvm-set{display:flex;flex-wrap:wrap;row-gap:4px;min-width:0}'
    + '.kvm-key{min-height:44px;min-width:44px;margin:0 0 0 -1px;padding:4px 12px;border:1px solid var(--rule-strong);background:var(--raised);color:var(--ink-1);cursor:pointer;text-align:center}.kvm-bar .kvm-key{font:600 var(--text-label)/1.25 var(--font-ui)}'
    + '.kvm-key:hover{background:var(--indigo-wash)}.kvm-key:focus-visible{outline:3px solid var(--indigo);outline-offset:2px;position:relative;z-index:1}.kvm-key[aria-pressed="true"]{background:var(--indigo-wash);box-shadow:inset 0 0 0 2px var(--indigo)}'
    + '.kvm-key.is-main{margin:0;border-color:var(--indigo);background:var(--indigo);color:var(--ground)}.kvm-key.is-main[aria-pressed="true"]{background:var(--indigo-wash);color:var(--ink-1)}.kvm-key[disabled]{opacity:.45;cursor:default}'
    + '.kvm-said{margin:6px 0 0!important;max-width:none!important;font:400 var(--text-label)/1.45 var(--font-ui)!important;color:var(--ink-2)!important}.kvm-more{display:inline}.kvm-more summary{position:relative;display:inline-grid;place-items:center;width:44px;height:44px;margin:-14px 0;list-style:none;cursor:pointer;font:italic 600 var(--text-body-sm)/1 var(--font-reading);color:var(--indigo)}.kvm-more summary::before{content:"";position:absolute;width:20px;height:20px;border:1.5px solid var(--indigo);border-radius:50%}.kvm-more summary::-webkit-details-marker{display:none}.kvm-more summary:focus-visible{outline:3px solid var(--indigo);outline-offset:-6px}.kvm-more p{margin:4px 0 0!important;max-width:60ch!important;font:inherit!important;color:inherit!important}.kvm-hear{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
    + '@media (max-width:639px){.kvm-bar{gap:8px}.kvm-set.is-steps{flex-wrap:nowrap;width:100%;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:3px}.kvm-set.is-steps .kvm-key{flex:none}}'
    + '.kvm-credit{display:none}@media print{.kvm-bar,.kvm-said{display:none}.kvm-credit{display:block;margin:6px 0 0!important;max-width:none!important;font:400 var(--text-label)/1.45 var(--font-ui)!important;color:var(--ink-2)!important}}';
  function dressed() {
    if (document.getElementById('kvm-style')) return;
    var style = document.createElement('style');
    style.id = 'kvm-style';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  var LEAVES = 'text, circle, ellipse, rect, path, polygon, line, polyline, use, image';
  function steadied(layers, into, perPx) {
    var marks = [], words = [];
    function placedIn(el) {
      var box = el.getBBox(), m = into.multiply(el.getCTM());
      var corners = [[box.x, box.y], [box.x + box.width, box.y], [box.x, box.y + box.height], [box.x + box.width, box.y + box.height]].map(function (p) { return [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]; });
      var xs = corners.map(function (p) { return p[0]; }), ys = corners.map(function (p) { return p[1]; });
      return { el: el, left: Math.min.apply(0, xs), right: Math.max.apply(0, xs), top: Math.min.apply(0, ys), bottom: Math.max.apply(0, ys) };
    }
    layers.reduce(function (all, layer) { return all.concat(layer.matches(LEAVES) ? layer : [], Array.prototype.slice.call(layer.querySelectorAll(LEAVES))); }, []).forEach(function (el) {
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
      spot.far = best ? far : Infinity;
      spot.x = best ? best.x : (spot.left + spot.right) / 2;
      spot.y = best ? best.y : (spot.top + spot.bottom) / 2;
    });
    words.forEach(function (spot) {
      if (!spot.el.kvRun) return;
      var label = words.filter(function (one) { return one.el.kvRun === spot.el.kvRun; }), host = label.reduce(function (near, one) { return one.far < near.far ? one : near; });
      label.forEach(function (one) { one.shared = [host.x, host.y]; });
    });
    words.forEach(function (spot) { if (spot.shared) { spot.x = spot.shared[0]; spot.y = spot.shared[1]; } });
    return marks.concat(words).map(function (spot) {
      var back = into.multiply(spot.el.parentNode.getCTM()).inverse();
      return { el: spot.el, base: spot.el.kvmBase === undefined ? (spot.el.kvmBase = spot.el.getAttribute('transform') || '') : spot.el.kvmBase, x: back.a * spot.x + back.c * spot.y + back.e, y: back.b * spot.x + back.d * spot.y + back.f };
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
    var svg = o.svg || (stage.tagName.toLowerCase() === 'svg' ? stage : stage.querySelector('svg')), camera = o.camera || null, places = [].concat(o.place || []), place = places[0], within = (o.states || places.map(function (one) { return one.state; })).filter(function (name, index, all) { return all.indexOf(name) === index; });
    var first = camera ? camera.get() : svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
    var home = (o.home || first).slice(), aspect = home[3] / home[2], at = placing(o.geo, o.projection), spots = places.map(function (one) { return at(one.at[0], one.at[1]); });
    var now = first.slice(), run = 0, here = -1, held = null, fingers = {}, spread = 0, taken = false, settle = 0;
    var own = o.own === false || o.loose ? null : make('g', { 'class': 'kvm-own' }), stale = false;
    if (own) {
      Array.prototype.slice.call(svg.childNodes).forEach(function (node) { if (!/^(title|desc|defs|style)$/i.test(node.nodeName)) own.appendChild(node); });
      svg.appendChild(own);
    }
    var under = make('g', { 'class': 'kvm-land', 'aria-hidden': 'true' }), over = make('g', { 'class': 'kvm-over', 'aria-hidden': 'true' });
    var holder = own || o.before || svg.querySelector(':scope > :not(title):not(desc):not(defs):not(style)');
    [under, over].forEach(function (el) { el.setAttribute('data-drawing', 'map'); });
    svg.insertBefore(under, holder && holder.parentNode === svg ? holder : null);
    svg.appendChild(over);
    over.style.pointerEvents = 'none';
    var sea = make('rect', { 'class': 'kvm-sea' }, under);
    function drawing(rings) { return rings.map(function (ring) { return 'M' + ring.map(function (p) { var q = at(p[0], p[1]); return q[0].toFixed(2) + ' ' + q[1].toFixed(2); }).join('L') + 'Z'; }).join(''); }
    make('path', { d: drawing(doc.near), 'fill-rule': 'evenodd', 'class': 'kvm-around' }, under);
    var shapes = {};
    doc.states.forEach(function (state) {
      shapes[state.name] = make('path', { d: drawing(state.points), 'fill-rule': 'evenodd', 'class': within.indexOf(state.name) > -1 ? (o.states ? 'is-own is-whole' : 'is-own') : '' }, under);
    });
    var frame = make('rect', { 'class': 'kvm-frame', x: home[0], y: home[1], width: home[2], height: home[3] }, over);
    var dots = places.map(function (one, index) { return make('circle', { 'class': 'kvm-dot' + (one.district ? ' is-district' : ''), cx: spots[index][0], cy: spots[index][1] }, over); }), names = make('g', { 'class': 'kvm-names' }, over);

    function boxed(west, south, east, north, room, least) {
      var a = at(west, north), b = at(east, south), w = b[0] - a[0], h = b[1] - a[1], wide = Math.max(Math.max(w, h / aspect) * room, least || 0);
      return [(a[0] + b[0]) / 2 - wide / 2, (a[1] + b[1]) / 2 - wide * aspect / 2, wide, wide * aspect];
    }
    function whole(step) {
      if (step.view) return step.view.length === 4 ? step.view : [step.view[0], step.view[1], step.view[2], step.view[2] * aspect];
      if (step.start) return home;
      var state = step.state && doc.states.filter(function (one) { return one.name === step.state; })[0], box = step.box || (state && state.box) || doc.box;
      return o.states && state ? boxed(box[0], box[1], box[2], box[3], 1.5, o.least) : boxed(box[0], box[1], box[2], box[3], 1.08);
    }
    var one = o.states && within.length === 1, steps = [{ name: o.button || 'On the map of India', said: 'India', start: !!o.states && !one }].concat(o.steps || (o.states ? within.map(function (name) { return { name: name, state: name, start: one }; }) : within.slice(0, 3).map(function (name) { return { name: name, state: name }; }).concat([{ name: o.homeName || 'This map', start: true }])));
    var views = steps.map(whole), widest = views[0][2] * 1.15, nearest = Math.min(home[2] / (o.nearest || NEAREST), Math.min.apply(0, views.map(function (view) { return view[2]; })));
    var limits = [Math.min(views[0][0], home[0]), Math.min(views[0][1], home[1]), Math.max(views[0][0] + views[0][2], home[0] + home[2]), Math.max(views[0][1] + views[0][3], home[1] + home[3])];
    var items = [];

    function layers() {
      if (!o.loose) return own ? [own] : [];
      return Array.prototype.filter.call(svg.children, function (el) { return !/^(title|desc|defs|style)$/i.test(el.tagName) && !el.hasAttribute('data-drawing'); });
    }
    function measured() { stale = false; items = steadied(layers(), under.getCTM().inverse(), home[2] / px()); }
    function px() { return (svg.getBoundingClientRect().width || 600); }
    function kept(view) {
      var w = clamp(nearest, view[2], widest), h = w * aspect, cx = clamp(limits[0], view[0] + view[2] / 2, limits[2]), cy = clamp(limits[1], view[1] + view[3] / 2, limits[3]);
      return [cx - w / 2, cy - h / 2, w, h];
    }
    function draw(view) {
      now = view;
      var ratio = view[2] / home[2], k = view[2] / px(), far = o.fade || [1.6, 3];
      sea.setAttribute('x', view[0] - view[2]); sea.setAttribute('y', view[1] - view[3]); sea.setAttribute('width', view[2] * 3); sea.setAttribute('height', view[3] * 3);
      if (camera) camera.set(view); else svg.setAttribute('viewBox', view.map(function (n) { return n.toFixed(3); }).join(' '));
      if (o.own !== false) {
        layers().forEach(function (layer) {
          layer.style.setProperty('--kvm-z', ratio.toFixed(4));
          layer.style.setProperty('--k', (home[2] / px()).toFixed(4));
          layer.style.opacity = clamp(0, (far[1] - ratio) / (far[1] - far[0]), 1);
          layer.style.pointerEvents = ratio > 1.4 ? 'none' : '';
        });
        var z = Math.min(ratio, 1.6).toFixed(4), faint = clamp(0, (1.7 - ratio) / 0.4, 1);
        items.forEach(function (item) {
          item.el.setAttribute('transform', 'translate(' + item.x.toFixed(2) + ' ' + item.y.toFixed(2) + ') scale(' + z + ') translate(' + (-item.x).toFixed(2) + ' ' + (-item.y).toFixed(2) + ') ' + item.base);
          if (item.el.tagName === 'text') item.el.style.opacity = faint < 1 ? faint : '';
        });
        if (stale && Math.abs(ratio - 1) < 0.001) measured();
      } else (o.fades || []).forEach(function (el) { el.style.opacity = clamp(0, (far[1] - ratio) / (far[1] - far[0]), 1); });
      var out = o.states ? true : o.quiet ? !o.quiet(view) : ratio > 1.35;
      frame.style.display = out && !o.states && home[2] / k > 26 ? '' : 'none';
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
      var em = (parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1) * k, framed = frame.style.display !== 'none';
      var taken = spots.map(function (spot) { return [spot[0] - 9 * k, spot[1] - 9 * k, spot[0] + 9 * k, spot[1] + 9 * k]; });
      if (framed) {
        var l = home[0], t = home[1], r = l + home[2], b = t + home[3];
        taken.push([l - k, t, l + k, b], [r - k, t, r + k, b], [l, t - k, r, t + k], [l, b - k, r, b + k]);
      }
      function inside(box) { return box[0] > now[0] + 3 * k && box[2] < now[0] + now[2] - 3 * k && box[1] > now[1] + 3 * k && box[3] < now[1] + now[3] - 3 * k; }
      function onOurs(box) { return [box[0], (box[0] + box[2]) / 2, box[2]].some(function (x) { var point = svg.createSVGPoint(); point.x = x; point.y = (box[1] + box[3]) / 2; return within.some(function (name) { return shapes[name].isPointInFill(point); }); }); }
      function clear(box) { return taken.every(function (other) { return box[2] < other[0] || box[0] > other[2] || box[3] < other[1] || box[1] > other[3]; }); }
      function written(text, kind, size) {
        var el = make('text', { 'class': kind, 'font-size': size, 'stroke-width': 3.2 * k }, names), wide = 0;
        var rows = text.split('\n').map(function (row) { var line = make('tspan', {}, el); line.textContent = row; wide = Math.max(wide, line.getComputedTextLength()); return line; });
        return { el: el, rows: rows, w: wide, h: rows.length * size * 1.12, size: size };
      }
      function put(text, kind, spots, room, must, apart) {
        var broken = text.lastIndexOf(' ') < 0 ? null : text.replace(/^(.{4,}?) (?=\S)(?!and )/, '$1\n'), size = (kind === 'is-place' ? 13 : kind ? 12.5 : 11.5) * em, first = null;
        var forms = broken && broken !== text ? [text, broken] : [text];
        for (var f = 0; f < forms.length; f += 1) {
          var set = written(forms[f], kind, size), pad = 2 * k;
          if (!room || set.w <= room * (f ? 1.9 : 1.15)) for (var i = 0; i < spots.length; i += 1) {
            var cx = spots[i][0] + (spots[i][2] || 0) * set.w / 2, cy = spots[i][1], box = [cx - set.w / 2 - pad, cy - set.h / 2 - pad, cx + set.w / 2 + pad, cy + set.h / 2 + pad];
            if (inside(box) && !first) first = [forms[f], cx, cy, box];
            if (inside(box) && clear(box) && !(apart && onOurs(box))) { stand(set, cx, cy, box); return; }
          }
          names.removeChild(set.el);
        }
        if (must && first) stand(written(first[0], kind, size), first[1], first[2], first[3]);
      }
      function stand(set, cx, cy, box) {
        set.rows.forEach(function (line, at) { line.setAttribute('x', cx); line.setAttribute('y', cy - set.h / 2 + set.size * (0.9 + at * 1.12)); });
        taken.push(box);
      }
      var gap = 14 * k, half = home[2] / 2 + 6 * k;
      places.forEach(function (one, index) {
        var spot = spots[index], mid = home[0] + home[2] / 2, near = [[spot[0] + gap, spot[1], 1], [spot[0] - gap, spot[1], -1], [spot[0], spot[1] + 20 * k], [spot[0], spot[1] - 20 * k]];
        var beside = framed ? [[mid + half, spot[1], 1], [mid, home[1] - 12 * k], [mid, home[1] + home[3] + 12 * k], [mid - half, spot[1], -1]].filter(function (to) { return Math.hypot(to[0] - spot[0], to[1] - spot[1]) < 60 * k; }) : [];
        if (places.length > 1) { put(one.name, 'is-place', near.concat(beside), 0, index === 0); return; }
        put(one.name + (one.district && !/district$/.test(one.name) ? ' district' : ''), 'is-place', beside.concat(near), 0, true);
      });
      function little(state) {
        var main = state.points.map(function (ring) {
          var spots = ring.map(function (point) { return at(point[0], point[1]); }), xs = spots.map(function (spot) { return spot[0]; }), ys = spots.map(function (spot) { return spot[1]; });
          return [Math.min.apply(0, xs), Math.min.apply(0, ys), Math.max.apply(0, xs), Math.max.apply(0, ys)];
        }).sort(function (a, b) { return (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]); })[0], x = (main[0] + main[2]) / 2, y = (main[1] + main[3]) / 2;
        if ((main[2] - main[0]) / k > 24 || (main[3] - main[1]) / k > 24) return [];
        function onOther(spot) {
          var point = svg.createSVGPoint();
          point.x = spot[0] + (spot[2] || 0) * 30 * k;
          point.y = spot[1];
          return within.some(function (name) { return name !== state.name && shapes[name].isPointInFill(point); }) ? 1 : 0;
        }
        return [[main[2] + 6 * k, y, 1], [main[0] - 6 * k, y, -1], [x, main[3] + 12 * k], [x, main[1] - 12 * k]].sort(function (a, b) { return onOther(a) - onOther(b); });
      }
      function rank(state) { return within.indexOf(state.name) > -1 ? 3 : /^(Jammu and Kashmir|Ladakh)$/.test(state.name) ? 2 : 0; }
      doc.states.slice().sort(function (a, b) { return rank(b) - rank(a) || (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]) - (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]); }).forEach(function (state) {
        var ours = within.indexOf(state.name) > -1, p = at(state.at[0], state.at[1]), a = at(state.box[0], state.box[3]), b = at(state.box[2], state.box[1]), h = (b[1] - a[1]) / 5, w = (b[0] - a[0]) / 6, mid = (a[1] + b[1]) / 2;
        var spots = [[p[0], p[1]], [p[0], p[1] - h], [p[0], p[1] + h], [p[0] - w, p[1]], [p[0] + w, p[1]], [p[0], p[1] + 2 * h], [p[0], p[1] - 2 * h], [p[0] - w, p[1] - h], [p[0] + w, p[1] + h], [p[0] - w, p[1] + h], [p[0] + w, p[1] - h]];
        spots = spots.filter(function (spot, index) {
          if (!index) return true;
          var point = svg.createSVGPoint();
          point.x = spot[0];
          point.y = spot[1];
          return shapes[state.name].isPointInFill(point);
        });
        if (ours && o.states) spots = little(state).concat(spots); else if (ours) spots.push([a[0] - 4 * k, mid, -1], [b[0] + 4 * k, mid, 1], [(a[0] + b[0]) / 2, b[1] + 10 * k], [(a[0] + b[0]) / 2, a[1] - 10 * k]);
        put(state.name, ours ? 'is-own' : '', spots, ours ? 0 : rank(state) ? 1e9 : b[0] - a[0], ours, !!o.states && !ours);
      });
    }
    function mark(step) {
      here = step;
      if (o.states && step > -1) within.forEach(function (name) {
        var shown = within.length > 1 && steps[step].state === name;
        shapes[name].classList.toggle('is-shown', shown);
        if (shown) under.appendChild(shapes[name]);
      });
      keys.forEach(function (key, index) { key.setAttribute('aria-pressed', String(index === step)); });
      if (step > 0) set.scrollLeft = keys[step].offsetLeft - set.offsetLeft - 40;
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
    var bar = document.createElement('div'), set = document.createElement('div'), sizes = document.createElement('div'), hear = document.createElement('p'), said = document.createElement('div'), paper = document.createElement('p');
    [bar, hear, said, paper].forEach(function (el) { el.setAttribute('data-drawing', 'map'); });
    bar.className = 'kvm-bar'; set.className = sizes.className = 'kvm-set'; hear.className = 'kvm-hear'; said.className = 'kvm-said'; paper.className = 'kvm-credit'; paper.textContent = doc.credit;
    set.classList.add('is-steps');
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
    if (o.sizes !== false) sizes.parentNode.appendChild(rest);
    var more = document.createElement('details'), sign = document.createElement('summary'), told = document.createElement('p'), touch = window.matchMedia('(pointer: coarse)').matches;
    more.className = 'kvm-more';
    sign.textContent = 'i';
    sign.setAttribute('aria-label', 'About this map');
    told.textContent = (touch ? 'One finger moves the map sideways, two fingers bring it nearer and move it every way. ' : 'Press the map once, and the wheel brings it nearer; elsewhere the wheel turns the page. With the keyboard: the arrows, + and −, and 0 for the start. ') + doc.credit;
    more.appendChild(sign);
    more.appendChild(told);
    said.textContent = touch ? 'Drag it, or use two fingers.' : 'Drag it, or press it and turn the wheel.';
    said.appendChild(more);
    var after = o.after || stage;
    after.parentNode.insertBefore(bar, after.nextSibling);
    bar.parentNode.insertBefore(hear, bar.nextSibling);
    bar.parentNode.insertBefore(said, hear.nextSibling);
    bar.parentNode.insertBefore(paper, said.nextSibling);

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
    if (o.own !== false) {
      layers().forEach(function (layer) { layer.style.setProperty('--k', (home[2] / px()).toFixed(4)); });
      if (window.KV && window.KV.lines && svg.hasAttribute('data-fit')) window.KV.lines(svg);
      measured();
      if (o.loose && 'MutationObserver' in window) new MutationObserver(function () { stale = true; draw(now); }).observe(svg, { childList: true });
    }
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
