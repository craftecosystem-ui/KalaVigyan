(function () {
  'use strict';
  var KV = window.KV;
  if (!KV || KV.turns || !document.querySelector('main figure.kv-fig[data-script]')) return;
  var main = document.querySelector('main');
  var phone = window.matchMedia('(max-width: 767px)');
  var STEP_LEAST = 4, NARROW_PX = 190, PICTURE_PX = 48, STAGE_W = 180, STAGE_H = 110, STAGE_SHARE = 0.6, CONTROL_SHARE = 0.34, SETTLE_MS = 700, ANSWER_MS = 1200;
  var CONTROLS = 'button:not(.kcite), select, input:not([type=hidden]), [role=button]:not(.kcite), [role=slider], [role=tab]';
  var folds = [];
  var BAR = '.kv-turn, .kv-fold, .kvm-bar, .kvm-more, .fig-table, details, .plate .credit';

  function arr(list) { return Array.prototype.slice.call(list || []); }
  function all(selector, room) { return arr((room || document).querySelectorAll(selector)); }
  function el(name, className, text) {
    var made = document.createElement(name);
    if (className) made.className = className;
    if (text) made.textContent = text;
    return made;
  }
  function button(text, name) {
    var made = el('button', 'kv-btn sm', text);
    made.type = 'button';
    if (name) made.setAttribute('aria-label', name);
    return made;
  }
  function added(made) { made.setAttribute('data-drawing', ''); return made; }
  function seen(one) { var box = one.getBoundingClientRect(); return box.width > 0 && box.height > 0; }
  function said(text) { return text.replace(/\s+/g, ' ').trim(); }

  KV.turns = function (list, options) {
    var items = arr(list.children), at = 0, whole = false, swipe = Boolean(options.swipe), quiet = false;
    var bar = added(el('div', 'kv-turn')), count = el('p', 'kv-turn-n');
    var back = button('Back', 'Back, ' + options.one.toLowerCase() + ' before'), next = button('Next', 'Next, ' + options.one.toLowerCase() + ' after'), every = button('');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', options.one + ' by ' + options.one.toLowerCase());
    count.setAttribute('role', 'status');
    every.setAttribute('data-kv-all', '');
    [back, count, next, every].forEach(function (part) { bar.appendChild(part); });
    list.insertAdjacentElement('afterend', bar);

    function shown() {
      list.classList.toggle('kv-swipe', swipe && !whole);
      items.forEach(function (item, n) { item.classList.toggle('kv-off', !swipe && !whole && n !== at); });
      count.textContent = options.one + ' ' + (at + 1) + ' of ' + items.length;
      back.setAttribute('aria-disabled', String(at === 0));
      next.setAttribute('aria-disabled', String(at === items.length - 1));
      back.hidden = next.hidden = count.hidden = whole;
      every.textContent = whole ? 'One at a time' : 'All ' + items.length + (options.many ? ' ' + options.many : '');
      if (swipe) { if (whole) list.removeAttribute('tabindex'); else list.tabIndex = 0; }
    }
    function go(to, still) {
      at = Math.max(0, Math.min(items.length - 1, to));
      shown();
      if (whole) return;
      var held = items[at].querySelector(':scope > details');
      if (options.opens && held) held.open = true;
      if (swipe) {
        quiet = true;
        list.scrollTo({ left: items[at].offsetLeft - items[0].offsetLeft, behavior: still || KV.reduced() ? 'auto' : 'smooth' });
        setTimeout(function () { quiet = false; }, SETTLE_MS);
      }
    }
    back.addEventListener('click', function () { if (at > 0) go(at - 1); });
    next.addEventListener('click', function () { if (at < items.length - 1) go(at + 1); });
    every.addEventListener('click', function () {
      whole = !whole;
      go(at, true);
      if (!whole) list.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    });
    if (swipe) list.addEventListener('scroll', function () {
      if (quiet || whole) return;
      var middle = list.scrollLeft + list.clientWidth / 2;
      var near = items.findIndex(function (item) { var left = item.offsetLeft - items[0].offsetLeft; return left <= middle && left + item.offsetWidth + 24 > middle; });
      if (near >= 0 && near !== at) { at = near; shown(); }
    }, { passive: true });
    list.kvTurn = { show: function (item) { var n = items.indexOf(item); if (n >= 0 && !whole) go(n, true); }, end: function () { bar.remove(); list.classList.remove('kv-swipe'); items.forEach(function (item) { item.classList.remove('kv-off'); }); if (swipe) list.removeAttribute('tabindex'); list.kvTurn = null; } };
    go(0, true);
  };

  KV.reveal = function (target) {
    for (var up = target; up && up !== document.body; up = up.parentElement) {
      if (up.localName === 'details' && up.matches('.kv-fold')) up.open = true;
      if (up.parentElement && up.parentElement.kvTurn) up.parentElement.kvTurn.show(up);
    }
  };

  function quizzes() {
    all('#fig-quiz ol, .mk-quiz ol').forEach(function (list) {
      if (list.children.length > 1 && !list.parentElement.closest('ol') && !list.closest('[data-kv-turns="no"]')) KV.turns(list, { one: 'Question', many: 'questions', opens: Boolean(list.closest('.mk-quiz')) });
    });
  }

  function stepped(list) {
    var asked = list.getAttribute('data-kv-swipe');
    if (list.kvTurn || asked === 'no' || list.closest('[data-kv-swipe="no"]')) return false;
    var items = arr(list.children).filter(function (one) { return !one.matches('style, script'); });
    if (items.length < 2 || items.length !== list.children.length || !seen(list)) return false;
    if (asked !== null) return true;
    if (items.length < STEP_LEAST || list.matches('[class*="legend"], [class*="key"], [role]') || list.closest('.kv-fold, details, .kv-swipe, .kv-turn') || list.querySelector(CONTROLS)) return false;
    var boxes = items.map(function (one) { return one.getBoundingClientRect(); });
    if (boxes.some(function (box) { return !box.width || box.width > NARROW_PX || box.width < 90; })) return false;
    if (Math.abs(boxes[0].top - boxes[1].top) > 4 || boxes[boxes.length - 1].top < boxes[0].bottom - 4) return false;
    return items.every(function (one) { return said(one.textContent) && all('svg, img, canvas', one).some(function (drawn) { return drawn.getBoundingClientRect().width > PICTURE_PX; }); });
  }

  function swiped(fig) {
    all('[data-kv-swipe], ol, ul, .fig-body div', fig).filter(stepped).forEach(function (list) {
      if (!list.kvTurn) KV.turns(list, list.localName === 'ol' ? { one: 'Step', many: 'steps', swipe: true } : { one: 'Picture', many: '', swipe: true });
    });
  }

  function fold(title, note) {
    var made = el('details', 'kv-fold'), head = el('summary');
    head.appendChild(typeof title === 'string' ? added(el('span', 'kv-fold-t', title)) : title);
    if (note) head.appendChild(added(el('span', 'kv-fold-n', note)));
    made.appendChild(head);
    return made;
  }
  function folded(node, title, note) {
    var head = typeof title === 'string' ? null : title, place = document.createComment('');
    if (head) head.before(place);
    var made = fold(title, note);
    function on() {
      if (!node.isConnected) return;
      if (head && !made.contains(head)) { head.replaceWith(place); made.firstChild.prepend(head); }
      node.before(made);
      made.appendChild(node);
    }
    function off() {
      if (!made.isConnected) return;
      if (head) place.replaceWith(head);
      made.replaceWith(node);
    }
    on();
    folds.push({ on: on, off: off });
    return made;
  }

  function credits(fig) {
    var by = {};
    all('.credit', fig).forEach(function (line) {
      var links = all('a', line);
      if (links.length < 2 || !seen(line)) return;
      var key = said(links[0].textContent) + ', ' + said(links[1].textContent);
      (by[key] = by[key] || []).push(line);
    });
    Object.keys(by).filter(function (key) { return by[key].length > 1; }).forEach(function (key) {
      var made = fold(by[key].length + ' pictures: ' + key), foot = fig.querySelector(':scope > .fig-foot') || fig;
      by[key].forEach(function (line) {
        var copy = line.cloneNode(true), cap = line.parentNode.querySelector('.cap');
        copy.removeAttribute('id');
        if (cap && said(cap.textContent)) made.appendChild(added(el('p', 'kv-fold-c', said(cap.textContent))));
        made.appendChild(copy);
        new MutationObserver(function () { copy.innerHTML = line.innerHTML; }).observe(line, { childList: true, characterData: true, subtree: true });
      });
      function on() { foot.appendChild(made); by[key].forEach(function (line) { line.classList.add('kv-cr-off'); }); }
      function off() { made.remove(); by[key].forEach(function (line) { line.classList.remove('kv-cr-off'); }); }
      on();
      folds.push({ on: on, off: off });
    });
  }

  function shut(one) { return getComputedStyle(one).display === 'none'; }
  function named(head, room) {
    for (var up = head; up !== room; up = up.parentElement) if (shut(up)) return '';
    var copy = head.cloneNode(true), inner = all('*', head);
    all('*', copy).forEach(function (one, at) { if (shut(inner[at])) one.remove(); else if (one.localName === 'span') one.append(' '); });
    return said(copy.textContent).replace(/ ([,.;:!?)])/g, '$1');
  }
  function notes(fig) {
    var touched = 0;
    ['pointerdown', 'keydown', 'input'].forEach(function (name) { fig.addEventListener(name, function (event) { if (!event.target.closest('.kv-fold')) touched = Date.now(); }, true); });
    all('.fig-notes', fig).filter(function (one) { return !one.parentElement.closest('.fig-notes') && !one.querySelector(CONTROLS) && !one.matches('[aria-live], [role]') && said(one.textContent); }).forEach(function (one) {
      function heads() { return all('h3, h4, h5', one).map(function (head) { return named(head, one); }).filter(Boolean).join(', '); }
      var made = folded(one, 'Notes', heads()), line = made.querySelector('.kv-fold-n');
      if (line) fig.addEventListener('click', function () { setTimeout(function () { line.textContent = heads() || line.textContent; }, SETTLE_MS); });
      new MutationObserver(function () { if (Date.now() - touched < ANSWER_MS) made.open = true; }).observe(one, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'data-on', 'aria-hidden'] });
    });
    all('.src-line', fig).forEach(function (line) {
      var text = said(line.textContent);
      if (!text || line.closest('.kv-fold, details')) return;
      var held = all('b', line).map(function (number) { return said(number.textContent); });
      folded(line, held.length === 1 ? 'Source' : 'Sources', held.join(', '));
    });
  }

  function lists() {
    all('.kv-sources .src-group').forEach(function (group) {
      var head = group.querySelector('h3'), rows = group.querySelector('ul');
      if (!head || !rows) return;
      folded(rows, head, String(rows.children.length));
    });
    var pictures = document.getElementById('kv-credit-list');
    if (!pictures) return;
    var title = pictures.previousElementSibling;
    folded(pictures, title && /^h\d$/.test(title.localName) ? title : 'Pictures', String(pictures.children.length));
  }

  function ground(one) {
    for (var up = one; up; up = up.parentElement) {
      var colour = getComputedStyle(up).backgroundColor;
      if (colour && !/^(transparent|rgba\(.*, 0\))$/.test(colour)) return colour;
    }
    return '';
  }
  function released(fig) {
    all('.kv-hold-room, .kv-hold, .kv-hold-low, .kv-hold-clip', fig).forEach(function (one) {
      one.classList.remove('kv-hold-room', 'kv-hold', 'kv-hold-low', 'kv-hold-clip');
      one.style.removeProperty('--kv-hold-ground');
      one.style.removeProperty('--kv-hold-cut');
      if (one.style.getPropertyPriority('position')) one.style.removeProperty('position');
    });
  }
  function stage(fig, controls) {
    var asked = fig.querySelector('[data-kv-hold]:not([data-kv-hold="no"])');
    if (asked) return asked;
    var best = null, most = 0;
    all('svg, canvas, img, .fig-stage', fig).forEach(function (one) {
      if (one.closest('button, label, summary, .kv-swipe, .kv-fold, .qz-list, .mk-quiz') || one.parentElement.closest('svg')) return;
      var box = one.getBoundingClientRect(), size = box.width * box.height;
      if (box.width >= STAGE_W && box.height >= STAGE_H && size > most && controls.some(function (control) { return !one.contains(control); })) { best = one; most = size; }
    });
    return best;
  }
  function branch(room, one) {
    while (one.parentElement !== room) one = one.parentElement;
    return one;
  }
  function restored(fig) {
    (fig.kvMoved || []).forEach(function (one) { one.place.replaceWith(one.unit); });
    if (fig.kvUnder) fig.kvUnder.remove();
    fig.kvMoved = fig.kvUnder = null;
  }
  function under(fig, picture, controls, tall) {
    if (fig.kvUnder || fig.kvUnderTried) return false;
    fig.kvUnderTried = true;
    var shown = picture.getBoundingClientRect(), piece = picture, units = [];
    while (piece.parentElement !== fig && !controls.some(function (one) { return piece.parentElement.contains(one); }) && piece.parentElement.getBoundingClientRect().height <= shown.height * 1.2) piece = piece.parentElement;
    if (piece.parentElement === fig || piece.getBoundingClientRect().width < piece.parentElement.clientWidth * 0.6) return false;
    controls.forEach(function (one) {
      var unit = one;
      while (unit.parentElement !== fig && !unit.parentElement.matches('.fig-foot, .fig-body, form') && !unit.parentElement.contains(picture) && unit.parentElement.getBoundingClientRect().height <= tall * CONTROL_SHARE) unit = unit.parentElement;
      if (!units.some(function (had) { return had.contains(unit); })) units.push(unit);
    });
    var high = units.reduce(function (sum, unit) { return sum + unit.getBoundingClientRect().height; }, 0);
    var stood = piece.getBoundingClientRect().height;
    if (units.some(function (unit) { return /^(li|td|th|tr|dt|dd)$/.test(unit.localName); }) || !(stood + high <= tall - 24 || stood <= tall * STAGE_SHARE || high <= tall * CONTROL_SHARE)) return false;
    var room = el('div', 'kv-under');
    piece.insertAdjacentElement('afterend', room);
    fig.kvUnder = room;
    fig.kvMoved = units.map(function (unit) {
      var place = document.createComment('');
      unit.replaceWith(place);
      room.appendChild(unit);
      return { unit: unit, place: place };
    });
    var a = piece.getBoundingClientRect(), b = room.getBoundingClientRect();
    if (b.top >= a.bottom - 8 && b.top <= a.bottom + 64 && b.width >= a.width * 0.8 && b.right <= window.innerWidth && Math.abs(picture.getBoundingClientRect().width - shown.width) < 2) return true;
    restored(fig);
    return false;
  }
  function held(fig) {
    released(fig);
    if (fig.kvMoved && fig.kvMoved.some(function (one) { return !one.unit.isConnected; })) restored(fig);
    if (fig.matches('[data-kv-hold="no"]') || fig.closest('#fig-quiz') || fig.classList.contains('mk-quiz')) return 'none';
    var controls = all(CONTROLS, fig).filter(function (one) { return !one.closest(BAR) && seen(one); });
    if (!controls.length) return 'none';
    var picture = stage(fig, controls);
    fig.kvStage = picture;
    if (!picture) return 'no picture';
    controls = controls.filter(function (one) { return !picture.contains(one); });
    if (!controls.length) return 'inside';
    var room = fig;
    for (var deeper = branch(room, picture); deeper !== picture && controls.every(function (one) { return deeper.contains(one); }); deeper = branch(room, picture)) room = deeper;
    var art = branch(room, picture), sides = [];
    controls.forEach(function (one) { var side = branch(room, one); if (side !== art && sides.indexOf(side) < 0) sides.push(side); });
    if (!sides.length) return 'inside';
    var above = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    var menu = document.querySelector('.kv-menubar');
    if (menu && seen(menu)) above = menu.offsetHeight;
    var tall = window.innerHeight - above, a = art.getBoundingClientRect(), boxes = sides.map(function (one) { return one.getBoundingClientRect(); });
    var top = Math.min.apply(null, boxes.map(function (box) { return box.top; })), low = Math.max.apply(null, boxes.map(function (box) { return box.bottom; }));
    if (Math.max(low, a.bottom) - Math.min(top, a.top) <= tall) return 'fits';
    if (boxes.some(function (box) { return box.bottom > a.top + 8 && box.top < a.bottom - 8; })) return 'in a row';
    var before = low <= a.top + 8, after = !before;
    var over = Math.max(0, picture.getBoundingClientRect().top - a.top - 8), who = null, where = '', cut = 0;
    if (after && a.height <= tall * STAGE_SHARE) { who = art; where = 'kv-hold'; }
    else if (after && a.height - over <= tall * STAGE_SHARE) { who = art; where = 'kv-hold'; cut = over; }
    else if (before && sides.length === 1 && boxes[0].height <= tall * CONTROL_SHARE) { who = sides[0]; where = 'kv-hold'; }
    else if (before && a.height <= tall * STAGE_SHARE) { who = art; where = 'kv-hold-low'; }
    else if (after && sides.length === 1 && boxes[0].height <= tall * CONTROL_SHARE) { who = sides[0]; where = 'kv-hold-low'; }
    if (!who) {
      if (!after || !under(fig, picture, controls, tall)) return 'too tall';
      var then = held(fig);
      if (/^(fits|held)/.test(then)) return then;
      released(fig);
      restored(fig);
      return 'too tall';
    }
    var style = getComputedStyle(room);
    if (/flex/.test(style.display) && !/column/.test(style.flexDirection)) return 'in a row';
    for (var up = who.parentElement; up && up !== main; up = up.parentElement) {
      var flow = getComputedStyle(up).overflowY;
      if (flow === 'auto' || flow === 'scroll') return 'in a scroller';
      if (flow === 'hidden') { if (!fig.contains(up)) return 'cut'; up.classList.add('kv-hold-clip'); }
    }
    if (/grid/.test(style.display)) room.classList.add('kv-hold-room');
    who.style.setProperty('--kv-hold-ground', ground(who));
    who.style.setProperty('--kv-hold-cut', cut + 'px');
    who.classList.add(where);
    if (getComputedStyle(who).position === 'relative') who.style.setProperty('position', 'sticky', 'important');
    if (getComputedStyle(who).position !== 'sticky') { released(fig); return 'cut'; }
    document.documentElement.style.setProperty('--kv-hold-top', above + 'px');
    return where === 'kv-hold' ? 'held above' : 'held below';
  }
  function hold(fig) { fig.setAttribute('data-kv-held', held(fig)); }

  var figures = all('figure.kv-fig, figure.kv-made', main).filter(function (fig) { return !fig.parentElement.closest('figure.kv-fig'); });
  var small = false;

  var stood = null, resting = 0, printed = window.matchMedia('print');
  function stand() {
    if (printed.matches) return;
    var held = document.activeElement, box = held.getBoundingClientRect();
    var one = main.contains(held) && box.bottom > 0 && box.top < window.innerHeight ? held : [0.4, 0.55, 0.3, 0.7].map(function (part) { return document.elementFromPoint(window.innerWidth / 2, window.innerHeight * part); }).filter(function (spot) { return spot && main.contains(spot) && spot.getBoundingClientRect().height < window.innerHeight; })[0];
    stood = one ? { el: one, top: one.getBoundingClientRect().top } : null;
  }
  function rest() { window.clearTimeout(resting); resting = window.setTimeout(stand, 150); }
  function back(was) {
    var box = was && !printed.matches && main.contains(was.el) && was.el.getBoundingClientRect(), to = box && Math.max(0, Math.min(was.top, window.innerHeight - box.height));
    if (box && box.height && Math.abs(box.top - to) > 1) window.scrollBy({ top: box.top - to, behavior: 'instant' });
  }
  function moved(way) {
    var held = document.activeElement, was = stood;
    folds.forEach(function (one) { one[way](); });
    if (held && held !== document.activeElement && main.contains(held)) held.focus({ preventScroll: true });
    back(was);
    requestAnimationFrame(function () { back(was); requestAnimationFrame(function () { back(was); }); });
  }
  function toPhone() {
    if (small) {
      moved('on');
      return;
    }
    small = true;
    figures.forEach(function (fig) { notes(fig); credits(fig); });
    lists();
    document.documentElement.setAttribute('data-kv-folds', '');
  }
  function watched(fig) {
    if (fig.kvWatched) { swiped(fig); hold(fig); return; }
    fig.kvWatched = true;
    KV.near(fig, function () {
      setTimeout(function () { if (phone.matches) { swiped(fig); hold(fig); } }, SETTLE_MS);
      fig.addEventListener('click', function () { if (phone.matches) setTimeout(function () { swiped(fig); hold(fig); }, SETTLE_MS); });
    }, 900);
  }
  function turned() {
    if (phone.matches) {
      toPhone();
      figures.forEach(watched);
      return;
    }
    all('.kv-swipe').forEach(function (list) { if (list.kvTurn) list.kvTurn.end(); });
    figures.forEach(function (fig) { released(fig); restored(fig); fig.kvUnderTried = false; });
    moved('off');
  }

  document.addEventListener('focusin', function (event) {
    var one = event.target, fig = phone.matches && one.closest && one.closest('figure[data-kv-held^="held"]');
    var stays = fig && fig.querySelector('.kv-hold, .kv-hold-low');
    if (!stays || stays.contains(one) || !one.matches(':focus-visible')) return;
    requestAnimationFrame(function () {
      var a = stays.getBoundingClientRect(), b = one.getBoundingClientRect(), low = stays.classList.contains('kv-hold-low');
      if (b.top >= a.bottom || b.bottom <= a.top) return;
      window.scrollBy({ top: low ? b.bottom - a.top + 12 : b.top - a.bottom - 12, behavior: 'auto' });
    });
  });

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href^="#"]');
    var target = link && link.hash.length > 1 && document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (target) KV.reveal(target);
  }, true);
  function landed() {
    var target = window.location.hash.length > 1 && document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (!target) return;
    KV.reveal(target);
    target.scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  window.addEventListener('scroll', rest, { passive: true });
  document.addEventListener('focusin', rest);
  quizzes();
  if (phone.matches) turned();
  phone.addEventListener('change', turned);
  if (window.location.hash) landed();
  document.documentElement.setAttribute('data-kv-phone', 'ready');
})();
