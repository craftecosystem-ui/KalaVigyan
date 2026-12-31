(function () {
  'use strict';
  var root = document.documentElement;
  var PICTURES_MS = 20000;
  var STEP_MS = 60;
  var STEPS_DEEP = 3;
  var LOOK_MS = 100;
  var LOOKS_CALM = 5;
  var LOOKS_MOST = 40;
  var HANDS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  var WHOLE_PX = 560;
  var LOOKS = { 'data-theme': 'light', 'data-reduced-motion': 'true' };
  var before = null;

  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }

  function styled(node, rules) {
    if (!before.styles.has(node)) before.styles.set(node, {});
    var was = before.styles.get(node);
    Object.keys(rules).forEach(function (name) {
      if (!(name in was)) was[name] = [node.style.getPropertyValue(name), node.style.getPropertyPriority(name)];
      node.style.setProperty(name, rules[name], name.indexOf('--') ? 'important' : '');
    });
  }

  function shaped() {
    document.querySelectorAll('.plate .ph').forEach(function (frame) {
      var box = frame.getBoundingClientRect();
      if (box.width > 40 && box.height > 40) styled(frame, { '--kv-shape': (box.width / box.height).toFixed(3) });
    });
  }

  function grounded() {
    var found = [];
    document.querySelectorAll('main figure *, main .kv-fig *').forEach(function (node) {
      if (!node.style || node.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
      var look = getComputedStyle(node);
      var painted = look.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(look.backgroundColor);
      if (painted && !node.textContent.trim()) found.push([node, { 'print-color-adjust': 'exact' }]);
      if (!node.children.length || !/grid|flex/.test(getComputedStyle(node.parentElement).display)) return;
      var tall = node.getBoundingClientRect().height;
      if (tall > 0 && tall < WHOLE_PX) found.push([node, { 'break-inside': 'avoid' }]);
    });
    found.forEach(function (one) { styled(one[0], one[1]); });
  }

  function same(node) { return node.textContent.replace(/\s+/g, ' ').trim(); }

  function seen(node) { return getComputedStyle(node).display !== 'none'; }

  function stepped(node) {
    return !node.closest('svg, nav, dialog, [role="dialog"], [aria-hidden="true"]') &&
      (node.localName === 'li' || !!node.querySelector('h3, h4, h5, .kicker')) && same(node).length > 40 &&
      (!node.lang || node.lang === root.lang);
  }

  function opened(depth) {
    var found = before.steps.length;
    var rows = new Set();
    document.querySelectorAll('main figure *, main .kv-fig *, main [hidden]').forEach(function (node) {
      if (node.children.length && !node.hasAttribute('data-kv-step') && !seen(node) && node.parentElement.getClientRects().length && stepped(node)) rows.add(node.parentElement);
    });
    rows.forEach(function (row) {
      var steps = Array.from(row.children).filter(stepped);
      var shown = steps.filter(seen);
      if (!shown.length) return;
      var told = shown.map(same);
      var way = getComputedStyle(shown[0]).display;
      steps.filter(function (step) { return seen(step) || (step.tagName === shown[0].tagName && told.indexOf(same(step)) < 0); }).forEach(function (step) {
        if (step.hasAttribute('data-kv-step')) return;
        before.steps.push(step);
        step.setAttribute('data-kv-step', '');
        styled(step, { display: way, position: 'static', 'grid-area': 'auto' });
      });
    });
    if (before.steps.length > found && depth < STEPS_DEEP) opened(depth + 1);
  }

  function unfolded() {
    document.querySelectorAll('main details[name]').forEach(function (fold) { before.named.push([fold, fold.getAttribute('name')]); fold.removeAttribute('name'); });
    document.querySelectorAll('main details:not([open])').forEach(function (fold) { before.folded.push(fold); fold.open = true; });
  }

  function dressed() {
    if (before) return;
    before = { looks: {}, folded: [], named: [], steps: [], styles: new Map() };
    Object.keys(LOOKS).forEach(function (name) { before.looks[name] = root.getAttribute(name); root.setAttribute(name, LOOKS[name]); });
    unfolded();
    opened(0);
    shaped();
    grounded();
    root.setAttribute('data-kv-printing', '');
  }

  function undressed() {
    if (!before) return;
    Object.keys(before.looks).forEach(function (name) { if (before.looks[name] == null) root.removeAttribute(name); else root.setAttribute(name, before.looks[name]); });
    before.folded.forEach(function (fold) { fold.open = false; });
    before.named.forEach(function (pair) { pair[0].setAttribute('name', pair[1]); });
    before.steps.forEach(function (step) { step.removeAttribute('data-kv-step'); });
    before.styles.forEach(function (was, node) {
      Object.keys(was).forEach(function (name) { if (was[name][0]) node.style.setProperty(name, was[name][0], was[name][1]); else node.style.removeProperty(name); });
    });
    root.removeAttribute('data-kv-printing');
    before = null;
  }

  function drawn() {
    var to = 0;
    var next = function () {
      if (to > root.scrollHeight) return Promise.resolve();
      window.scrollTo({ top: to, behavior: 'instant' });
      to += window.innerHeight;
      return wait(STEP_MS).then(next);
    };
    return next();
  }

  function pictures() {
    var all = Array.from(document.querySelectorAll('main img'));
    all.forEach(function (img) { img.loading = 'eager'; });
    return Promise.race([Promise.all(all.map(function (img) { return img.decode().catch(function () {}); })), wait(PICTURES_MS)]);
  }

  function calm(same) {
    var still = 0, left = LOOKS_MOST;
    var look = function () {
      still = same() ? still + 1 : 0;
      left -= 1;
      return still < LOOKS_CALM && left > 0 ? wait(LOOK_MS).then(look) : Promise.resolve();
    };
    return look();
  }

  function built() {
    var folds = -1;
    return calm(function () {
      var now = document.querySelectorAll('main details').length;
      var same = now === folds;
      folds = now;
      return same;
    });
  }

  function kept(node, top) {
    var free = false;
    var letGo = function () { free = true; };
    HANDS.forEach(function (hand) { window.addEventListener(hand, letGo, { passive: true, once: true }); });
    return calm(function () {
      var off = node.getBoundingClientRect().top - top;
      if (free || Math.abs(off) < 1) return true;
      window.scrollBy({ top: off, behavior: 'instant' });
      return false;
    }).then(function () { HANDS.forEach(function (hand) { window.removeEventListener(hand, letGo); }); });
  }

  function ready() {
    var x = window.scrollX, y = window.scrollY;
    dressed();
    return drawn().then(built).then(function () { unfolded(); opened(0); shaped(); grounded(); }).then(pictures).then(function () { return document.fonts.ready; }).then(function () { window.scrollTo({ left: x, top: y, behavior: 'instant' }); });
  }

  window.addEventListener('beforeprint', dressed);
  window.addEventListener('afterprint', undressed);
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-kv-print]');
    if (!button || button.getAttribute('aria-disabled')) return;
    var words = button.querySelector('span');
    var label = words.textContent;
    var top = button.getBoundingClientRect().top;
    button.setAttribute('aria-disabled', 'true');
    words.textContent = 'Drawing every figure';
    ready().then(function () { window.print(); }).finally(function () {
      undressed();
      words.textContent = label;
      button.removeAttribute('aria-disabled');
      return kept(button, top);
    });
  });
})();
