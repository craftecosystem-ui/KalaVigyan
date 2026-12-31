(function () {
  'use strict';
  var root = document.documentElement;
  var PICTURES_MS = 20000;
  var STEP_MS = 60;
  var LOOKS = { 'data-theme': 'light', 'data-reduced-motion': 'true' };
  var before = null;

  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }

  function shaped() {
    document.querySelectorAll('.plate .ph').forEach(function (frame) {
      var box = frame.getBoundingClientRect();
      if (box.width > 40 && box.height > 40) frame.style.setProperty('--kv-shape', (box.width / box.height).toFixed(3));
    });
  }

  function dressed() {
    if (before) return;
    before = { looks: {}, folded: [] };
    Object.keys(LOOKS).forEach(function (name) { before.looks[name] = root.getAttribute(name); root.setAttribute(name, LOOKS[name]); });
    document.querySelectorAll('main details:not([open])').forEach(function (fold) { before.folded.push(fold); fold.open = true; });
    shaped();
    root.setAttribute('data-kv-printing', '');
  }

  function undressed() {
    if (!before) return;
    Object.keys(before.looks).forEach(function (name) { if (before.looks[name] == null) root.removeAttribute(name); else root.setAttribute(name, before.looks[name]); });
    before.folded.forEach(function (fold) { fold.open = false; });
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
    return drawn().then(pictures).then(function () { return document.fonts.ready; }).then(function () { window.scrollTo({ left: x, top: y, behavior: 'instant' }); });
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
