BP.figure('fig-kilo-balance', function (fig, kit) {
  'use strict';
  var body = fig.querySelector('.fig-body');
  var murti = fig.querySelector('[data-stage] .ksc-murti');
  if (!body || !murti) return;
  var NS = 'http://www.w3.org/2000/svg';
  var shapes = ["M0.0 0.0L0.0 17.1L0.0 34.1L0.0 50.1L28.2 42.0L34.5 31.7L33.6 11.8L29.4 0.0Z", "M66.8 137.7L60.8 153.1L65.5 162.5L68.7 184.0L96.0 184.0L96.0 175.0L96.0 148.9L96.0 131.7Z", "M29.4 0.0L33.6 11.8L34.5 31.7L65.3 37.2L59.5 21.5L65.1 0.0Z", "M39.8 158.5L31.5 175.1L34.5 184.0L68.7 184.0L65.5 162.5L60.8 153.1Z", "M0.0 144.2L0.0 155.4L0.0 174.3L0.0 184.0L34.5 184.0L31.5 175.1L39.8 158.5L30.5 134.0Z", "M65.1 0.0L59.5 21.5L65.3 37.2L67.7 43.2L96.0 50.8L96.0 34.2L96.0 8.7L96.0 0.0Z", "M34.5 31.7L28.2 42.0L31.4 67.2L37.2 71.9L58.7 70.6L61.3 56.7L67.7 43.2L65.3 37.2Z", "M0.0 50.1L0.0 67.5L0.0 80.0L0.0 97.9L37.6 86.9L37.2 71.9L31.4 67.2L28.2 42.0Z", "M60.6 93.4L57.0 109.8L61.1 120.0L66.8 137.7L96.0 131.7L96.0 115.8L96.0 108.4L96.0 90.1Z", "M37.2 71.9L37.6 86.9L35.4 102.1L57.0 109.8L60.6 93.4L58.7 70.6Z", "M0.0 97.9L0.0 100.7L0.0 122.2L0.0 144.2L30.5 134.0L28.0 127.9L35.4 102.1L37.6 86.9Z", "M67.7 43.2L61.3 56.7L58.7 70.6L60.6 93.4L96.0 90.1L96.0 80.7L96.0 54.6L96.0 50.8Z", "M35.4 102.1L28.0 127.9L30.5 134.0L39.8 158.5L60.8 153.1L66.8 137.7L61.1 120.0L57.0 109.8Z"];
  var box = document.createElement('div');
  box.className = 'kc';
  box.innerHTML = '<p class="kc-lead"><b>Your turn.</b> One kilo of stone. Take off what is not the murti, 50 grams at a blow.</p>' +
    '<svg viewBox="0 0 328 232" data-fit role="img" aria-label="A block of stone, and beside it a pan for what is cut away"><path class="kc-floor" d="M0 214H328"/><g transform="translate(34 28)"><g transform="translate(-9.6 4) scale(0.3 0.27)" data-kc-murti></g><g data-kc-block></g></g><path class="kc-pan" d="M168 196H316L304 210H180Z"/><text class="lab strong" x="82" y="18" text-anchor="middle" data-kc-left>1,000 g</text><text class="lab strong" x="242" y="18" text-anchor="middle" data-kc-off>0 g cut away</text></svg>' +
    '<div class="kc-go"><button type="button" class="kv-btn" data-kc-hit>Strike</button><button type="button" class="kv-btn" data-kc-new>A new kilo</button></div>';
  box.querySelector('[data-kc-murti]').appendChild(murti.cloneNode(true));
  var block = box.querySelector('[data-kc-block]');
  var chips = shapes.map(function (d) {
    var path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', 'kc-chip');
    block.appendChild(path);
    return path;
  });
  body.insertBefore(box, body.firstChild);
  var hit = box.querySelector('[data-kc-hit]');
  var again = box.querySelector('[data-kc-new]');
  var gone = 0;

  function grams(n) { return n >= 1000 ? '1,000 g' : n + ' g'; }
  function draw(speak) {
    box.querySelector('[data-kc-left]').textContent = grams(1000 - gone * 50);
    box.querySelector('[data-kc-off]').textContent = gone * 50 + ' g cut away';
    hit.setAttribute('aria-disabled', String(gone === chips.length));
    if (!speak) return;
    kit.say(gone === chips.length ? '650 grams lie in the pan and 350 stand on the bench: the most a carver said stays of a kilo.' : gone === 0 ? 'A new kilo: 1,000 grams.' : gone * 50 + ' grams cut away, ' + (1000 - gone * 50) + ' left.');
  }
  function fall(path, at) {
    var b = path.getBBox();
    var x = 146 + (at * 37 % 92) - b.x;
    var y = 166 - b.height * 0.55 - Math.floor(at / 4) * 15 - b.y;
    path.style.transform = 'translate(' + x + 'px, ' + y + 'px) scale(0.55)';
    path.style.transformOrigin = b.x + 'px ' + b.y + 'px';
    path.classList.add('kc-off');
  }
  function strike(path) {
    if (gone === chips.length) return;
    var next = path && !path.classList.contains('kc-off') ? path : chips.filter(function (c) { return !c.classList.contains('kc-off'); })[0];
    fall(next, gone);
    gone += 1;
    draw(true);
  }
  hit.addEventListener('click', function () { strike(null); });
  chips.forEach(function (path) { path.addEventListener('click', function () { strike(path); }); });
  again.addEventListener('click', function () {
    chips.forEach(function (path) { path.style.transform = ''; path.classList.remove('kc-off'); });
    gone = 0;
    draw(true);
  });
  draw(false);

  weigh();

  function weigh() {
    var stage = fig.querySelector('[data-stage]');
    var bar = fig.querySelector('.fig-key[role="toolbar"]');
    if (!stage || !bar) return;
    var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
    var words = {
      "k1": "Of 1 kg worked: 300 to 350 g kept in the murti, 600 to 700 g carved away.",
      "k10": "Of 10 kg worked: 3 to 3.5 kg kept, 6 to 7 kg carved away, none of it reused."
    };
    bar.hidden = false;
    buttons.forEach(function (button, index) { button.tabIndex = index === 0 ? 0 : -1; });
    function choose(button) {
      var key = button.getAttribute('data-c');
      var on = button.getAttribute('aria-pressed') !== 'true';
      buttons.forEach(function (other) {
        other.setAttribute('aria-pressed', String(on && other === button));
        other.tabIndex = other === button ? 0 : -1;
      });
      if (on) stage.setAttribute('data-on', key); else stage.removeAttribute('data-on');
      Array.prototype.forEach.call(stage.querySelectorAll('[data-k]'), function (el) {
        var keys = el.getAttribute('data-k').split(' ');
        el.classList.toggle('xx-dim', on && keys.indexOf(key) < 0);
      });
      kit.say(on ? words[key] : "Both weighings shown.");
    }
    buttons.forEach(function (button, index) {
      button.addEventListener('click', function () { choose(button); });
      button.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = buttons[(index + 1) % buttons.length];
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = buttons[(index + buttons.length - 1) % buttons.length];
        else if (event.key === 'Home') next = buttons[0];
        else if (event.key === 'End') next = buttons[buttons.length - 1];
        if (!next) return;
        event.preventDefault();
        buttons.forEach(function (other) { other.tabIndex = other === next ? 0 : -1; });
        next.focus();
      });
    });
  }
});
