(function () {
  'use strict';
  var root = document.documentElement;
  var PICTURES_MS = 20000;
  var STEP_MS = 60;
  var STEPS_DEEP = 3;
  var LOOKS = { 'data-theme': 'light', 'data-reduced-motion': 'true' };
  var before = null;

  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }

  function shaped() {
    document.querySelectorAll('.plate .ph').forEach(function (frame) {
      var box = frame.getBoundingClientRect();
      if (box.width > 40 && box.height > 40) frame.style.setProperty('--kv-shape', (box.width / box.height).toFixed(3));
    });
  }

  function same(node) { return node.textContent.replace(/\s+/g, ' ').trim(); }

  function seen(node) { return getComputedStyle(node).display !== 'none'; }

  function stepped(node) {
    return !node.closest('svg, nav, dialog, [role="dialog"], [aria-hidden="true"]') &&
      !!node.querySelector('h3, h4, h5, .kicker') && same(node).length > 40 &&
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
        before.steps.push([step, step.getAttribute('style')]);
        step.setAttribute('data-kv-step', '');
        [['display', way], ['position', 'static'], ['grid-area', 'auto']].forEach(function (rule) { step.style.setProperty(rule[0], rule[1], 'important'); });
      });
    });
    if (before.steps.length > found && depth < STEPS_DEEP) opened(depth + 1);
  }

  function dressed() {
    if (before) return;
    before = { looks: {}, folded: [], named: [], steps: [] };
    Object.keys(LOOKS).forEach(function (name) { before.looks[name] = root.getAttribute(name); root.setAttribute(name, LOOKS[name]); });
    document.querySelectorAll('main details[name]').forEach(function (fold) { before.named.push([fold, fold.getAttribute('name')]); fold.removeAttribute('name'); });
    document.querySelectorAll('main details:not([open])').forEach(function (fold) { before.folded.push(fold); fold.open = true; });
    opened(0);
    shaped();
    root.setAttribute('data-kv-printing', '');
  }

  function undressed() {
    if (!before) return;
    Object.keys(before.looks).forEach(function (name) { if (before.looks[name] == null) root.removeAttribute(name); else root.setAttribute(name, before.looks[name]); });
    before.folded.forEach(function (fold) { fold.open = false; });
    before.named.forEach(function (pair) { pair[0].setAttribute('name', pair[1]); });
    before.steps.forEach(function (pair) {
      if (pair[1] == null) pair[0].removeAttribute('style'); else pair[0].setAttribute('style', pair[1]);
      pair[0].removeAttribute('data-kv-step');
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

  function ready() {
    var x = window.scrollX, y = window.scrollY;
    dressed();
    return drawn().then(function () { opened(0); shaped(); }).then(pictures).then(function () { return document.fonts.ready; }).then(function () { window.scrollTo({ left: x, top: y, behavior: 'instant' }); });
  }

  window.addEventListener('beforeprint', dressed);
  window.addEventListener('afterprint', undressed);
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-kv-print]');
    if (!button || button.getAttribute('aria-disabled')) return;
    var words = button.querySelector('span');
    var label = words.textContent;
    button.setAttribute('aria-disabled', 'true');
    words.textContent = 'Drawing every figure';
    ready().then(function () { window.print(); }).finally(function () {
      undressed();
      words.textContent = label;
      button.removeAttribute('aria-disabled');
    });
  });
})();
