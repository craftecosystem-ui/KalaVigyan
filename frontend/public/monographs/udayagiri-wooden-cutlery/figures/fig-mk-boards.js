BP.figure('fig-mk-boards', function (whole, kit) {
  'use strict';
  var fig = whole.querySelector('#fig-mk-one');
  var rows = Array.prototype.slice.call(whole.querySelectorAll('.mb-rows > li'));
  var great = whole.querySelector('#fig-mk-great');
  var steps = Array.prototype.slice.call(fig.querySelectorAll('.on-step'));
  var parts = Array.prototype.slice.call(great.querySelectorAll('.gs-names > li'));
  var every = great.querySelector('[data-all]'), picture = great.querySelector('.gs-all');
  var narrow = window.matchMedia('(max-width: 767px)');
  var stage = great.querySelector('.on-art');
  var under = stage.querySelector('.on-under');
  var over = stage.querySelector('.on-over');
  var slide = great.querySelector('.on-slide input');
  var back = great.querySelector('[data-back]');
  var next = great.querySelector('[data-next]');
  var last = steps.length - 1, all = true, at = 0, shown = -1, frame = 0, hold = null;

  function name(n) { return steps[n].getAttribute('data-name'); }
  function source(img, n) {
    if (img.getAttribute('data-n') === String(n)) return;
    img.setAttribute('data-n', n);
    var stem = stage.getAttribute('data-stem') + (n + 1);
    img.srcset = stem + '-990.webp 990w, ' + stem + '-1980.webp 1980w';
    img.src = stem + '-1980.webp';
  }
  var buttons = rows.map(function (row, n) {
    var button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('data-drawing', '');
    button.setAttribute('aria-label', 'Step ' + (n + 1) + ', ' + name(n));
    button.addEventListener('click', function () { go(n); });
    button.addEventListener('keydown', function (event) {
      var to = { ArrowRight: n + 1, ArrowDown: n + 1, ArrowLeft: n - 1, ArrowUp: n - 1, Home: 0, End: last }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      to = Math.max(0, Math.min(last, to));
      go(to);
      buttons[to].focus();
    });
    row.appendChild(button);
    return button;
  });

  parts.forEach(function (part, n) {
    var button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Step ' + (n + 1) + ', ' + name(n) + ', the whole spoon');
    button.addEventListener('click', function () { go(n); });
    part.appendChild(button);
  });
  function together(yes) {
    if (all === yes) return;
    var held = great.contains(document.activeElement);
    all = yes;
    great.classList.toggle('steps', !yes);
    whole.classList.toggle('all', yes);
    every.setAttribute('aria-pressed', String(yes));
    next.textContent = yes ? 'Start with the block' : 'Next step';
    if (yes) {
      cancelAnimationFrame(frame);
      shown = -1; at = 0;
      back.disabled = next.disabled = false;
      parts.concat(rows).forEach(function (one) { one.classList.remove('now'); });
      buttons.forEach(function (button) { button.setAttribute('aria-pressed', 'false'); button.tabIndex = 0; });
      kit.say('All seven steps at once.');
    }
    if (held && document.activeElement.offsetParent === null) (yes ? every : next).focus({ preventScroll: true });
    if (narrow.matches || great.getBoundingClientRect().top < 0) great.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  function put(value) {
    at = Math.max(0, Math.min(last, value));
    var low = Math.min(last - 1, Math.floor(at)), part = at - low, near = Math.round(at);
    source(under, low); source(over, low + 1);
    stage.style.setProperty('--cut', (part * 100).toFixed(2) + '%');
    stage.classList.toggle('cutting', part > 0 && part < 1);
    slide.value = Math.round(at * 100);
    slide.setAttribute('aria-valuetext', part > 0 && part < 1 ? 'Between step ' + (low + 1) + ', ' + name(low) + ', and step ' + (low + 2) + ', ' + name(low + 1) : 'Step ' + (near + 1) + ', ' + name(near));
    if (near === shown) return;
    shown = near;
    steps.concat(parts).forEach(function (one, n) { one.classList.toggle('now', n % steps.length === near); });
    rows.forEach(function (row, n) { row.classList.toggle('now', n === near); buttons[n].setAttribute('aria-pressed', String(n === near)); buttons[n].tabIndex = n === near ? 0 : -1; });
    back.disabled = false;
    next.disabled = near === last;
    var list = rows[near].parentElement;
    if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: rows[near].offsetLeft - (list.clientWidth - rows[near].offsetWidth) / 2, behavior: kit.reduced() ? 'auto' : 'smooth' });
  }
  function go(to, quietly) {
    cancelAnimationFrame(frame);
    if (to < 0) return together(true);
    to = Math.max(0, Math.min(last, to));
    var first = all;
    together(false);
    if (!quietly) kit.say('Step ' + (to + 1) + ' of ' + steps.length + ', ' + name(to) + '.');
    if (first || kit.reduced()) return put(to);
    var from = at, start = null, time = Math.min(1500, 420 + 700 * Math.abs(to - from));
    frame = requestAnimationFrame(function run(now) {
      if (start === null) start = now;
      var part = Math.min(1, (now - start) / time), eased = part < 0.5 ? 2 * part * part : 1 - Math.pow(2 - 2 * part, 2) / 2;
      put(part === 1 ? to : from + (to - from) * eased);
      if (part < 1) frame = requestAnimationFrame(run);
    });
  }
  function across(event) { var box = stage.getBoundingClientRect(); return Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)); }

  slide.addEventListener('input', function () { cancelAnimationFrame(frame); put(slide.value / 100); });
  slide.addEventListener('change', function () { go(Math.round(at)); });
  slide.addEventListener('keydown', function (event) {
    var to = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[event.key];
    if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); return go(event.key === 'Home' ? 0 : last); }
    if (!to) return;
    event.preventDefault();
    go(Math.round(at) + to);
  });
  every.addEventListener('click', function () { together(true); });
  back.addEventListener('click', function () { go(shown - 1); });
  next.addEventListener('click', function () { go(all ? 0 : shown + 1); });
  picture.addEventListener('click', function (event) {
    var box = picture.getBoundingClientRect(), along = narrow.matches ? (event.clientY - box.top) / box.height : (event.clientX - box.left) / box.width, best = 0;
    parts.forEach(function (part, n) { if (Math.abs(parseFloat(part.style.getPropertyValue('--x')) - along * 100) < Math.abs(parseFloat(parts[best].style.getPropertyValue('--x')) - along * 100)) best = n; });
    go(best);
  });
  stage.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    cancelAnimationFrame(frame);
    hold = { low: Math.min(last - 1, Math.round(at)), x: event.clientX, moved: false };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', function (event) {
    if (!hold || (!hold.moved && Math.abs(event.clientX - hold.x) < 6)) return;
    hold.moved = true;
    put(hold.low + across(event));
  });
  function lift(event) {
    if (!hold) return;
    var moved = hold.moved;
    hold = null;
    if (moved) go(Math.round(at)); else if (event.type === 'pointerup') go(Math.round(at) === last ? 0 : Math.round(at) + 1);
  }
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);

  whole.classList.add('on', 'all');
  steps.forEach(function (step) {
    var first = document.getElementById(step.getAttribute('data-still')), told = first && first.querySelector('.cap');
    if (!first) return;
    var still = document.createElement('figure'), image = first.querySelector('img').cloneNode(false), said = document.createElement('figcaption');
    still.className = 'on-still';
    image.sizes = '(min-width: 1024px) 700px, 100vw';
    said.textContent = told.textContent + ' From the Centre’s film.';
    still.appendChild(image); still.appendChild(said);
    step.insertBefore(still, step.firstChild);
    step.classList.add('with-still');
  });
  great.querySelectorAll('.on-hand-ctl[hidden]').forEach(function (one) { one.hidden = false; });
});
BP.figure('fig-mk-try', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.tr-stage');
  var canvas = stage.querySelector('canvas');
  var tell = { filed: fig.querySelector('[data-filed]'), thin: fig.querySelector('[data-thin]'), broken: fig.querySelector('[data-broken]') };
  var SPOON = 'M0 0C0.1 -1.3 0.1 -2.3 0.5 -3.7C0.9 -5.2 1.5 -7 2.3 -8.6C3.1 -10.2 3.8 -11.9 5.1 -13.4C6.5 -15 8.5 -16.9 10.5 -18.1C12.4 -19.3 14.8 -20 16.9 -20.7C19 -21.3 21.1 -21.8 23.2 -22C25.3 -22.3 27.4 -22.3 29.5 -22.4C31.6 -22.4 33.7 -22.5 35.8 -22.5C37.9 -22.4 40 -22.3 42 -22.1C44.1 -21.8 46.2 -21.5 48.2 -21.1C50.3 -20.8 52.4 -20.4 54.4 -20C56.5 -19.6 58.5 -19.2 60.6 -18.6C62.6 -18 64.7 -17 66.7 -16.2C68.7 -15.4 71 -14.6 72.8 -13.8C74.6 -12.9 76 -11.9 77.6 -11.2C79.3 -10.5 80.9 -10.1 82.6 -9.6C84.2 -9.2 85 -8.9 87.5 -8.6C90 -8.2 93.7 -7.9 97.5 -7.7C101.2 -7.4 106.8 -7.2 109.9 -7.1C113.1 -7 113 -7.1 116.2 -7.2C119.4 -7.3 125.7 -7.6 129.3 -7.8C132.9 -8.1 134.8 -8.5 137.6 -8.8C140.4 -9.1 143.4 -9.4 145.9 -9.7C148.5 -10.1 150.5 -10.4 152.8 -10.8C155.1 -11.2 158.1 -12 159.6 -12.1C161.2 -12.2 161.2 -11.1 162.1 -11.2C162.9 -11.3 163.7 -12.1 164.7 -12.5C165.7 -13 166.9 -13.5 168 -13.8C169.1 -14.1 170.3 -14.4 171.3 -14.4C172.3 -14.3 173.3 -14 174.3 -13.7C175.2 -13.3 176.3 -12.9 177.2 -12.5C178.1 -12.1 178.8 -11.4 179.6 -11.3C180.5 -11.2 181.4 -11.6 182.4 -11.9C183.4 -12.1 184.5 -12.7 185.5 -12.9C186.5 -13.2 187.5 -13.3 188.5 -13.5C189.6 -13.6 190.9 -13.6 191.8 -13.8C192.7 -13.9 193.5 -14 194.1 -14.4C194.7 -14.7 195.1 -15.4 195.5 -16C195.8 -16.7 196.1 -17.5 196.4 -18.2C196.7 -18.9 196.7 -19.3 197.2 -20.2C197.8 -21 198.6 -22.5 199.4 -23.3C200.3 -24.1 201 -24.6 202.1 -25.1C203.1 -25.6 204.4 -25.8 205.6 -26.1C206.9 -26.4 208.4 -26.9 209.7 -26.9C211 -26.9 212 -26.4 213.2 -26.1C214.3 -25.9 215.4 -25.4 216.4 -25.4C217.3 -25.5 218.1 -26 218.9 -26.3C219.8 -26.5 220.5 -26.7 221.5 -26.9C222.4 -27 223.6 -27.3 224.8 -27.1C225.9 -27 227.2 -26.3 228.2 -25.9C229.2 -25.6 229.8 -25.1 230.6 -25C231.5 -24.9 232.1 -25.5 233.2 -25.6C234.3 -25.7 235.9 -25.9 237.2 -25.8C238.4 -25.7 239.7 -25.5 240.7 -25.1C241.6 -24.7 242.2 -24.1 243.1 -23.7C243.9 -23.3 244.9 -22.9 245.8 -22.8C246.6 -22.6 247.2 -22.5 248 -22.6C248.8 -22.7 249.6 -23.1 250.5 -23.2C251.5 -23.3 252.7 -23.3 253.8 -23C254.9 -22.7 256 -21.9 256.9 -21.3C257.9 -20.7 258.5 -19.8 259.3 -19.4C260.1 -18.9 260.8 -18.7 261.8 -18.5C262.7 -18.2 264.2 -18 265.2 -17.7C266.2 -17.5 267.1 -17.3 267.9 -16.8C268.8 -16.3 269.6 -15.7 270.3 -14.9C271 -14.1 271.4 -12.9 271.8 -11.8C272.3 -10.7 272.4 -9.5 272.9 -8.5C273.4 -7.5 274.2 -6.7 274.7 -5.8C275.2 -5 275.7 -4.2 275.8 -3.3C275.9 -2.3 275.8 -1 275.6 0C275.4 1 275 2 274.6 2.9C274.2 3.9 273.7 4.8 273.2 5.8C272.7 6.9 272.4 8.2 271.7 9C271.1 9.8 270.3 10.5 269.1 10.8C268 11.2 266.1 10.8 264.8 11.1C263.6 11.3 262.6 12 261.5 12.6C260.4 13.1 259.3 13.9 258.1 14.4C257 14.8 256 15.2 254.5 15.4C253.1 15.6 251.1 15.5 249.5 15.6C247.9 15.6 246.3 15.5 245 15.8C243.7 16 242.9 16.6 241.9 17.1C241 17.6 240.3 18.2 239.3 18.7C238.3 19.1 237 19.8 236 19.9C234.9 20.1 233.7 19.6 232.7 19.7C231.7 19.8 230.9 20.2 230.1 20.6C229.4 20.9 229.2 21.3 228.3 21.7C227.5 22.1 226.3 22.6 225 22.7C223.7 22.9 222.1 22.9 220.7 22.7C219.3 22.5 217.7 21.7 216.5 21.7C215.4 21.7 215.1 22.5 214 22.8C212.9 23 211.4 23.1 209.9 23C208.4 22.9 206.5 22.6 205 22.2C203.5 21.8 201.8 21.1 200.8 20.6C199.9 20.2 199.7 19.9 199.2 19.3C198.7 18.6 198.2 17.6 197.8 16.7C197.4 15.8 197.2 14.8 196.7 14.1C196.3 13.4 195.9 12.9 195.3 12.5C194.8 12.2 193.8 12.2 193.4 12.1C192.9 12.1 193.3 12.1 192.6 12.1C192 12.1 190.4 12.3 189.3 12.4C188.3 12.4 187.3 12.6 186.3 12.4C185.3 12.3 184.3 11.6 183.4 11.5C182.5 11.4 181.7 11.6 180.9 11.8C180 12.1 179.3 12.6 178.3 12.9C177.3 13.2 176.2 13.6 175 13.7C173.8 13.8 172.3 13.8 171.2 13.7C170.1 13.6 169.3 13.3 168.3 13C167.2 12.7 166 12.2 165.1 12C164.1 11.9 163.4 12.2 162.5 12.4C161.7 12.5 161 12.9 160 13C158.9 13.1 158.5 13.1 156.2 13C153.9 12.9 149.6 12.6 146.3 12.3C142.9 12.1 139.3 11.7 136.3 11.4C133.3 11.1 130.6 10.9 128.1 10.6C125.6 10.4 123.5 10.2 121.4 9.9C119.2 9.7 117.2 9.2 115.2 9C113.1 8.9 111 9.1 108.9 9.1C106.8 9.2 104.7 9.1 102.6 9.2C100.5 9.4 98.2 9.8 96.3 10.1C94.4 10.3 92.9 10.5 91.2 11C89.5 11.4 87.8 12.1 86.1 12.6C84.4 13.2 82.7 13.6 81 14.1C79.3 14.6 77.6 15.1 75.9 15.7C74.2 16.4 72.7 17.1 70.7 17.9C68.8 18.7 66.4 19.7 64.3 20.5C62.2 21.3 60 22 57.9 22.6C55.8 23.2 53.6 23.7 51.5 24.2C49.4 24.6 47.3 24.9 45.2 25.3C43.1 25.6 41 25.9 38.9 26.1C36.8 26.3 34.7 26.4 32.6 26.4C30.5 26.5 28.4 26.5 26.3 26.3C24.3 26.1 22.2 25.7 20.1 25.4C18.1 25 16 24.9 13.9 24.2C11.9 23.5 9.7 22.6 7.9 21.3C6.1 20 4.3 18.4 3.2 16.5C2.1 14.6 1.6 12.1 1.1 10.1C0.6 8.1 0.2 5.9 0 4.3C-0.2 2.6 -0.1 1.3 0 0ZM164.8 7.8C164.8 7.3 164.8 6.4 165 5.8C165.2 5.2 165.6 4.5 166.1 4.1C166.6 3.7 167.3 3.4 167.9 3.2C168.5 3 169.3 2.9 169.9 2.8C170.6 2.8 171.3 2.8 171.9 2.7C172.6 2.7 173.3 2.6 174 2.6C174.6 2.6 175.3 2.5 176 2.5C176.6 2.4 177.3 2.4 178 2.4C178.6 2.4 179.8 2.3 180 2.5C180.2 2.7 179.6 3.1 179.2 3.4C178.7 3.8 177.8 4.2 177.1 4.6C176.4 5 175.7 5.4 175 5.9C174.3 6.4 173.6 7.1 172.9 7.5C172.2 8 171.5 8.5 170.8 8.9C170.1 9.3 169.4 9.7 168.7 9.8C168 9.9 167.3 9.8 166.7 9.7C166.2 9.5 165.8 9.1 165.5 8.8C165.2 8.5 164.9 8.3 164.8 7.8ZM165.4 -5.2C165.3 -5.8 165.4 -6.4 165.6 -7C165.8 -7.5 166.2 -8.1 166.7 -8.4C167.1 -8.7 167.8 -8.8 168.4 -8.8C169.1 -8.8 169.8 -8.6 170.4 -8.4C171 -8.2 171.5 -7.7 172.1 -7.5C172.7 -7.3 173.4 -7.4 173.8 -7.2C174.3 -7 174.9 -6.7 174.8 -6.4C174.7 -6 173.7 -5.6 173.2 -5.2C172.7 -4.8 172.2 -4.2 171.6 -3.8C171 -3.4 170.4 -3.1 169.8 -2.9C169.2 -2.8 168.6 -2.7 168 -2.8C167.5 -2.9 166.8 -3.2 166.3 -3.7C165.9 -4.1 165.6 -4.7 165.4 -5.2ZM173.7 -1.9C173.5 -2.1 173.9 -2.9 174.3 -3.4C174.7 -3.9 175.5 -4.4 176.2 -4.8C176.8 -5.1 177.6 -5.3 178.2 -5.4C178.9 -5.4 179.9 -5.2 180.2 -5C180.5 -4.8 180.3 -4.4 179.9 -4C179.5 -3.7 178.5 -3.2 177.8 -2.9C177.1 -2.6 176.4 -2.2 175.8 -2C175.1 -1.9 174 -1.7 173.7 -1.9ZM181.5 1.6C181.4 1.8 182.4 2 183 2.4C183.5 2.9 184.2 3.6 184.9 4.1C185.6 4.5 186.3 4.9 187.1 5.2C187.8 5.5 188.5 5.8 189.3 5.9C190 6 190.9 5.9 191.5 5.8C192.2 5.6 192.9 5.3 193.3 4.9C193.8 4.4 194.2 3.8 194.5 3.2C194.7 2.6 194.8 1.8 194.6 1.2C194.4 0.6 194 0.2 193.4 -0.1C192.9 -0.5 192 -0.7 191.2 -0.8C190.5 -0.9 189.6 -0.8 188.9 -0.7C188.3 -0.5 187.7 -0.3 187.2 0C186.6 0.2 186.2 0.6 185.8 0.9C185.5 1.1 185.4 1.5 185 1.6C184.7 1.6 184.1 1.2 183.6 1.2C183 1.2 181.6 1.4 181.5 1.6ZM182.1 -3.6C182 -3.9 182.5 -4.5 183 -4.8C183.4 -5.1 184.2 -5.4 185 -5.4C185.8 -5.5 186.8 -5.4 187.5 -5.3C188.2 -5.1 189 -4.9 189.5 -4.6C189.9 -4.4 190.5 -4 190.4 -3.8C190.3 -3.6 189.3 -3.6 188.6 -3.4C187.9 -3.3 186.9 -3.2 186.1 -3.1C185.3 -3 184.5 -2.9 183.8 -3C183.2 -3.1 182.3 -3.3 182.1 -3.6ZM186.6 -6.8C186.5 -7.2 187.2 -7.8 187.7 -8C188.1 -8.3 188.9 -8.2 189.2 -8.4C189.6 -8.6 189.5 -9.1 189.8 -9.4C190.1 -9.7 190.6 -10.1 191.1 -10.3C191.6 -10.5 192.3 -10.7 192.9 -10.7C193.4 -10.7 193.9 -10.4 194.3 -10.1C194.8 -9.8 195.3 -9.3 195.5 -8.8C195.7 -8.2 195.6 -7.5 195.4 -7C195.2 -6.5 194.8 -6.1 194.3 -5.8C193.8 -5.5 193.2 -5.3 192.5 -5.2C191.8 -5.1 190.7 -5.2 190 -5.4C189.3 -5.5 188.6 -5.7 188 -6C187.5 -6.2 186.7 -6.5 186.6 -6.8ZM199.4 8.5C199.7 8.3 201.1 8.9 202.1 9.2C203 9.5 204 9.8 205 10.2C206 10.5 207.1 10.7 208 11.1C208.9 11.5 209.8 11.9 210.4 12.5C211 13.1 211.7 14.1 211.7 14.8C211.8 15.6 211.4 16.5 210.8 17C210.3 17.6 209.3 18.1 208.5 18.1C207.8 18.2 206.9 17.8 206.3 17.5C205.7 17.2 205.1 16.6 204.6 16.1C204.1 15.7 203.7 15.4 203.2 14.8C202.7 14.2 202.1 13.4 201.6 12.7C201.1 12 200.6 11.3 200.2 10.6C199.9 9.9 199.1 8.8 199.4 8.5ZM202.2 -1.1C202.5 -1.7 204 -2.9 204.9 -3.6C205.9 -4.4 207.2 -5.2 208.1 -5.7C208.9 -6.1 209.2 -6.4 209.9 -6.3C210.5 -6.3 211.1 -5.7 211.8 -5.4C212.5 -5.2 214.1 -5.1 214.3 -4.8C214.5 -4.4 213.5 -3.9 212.9 -3.4C212.4 -2.9 211.2 -2.2 211.1 -1.7C210.9 -1.2 211.8 -0.8 212.2 -0.4C212.6 0 213.5 0.5 213.4 0.9C213.3 1.4 212.4 2.1 211.6 2.3C210.7 2.5 209.3 2.5 208.3 2.3C207.3 2.2 206.1 2 205.3 1.7C204.5 1.3 203.9 1 203.4 0.5C202.9 0.1 202 -0.4 202.2 -1.1ZM200.9 -11.4C200.7 -11.7 201.4 -13.1 201.8 -13.9C202.3 -14.7 202.9 -15.5 203.5 -16.3C204.1 -17 204.9 -17.5 205.4 -18.1C205.9 -18.8 206.2 -19.4 206.5 -20.1C206.8 -20.7 206.6 -21.5 206.9 -22C207.2 -22.6 207.8 -23.2 208.2 -23.5C208.7 -23.7 209.3 -23.6 209.7 -23.4C210.1 -23.1 210.5 -22.5 210.6 -21.8C210.7 -21.1 210.6 -19.9 210.4 -19.1C210.3 -18.2 210 -17.5 209.5 -16.9C209.1 -16.2 208.4 -15.6 207.7 -15C206.9 -14.4 205.8 -13.9 205.1 -13.4C204.3 -12.9 203.7 -12.4 203 -12C202.3 -11.7 201.1 -11.1 200.9 -11.4ZM223.2 15.3C222.7 14.9 222 12.8 221.5 11.5C220.9 10.1 220.3 8.8 220 7.4C219.7 6 218.9 3.7 219.5 3.1C220.1 2.5 222.4 3.8 223.7 3.9C225.1 3.9 226.4 3.7 227.5 3.6C228.6 3.5 229.8 2.7 230 3.3C230.2 3.8 229.3 5.5 228.8 6.9C228.2 8.4 227.4 10.6 226.7 11.8C226 13.1 225.4 13.9 224.8 14.4C224.2 15 223.8 15.8 223.2 15.3ZM218.7 -3.2C218.6 -4 220.5 -4.5 221.6 -5.1C222.6 -5.6 223.9 -6.4 225.2 -6.6C226.5 -6.7 228.1 -6.2 229.4 -5.8C230.7 -5.4 232.7 -4.7 233 -4.1C233.3 -3.4 231.8 -2.5 231.1 -1.9C230.5 -1.3 229.8 -0.8 229 -0.3C228.2 0.2 227.5 1 226.4 1C225.3 1 223.5 0.5 222.2 -0.2C221 -1 218.8 -2.4 218.7 -3.2ZM221.1 -9.6C220.7 -10.1 220.9 -12.4 221.1 -13.6C221.3 -14.8 221.7 -16 222.1 -16.8C222.5 -17.6 222.9 -18.5 223.4 -18.5C224 -18.4 224.7 -17.3 225.3 -16.6C226 -15.8 226.7 -14.8 227.4 -13.9C228 -13.1 228.9 -12 229.2 -11.3C229.6 -10.6 229.9 -9.9 229.4 -9.8C228.9 -9.7 227.2 -10.4 226.2 -10.5C225.2 -10.7 224.3 -10.8 223.4 -10.7C222.6 -10.5 221.5 -9.1 221.1 -9.6ZM235.3 14.6C235 14.1 235 13.1 235.2 12.4C235.4 11.7 235.7 11 236.3 10.4C236.9 9.9 238 9.3 238.9 8.9C239.8 8.4 240.7 8.1 241.8 7.8C242.8 7.5 243.9 7.3 245 7.3C246.2 7.2 248.4 7.1 248.8 7.5C249.2 7.9 248 9.1 247.4 9.9C246.7 10.7 245.9 11.6 245 12.3C244.1 12.9 242.8 13.3 241.9 13.8C241 14.3 240.3 15.1 239.5 15.4C238.7 15.7 237.7 15.9 237 15.7C236.3 15.6 235.6 15.2 235.3 14.6ZM235.9 1.1C235.5 0.7 236.4 -0.3 236.8 -1C237.2 -1.8 238.2 -2.5 238.2 -3.2C238.2 -3.9 237.3 -4.4 236.8 -5.1C236.4 -5.7 235.3 -6.6 235.7 -6.9C236.1 -7.2 238.2 -7.1 239.5 -6.9C240.7 -6.7 242.2 -6.3 243.4 -5.9C244.6 -5.5 246 -4.7 246.8 -4.4C247.6 -4.1 248.5 -4.2 248.3 -3.8C248.1 -3.4 246.6 -2.7 245.7 -2C244.7 -1.3 243.8 -0.3 242.7 0.3C241.7 0.9 240.5 1.5 239.4 1.6C238.3 1.8 236.4 1.6 235.9 1.1ZM235.2 -18.2C235.2 -19 235.7 -20.3 236.1 -20.9C236.6 -21.4 237.3 -21.6 237.9 -21.5C238.5 -21.4 238.9 -20.6 239.6 -20.2C240.3 -19.7 241.4 -19.3 242.2 -18.7C243.1 -18.2 244.1 -17.5 244.9 -16.8C245.7 -16.1 246.4 -15.3 247 -14.7C247.5 -14 248.4 -13.4 248.1 -13.1C247.8 -12.8 246.2 -12.7 245.1 -12.8C244 -12.9 242.7 -13.2 241.6 -13.5C240.6 -13.8 239.6 -14 238.7 -14.5C237.8 -14.9 236.9 -15.5 236.3 -16.1C235.7 -16.7 235.2 -17.4 235.2 -18.2ZM251.3 8.2C251.2 8.3 252.7 8.5 253.2 8.8C253.8 9.1 254.2 9.7 254.6 10.1C255.1 10.6 255.4 11.7 255.8 11.7C256.1 11.7 256.7 10.8 256.6 10.3C256.6 9.8 256 9.1 255.5 8.7C255 8.3 254.2 7.9 253.5 7.8C252.8 7.7 251.3 8 251.3 8.2ZM250.6 -13.2C250.2 -13.3 250.2 -14.8 250.3 -15.7C250.4 -16.6 250.9 -17.7 251.2 -18.4C251.6 -19.1 252.2 -19.9 252.6 -19.8C253 -19.7 253.4 -18.8 253.5 -18C253.5 -17.2 253.5 -15.8 253 -15C252.5 -14.2 251.1 -13.1 250.6 -13.2ZM253.1 -1.2C252.8 -1.6 252.7 -2.6 253 -3C253.3 -3.4 254.2 -3.8 254.8 -3.9C255.4 -3.9 256.4 -3.6 256.8 -3.3C257.2 -2.9 257.4 -2.1 257.2 -1.7C256.9 -1.3 255.8 -0.9 255.1 -0.9C254.4 -0.8 253.5 -0.9 253.1 -1.2ZM262.5 5.4C262.1 5.2 261.9 4.4 261.8 3.8C261.8 3.3 261.9 2.4 262.2 2.1C262.5 1.8 263.3 1.7 263.7 2C264.1 2.2 264.5 3 264.6 3.5C264.6 4 264.3 4.7 264 5C263.6 5.3 262.8 5.6 262.5 5.4ZM260.7 -1.7C260.2 -2 260.3 -3 260.5 -3.5C260.7 -4 261.4 -4.7 261.9 -4.7C262.3 -4.7 263.1 -4 263.3 -3.6C263.5 -3.1 263.6 -2.1 263.2 -1.8C262.7 -1.5 261.1 -1.5 260.7 -1.7ZM261.9 -5.9C261.5 -6.2 261.4 -7.5 261.6 -8.2C261.8 -8.9 262.4 -9.8 263 -9.9C263.5 -10 264.4 -9.3 264.6 -8.7C264.8 -8.2 264.7 -7 264.2 -6.5C263.8 -6 262.4 -5.6 261.9 -5.9ZM265.2 -2.2C264.9 -2.4 264.7 -2.9 265 -3.2C265.3 -3.5 266.3 -3.8 267.1 -3.8C267.8 -3.9 269 -3.9 269.6 -3.7C270.1 -3.5 270.4 -2.9 270.2 -2.6C270.1 -2.3 269.3 -1.8 268.7 -1.7C268.1 -1.6 267.3 -1.8 266.7 -1.9C266.1 -1.9 265.5 -2 265.2 -2.2ZM267.6 6.5C267.3 6.1 267 4.9 267 4.2C267.1 3.4 267.3 2.2 267.7 2C268.1 1.7 269 2.1 269.4 2.6C269.8 3.1 270 4.3 270 4.9C270 5.5 269.6 6.1 269.2 6.3C268.8 6.6 268 6.8 267.6 6.5Z';
  var NINE = [7, 8, 9, 10, 11, 12, 13, 14, 15];
  var LEAN = [-1.25, -3.38];
  var FILE = 0.85, SNAP = 1 / 3, GRID = 4;
  var WIDE = { x: 150, y: -33, w: 136, h: 66, q: 10 };
  var SMALL = { x: 193, y: -31, w: 62, h: 58, q: 14 };
  var narrow = window.matchMedia('(max-width: 767px)');
  var holes = SPOON.split('M').slice(1).map(function (one) { return 'M' + one; });
  var rim, paths, seats, view, pen, wood = null, fist = null, held = null, asked = null, board, plank, cut, body, wall, base;
  var open, wide, high, filed = {}, drilled = {}, broken = [], specks = [], last = null, press = null, frame = 0, counted = 0, bases = null;

  function sheet(w, h) { var one = document.createElement('canvas'); one.width = Math.round(w); one.height = Math.round(h); return one; }
  function inUnits(ctx, scale) { ctx.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale); }
  function noise(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

  function seatOf(path, outline) {
    var points = outline.match(/-?\d+\.?\d*/g).map(Number), probe = sheet(1, 1).getContext('2d'), best = null, xs = [], ys = [];
    for (var i = 0; i < points.length; i += 2) { xs.push(points[i]); ys.push(points[i + 1]); }
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    for (var x = x0; x <= x1; x += 0.4) for (var y = y0; y <= y1; y += 0.4) {
      if (!probe.isPointInPath(path, x, y)) continue;
      var near = Infinity;
      for (var j = 0; j < xs.length; j += 1) near = Math.min(near, Math.hypot(xs[j] - x, ys[j] - y));
      if (!best || near > best.r) best = { x: x, y: y, r: near };
    }
    best.r = Math.min(1.7, best.r * 0.72);
    return best;
  }

  function look() {
    view = narrow.matches ? SMALL : WIDE;
    canvas.width = Math.round(view.w * view.q);
    canvas.height = Math.round(view.h * view.q);
    pen = canvas.getContext('2d');
    wide = Math.round(view.w * GRID); high = Math.round(view.h * GRID);
    board = sheet(canvas.width, canvas.height);
    var b = board.getContext('2d');
    b.fillStyle = '#4A1C12'; b.fillRect(0, 0, board.width, board.height);
    for (var i = 0; i < 260; i += 1) {
      b.fillStyle = noise(i + 40) > 0.5 ? 'rgba(20,4,2,0.28)' : 'rgba(150,70,48,0.16)';
      b.fillRect(0, board.height * noise(i + 1), board.width, 1 + view.q * 0.16 * noise(i + 90));
    }
    plank = sheet(canvas.width, canvas.height);
    var p = plank.getContext('2d'), k = wood.naturalWidth / 142;
    p.drawImage(wood, (view.x + LEAN[0] - 148) * k, (view.y + LEAN[1] + 38) * k, view.w * k, view.h * k, 0, 0, plank.width, plank.height);
    base = sheet(canvas.width, canvas.height);
    var s = base.getContext('2d');
    inUnits(s, view.q); s.fill(rim); s.globalCompositeOperation = 'destination-out';
    paths.forEach(function (path, at) { if (at && NINE.indexOf(at) < 0) s.fill(path); });
    cut = sheet(canvas.width, canvas.height); body = sheet(canvas.width, canvas.height); wall = sheet(canvas.width, canvas.height);
    bases = null; counted = 0;
    NINE.forEach(function (at) { filed[at] = true; });
    paint(function (ctx) { NINE.forEach(function (at) { ctx.fill(paths[at]); }); });
    bases = bridges();
    clear();
  }

  function clear() {
    cut.getContext('2d').setTransform(1, 0, 0, 1, 0, 0);
    cut.getContext('2d').clearRect(0, 0, cut.width, cut.height);
    filed = {}; drilled = {}; broken = []; specks = []; last = null; press = null; held = null;
    read();
  }
  function paint(how) { var ctx = cut.getContext('2d'); inUnits(ctx, view.q); ctx.fillStyle = '#000'; ctx.strokeStyle = '#000'; how(ctx); read(); }
  function shape(under) {
    var ctx = body.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(under, 0, 0);
    ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(cut, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
  function read() {
    shape(base);
    var small = sheet(wide, high), ctx = small.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(body, 0, 0, wide, high);
    var data = ctx.getImageData(0, 0, wide, high).data;
    open = new Uint8Array(wide * high);
    for (var i = 0; i < open.length; i += 1) open[i] = data[i * 4 + 3] < 128 ? 1 : 0;
  }
  function cell(x, y) {
    var cx = Math.round((x - view.x) * GRID - 0.5), cy = Math.round((y - view.y) * GRID - 0.5);
    return cx < 0 || cy < 0 || cx >= wide || cy >= high ? -1 : cy * wide + cx;
  }
  function isOpen(x, y) { var at = cell(x, y); return at >= 0 && open[at] === 1; }

  function rooms() {
    var room = new Int16Array(wide * high), next = 0, stack = [];
    for (var i = 0; i < open.length; i += 1) {
      if (!open[i] || room[i]) continue;
      next += 1; room[i] = next; stack.push(i);
      while (stack.length) {
        var at = stack.pop(), x = at % wide;
        [x > 0 ? at - 1 : -1, x < wide - 1 ? at + 1 : -1, at - wide, at + wide].forEach(function (to) {
          if (to >= 0 && to < open.length && open[to] && !room[to]) { room[to] = next; stack.push(to); }
        });
      }
    }
    return room;
  }
  function bridges() {
    var room = rooms(), names = {}, found = {}, joined = [];
    seats.forEach(function (seat, at) {
      if (!at || (NINE.indexOf(at) >= 0 && !drilled[at] && !filed[at])) return;
      var c = cell(seat.x, seat.y), r = c < 0 ? 0 : room[c];
      if (!r) return;
      if (names[r] === undefined) names[r] = at; else joined.push([names[r], at]);
    });
    var from = new Int32Array(room.length).fill(-1);
    for (var i = 0; i < room.length; i += 1) if (room[i]) from[i] = i;
    function far(at, to) { var dx = at % wide - to % wide, dy = Math.floor(at / wide) - Math.floor(to / wide); return dx * dx + dy * dy; }
    function take(at, by) { if (by >= 0 && by < from.length && from[by] >= 0 && (from[at] < 0 || far(at, from[by]) < far(at, from[at]))) from[at] = from[by]; }
    for (i = 0; i < from.length; i += 1) if (!room[i]) { take(i, i - wide); if (i % wide) { take(i, i - 1); take(i, i - wide - 1); } if (i % wide < wide - 1) take(i, i - wide + 1); }
    for (i = from.length - 1; i >= 0; i -= 1) if (!room[i]) { take(i, i + wide); if (i % wide < wide - 1) { take(i, i + 1); take(i, i + wide + 1); } if (i % wide) take(i, i + wide - 1); }
    for (i = 0; i < from.length - wide; i += 1) {
      if (from[i] < 0) continue;
      [i + 1, i + wide].forEach(function (to) {
        if (from[to] < 0 || (to === i + 1 && to % wide === 0)) return;
        var a = room[from[i]], b = room[from[to]];
        if (a === b) return;
        a = names[a] === undefined ? 0 : names[a]; b = names[b] === undefined ? 0 : names[b];
        if (a === b || (NINE.indexOf(a) < 0 && NINE.indexOf(b) < 0)) return;
        var key = Math.min(a, b) + '-' + Math.max(a, b), w = Math.sqrt(far(from[i], from[to])) / GRID;
        if (!found[key] || w < found[key].w) found[key] = { w: w, a: [view.x + (from[i] % wide + 0.5) / GRID, view.y + (Math.floor(from[i] / wide) + 0.5) / GRID], b: [view.x + (from[to] % wide + 0.5) / GRID, view.y + (Math.floor(from[to] / wide) + 0.5) / GRID] };
      });
    }
    joined.forEach(function (pair) { found[Math.min(pair[0], pair[1]) + '-' + Math.max(pair[0], pair[1])] = { w: 0, a: null, b: null }; });
    return found;
  }

  function judge() {
    var now = bridges(), least = 1, fresh = null;
    Object.keys(now).forEach(function (key) {
      if (!bases[key] || bases[key].w > 9) return;
      var left = now[key].w / bases[key].w, known = broken.some(function (one) { return one.key === key; });
      if (known) return;
      if (left < SNAP) { fresh = { key: key, a: now[key].a || bases[key].a, b: now[key].b || bases[key].b }; broken.push(fresh); snap(fresh); }
      else least = Math.min(least, left);
    });
    NINE.forEach(function (at) { if (drilled[at] && !filed[at] && share(at) > 0.88) { filed[at] = true; paint(function (ctx) { ctx.fill(paths[at]); }); } });
    var done = NINE.filter(function (at) { return filed[at]; }).length;
    tell.filed.textContent = done + ' of 9';
    tell.thin.textContent = broken.length ? 'given way' : done ? Math.round(least * 100) + '%' : 'not yet cut';
    tell.broken.textContent = String(broken.length);
    counted = performance.now();
    return { fresh: fresh, least: least, done: done };
  }
  function share(at) {
    var ctx = pen, inside = 0, gone = 0, seat = seats[at], reach = 9;
    for (var x = seat.x - reach; x <= seat.x + reach; x += 0.4) for (var y = seat.y - reach; y <= seat.y + reach; y += 0.4) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      var hit = ctx.isPointInPath(paths[at], x, y);
      ctx.restore();
      if (hit) { inside += 1; if (isOpen(x, y)) gone += 1; }
    }
    return inside ? gone / inside : 0;
  }
  function snap(one) {
    var dx = one.b[0] - one.a[0], dy = one.b[1] - one.a[1], long = Math.hypot(dx, dy) || 1;
    var ux = dx / long, uy = dy / long;
    paint(function (ctx) {
      ctx.lineWidth = 0.55; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(one.a[0] - ux, one.a[1] - uy);
      for (var i = 1; i < 6; i += 1) { var side = (i % 2 ? 1 : -1) * 0.32; ctx.lineTo(one.a[0] + dx * i / 6 - uy * side, one.a[1] + dy * i / 6 + ux * side); }
      ctx.lineTo(one.b[0] + ux, one.b[1] + uy); ctx.stroke();
    });
  }
  function thinnest() { return broken.length ? 'the thinnest bridge still standing keeps ' : 'the thinnest bridge keeps '; }
  function report(found, otherwise) {
    if (found.fresh) return kit.say('Too much wood is gone: a bridge has given way, and nothing can put it back.');
    if (found.done === 9) return kit.say(found.least < 0.9 ? 'All nine are open, and ' + thinnest() + Math.round(found.least * 100) + ' per cent of the traced spoon’s width.' : 'All nine are open, and every bridge ' + (broken.length ? 'still standing ' : '') + 'is as wide as on the traced spoon.');
    kit.say(otherwise);
  }

  function tool(x, y) {
    var k = view.q / 15.4;
    pen.save(); pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.shadowColor = 'rgba(30,10,4,0.42)'; pen.shadowBlur = 1.6 * view.q; pen.shadowOffsetX = 0.9 * view.q; pen.shadowOffsetY = 1.9 * view.q;
    pen.drawImage(fist, (x - view.x) * view.q - 612 * k, (y - view.y) * view.q - 556 * k, fist.naturalWidth * k, fist.naturalHeight * k);
    pen.restore();
  }
  function tinted(colour) {
    var tone = wall.getContext('2d');
    tone.setTransform(1, 0, 0, 1, 0, 0); tone.globalCompositeOperation = 'copy'; tone.drawImage(body, 0, 0); tone.globalCompositeOperation = 'source-in'; tone.fillStyle = colour; tone.fillRect(0, 0, wall.width, wall.height); tone.globalCompositeOperation = 'source-over';
  }
  function draw() {
    if (!pen) return;
    shape(plank);
    var q = view.q, deep = Math.ceil(3.4 * q / 1.5);
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalCompositeOperation = 'source-over';
    pen.drawImage(board, 0, 0);
    tinted('rgba(24,6,2,0.72)');
    pen.drawImage(wall, 2.9 * q, 5.6 * q);
    tinted('#7A4E2C');
    for (var i = deep; i > deep * 0.45; i -= 1) pen.drawImage(wall, 1.25 * q * i / deep, 3.38 * q * i / deep);
    tinted('#A9774A');
    for (; i > 0; i -= 1) pen.drawImage(wall, 1.25 * q * i / deep, 3.38 * q * i / deep);
    pen.drawImage(body, 0, 0);
    inUnits(pen, view.q);
    specks.forEach(function (s) { pen.fillStyle = s.c; pen.fillRect(s.x, s.y, s.r, s.r * 0.6); });
    if (held) tool(held[0], held[1]);
  }

  function rest() {
    clear();
    [7, 8, 9].forEach(function (at) { drilled[at] = filed[at] = true; });
    [10, 11, 12].forEach(function (at) { drilled[at] = true; });
    paint(function (ctx) {
      [7, 8, 9].forEach(function (at) { ctx.fill(paths[at]); });
      [10, 11, 12].forEach(function (at) { ctx.beginPath(); ctx.arc(seats[at].x, seats[at].y, seats[at].r, 0, 7); ctx.fill(); });
      ctx.save(); ctx.clip(paths[11]); ctx.beginPath(); ctx.ellipse(seats[11].x - 0.6, seats[11].y, 5, 2.4, 0, 0, 7); ctx.fill(); ctx.restore();
    });
    held = [seats[11].x + 3, seats[11].y + 1];
    judge(); draw();
  }

  function drill(at) {
    var seat = seats[at];
    drilled[at] = true; last = at; held = null;
    paint(function (ctx) { ctx.beginPath(); ctx.arc(seat.x, seat.y, seat.r, 0, 7); ctx.fill(); });
    for (var i = 0; i < 26; i += 1) speck(seat.x + (noise(i + at) - 0.5) * 8, seat.y + (noise(i + at + 50) - 0.5) * 8);
    draw();
  }
  function speck(x, y) { specks.push({ x: x, y: y, r: 0.14 + 0.24 * noise(specks.length + x), c: noise(x * 3 + y) > 0.5 ? '#F6E6C8' : '#DDB98A' }); if (specks.length > 160) specks.shift(); }
  function under(x, y) {
    var plain = sheet(1, 1).getContext('2d'), found = 0;
    NINE.forEach(function (at) { if (plain.isPointInPath(paths[at], x, y)) found = at; });
    if (found) return found;
    NINE.forEach(function (at) { if (Math.hypot(seats[at].x - x, seats[at].y - y) < 4) found = at; });
    return found;
  }
  function rub(x, y) {
    var ctx = cut.getContext('2d'); inUnits(ctx, view.q); ctx.beginPath(); ctx.arc(x, y, FILE, 0, 7); ctx.fill();
    var r = FILE * GRID, cx = (x - view.x) * GRID - 0.5, cy = (y - view.y) * GRID - 0.5;
    for (var gy = Math.ceil(cy - r); gy <= cy + r; gy += 1) for (var gx = Math.ceil(cx - r); gx <= cx + r; gx += 1) if (gx >= 0 && gy >= 0 && gx < wide && gy < high && Math.hypot(gx - cx, gy - cy) <= r) open[gy * wide + gx] = 1;
  }
  function run(now) {
    if (!press) return;
    var time = Math.min(40, now - (press.then || now)), quick = time * 0.075, slow = time * 0.0085;
    press.then = now;
    for (var i = 0; i < 60; i += 1) {
      var dx = press.to[0] - press.at[0], dy = press.to[1] - press.at[1], long = Math.hypot(dx, dy);
      if (long < 0.05) break;
      dx /= long; dy /= long;
      var bite = !isOpen(press.at[0] + dx * FILE, press.at[1] + dy * FILE), left = bite ? slow : quick, step = Math.min(0.2, long, left);
      if (step <= 0.001) break;
      if (bite) { slow -= step; quick = 0; press.wood += step; if (noise(press.wood * 91) > 0.55) speck(press.at[0] + (noise(press.wood * 7) - 0.5) * 5, press.at[1] + noise(press.wood * 13) * 4); }
      else quick -= step;
      press.at = [press.at[0] + dx * step, press.at[1] + dy * step];
      rub(press.at[0], press.at[1]);
    }
    held = press.at;
    var px = press.to[0] - press.at[0], py = press.to[1] - press.at[1], pull = Math.hypot(px, py) || 1, edge = [press.at[0] + px / pull * FILE, press.at[1] + py / pull * FILE];
    press.hard = pull > 7 && press.wood > 0.4 && !within(edge) ? (press.hard || 0) + time : 0;
    if (press.hard > 160 && shove(edge)) { press = null; judge(); draw(); kit.say(SNAPPED); return; }
    if (now - counted > 140 && press.wood > press.seen + 0.3) { press.seen = press.wood; var found = judge(); if (found.fresh) report(found); }
    draw();
    frame = requestAnimationFrame(run);
  }

  var SNAPPED = 'Pressed hard sideways, and the narrow bridge has snapped. Nothing can put it back.';
  function within(at) { var plain = sheet(1, 1).getContext('2d'); return NINE.some(function (one) { return plain.isPointInPath(paths[one], at[0], at[1]); }); }
  function shove(at, own) {
    var now = bridges(), best = null, spare = null;
    Object.keys(now).forEach(function (key) {
      var one = now[key];
      if (!one.a || !bases[key] || one.w > 6.5 || broken.some(function (old) { return old.key === key; })) return;
      if (own && key.split('-').indexOf(String(own)) < 0) {
        if (!spare || one.w < spare.near) spare = { key: key, a: one.a, b: one.b, near: one.w };
        return;
      }
      var near = own ? one.w : Math.hypot((one.a[0] + one.b[0]) / 2 - at[0], (one.a[1] + one.b[1]) / 2 - at[1]);
      if ((own || near < 5) && (!best || near < best.near)) best = { key: key, a: one.a, b: one.b, near: near };
    });
    best = best || spare;
    if (!best) return false;
    broken.push(best); snap(best); held = [best.a[0], best.a[1]];
    for (var i = 0; i < 18; i += 1) speck((best.a[0] + best.b[0]) / 2 + (noise(i + 3) - 0.5) * 5, (best.a[1] + best.b[1]) / 2 + (noise(i + 33) - 0.5) * 5);
    return true;
  }

  function load() {
    function fetched(src) {
      return new Promise(function (done, failed) {
        var image = new Image();
        image.onload = function () { done(image); };
        image.onerror = failed;
        image.src = src;
      });
    }
    if (!asked) asked = Promise.all([fetched(stage.getAttribute('data-plank')), fetched(stage.getAttribute('data-hand'))]).then(function (two) { wood = two[0]; fist = two[1]; });
    return asked;
  }
  function ready(then) {
    if (pen) return then();
    load().then(function () {
      if (!pen) {
        paths = holes.map(function (one) { return new Path2D(one); });
        rim = paths[0];
        seats = holes.map(function (one, at) { return at ? seatOf(paths[at], one) : null; });
        look(); rest();
        canvas.hidden = false;
      }
      then();
    }, function () { kit.say('The wood could not be loaded. Try again when the connection is back.'); asked = null; });
  }
  narrow.addEventListener('change', function () {
    setTimeout(function () {
      if (!pen || view === (narrow.matches ? SMALL : WIDE)) return;
      press = null; look(); rest(); kit.say('');
    }, 300);
  });
  function spot(event) { var seat = canvas.getBoundingClientRect(); return [view.x + (event.clientX - seat.left) / seat.width * view.w, view.y + (event.clientY - seat.top) / seat.height * view.h]; }

  canvas.addEventListener('pointerdown', function (event) {
    if (event.button || !pen) return;
    var at = spot(event), one = under(at[0], at[1]);
    event.preventDefault();
    if (one && !drilled[one]) { drill(one); report(judge(), 'Drilled: a round hole inside the outline. Now drag from the hole towards the line.'); }
    if (!isOpen(at[0], at[1]) && !(one && drilled[one])) { kit.say('A file needs a hole to start from. Press inside one of the pencilled outlines to drill it.'); return; }
    if (one) last = one;
    var from = isOpen(at[0], at[1]) ? at : [seats[one].x, seats[one].y];
    canvas.setPointerCapture(event.pointerId);
    press = { at: from, to: at, wood: 0, seen: 0 }; held = from;
    cancelAnimationFrame(frame); frame = requestAnimationFrame(run);
  });
  canvas.addEventListener('pointermove', function (event) { if (press) press.to = spot(event); });
  function lift() {
    if (!press) return;
    var rubbed = press.wood;
    cancelAnimationFrame(frame); press = null; read();
    var found = judge(); draw();
    if (rubbed > 0.3) report(found, last && filed[last] ? 'Filed out to its line. ' + (found.least < 0.98 ? 'T' + thinnest().slice(1) + Math.round(found.least * 100) + ' per cent of the traced spoon’s width.' : 'The bridges beside it are as wide as on the traced spoon.') : 'Wood still stands inside the outline. File on, and stop at the line.');
  }
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);

  fig.querySelector('[data-drill]').addEventListener('click', function () {
    ready(function () {
      var next = NINE.filter(function (at) { return !drilled[at]; })[0];
      if (!next) return kit.say('All nine holes are drilled. File them out to their lines.');
      drill(next); report(judge(), 'Drilled: a round hole inside the outline, all of it still wood round it.');
    });
  });
  fig.querySelector('[data-file]').addEventListener('click', function () {
    ready(function () {
      var next = last && drilled[last] && !filed[last] ? last : NINE.filter(function (at) { return drilled[at] && !filed[at]; })[0];
      if (!next) return kit.say(NINE.every(function (at) { return filed[at]; }) ? 'All nine are filed out to their lines.' : 'No drilled hole is waiting. Drill the next one first.');
      last = next; filed[next] = true; held = [seats[next].x + 2, seats[next].y + 1];
      paint(function (ctx) { ctx.fill(paths[next]); });
      report(judge(), 'Filed out to its line, and no further.'); draw();
    });
  });
  fig.querySelector('[data-far]').addEventListener('click', function () {
    ready(function () {
      var one = last && filed[last] ? last : NINE.filter(function (at) { return filed[at]; }).pop();
      if (!one) return kit.say('File an opening out to its line first.');
      last = one; seats[one].over = (seats[one].over || 0) + 1.1;
      paint(function (ctx) { ctx.lineJoin = 'round'; ctx.lineWidth = seats[one].over; ctx.stroke(paths[one]); });
      var found = judge(); draw();
      report(found, 'Filed past the line: ' + thinnest() + Math.round(found.least * 100) + ' per cent of the traced spoon’s width.');
    });
  });
  fig.querySelector('[data-push]').addEventListener('click', function () {
    ready(function () {
      var one = last && filed[last] ? last : NINE.filter(function (at) { return filed[at]; }).pop();
      if (!one) return kit.say('File an opening out to its line first. Then there is a bridge to press on.');
      if (!shove(null, one)) return kit.say('No narrow bridge is left to press on. File more openings first.');
      judge(); draw(); kit.say(SNAPPED);
    });
  });
  fig.querySelector('[data-again]').addEventListener('click', function () {
    ready(function () { seats.forEach(function (seat) { if (seat) seat.over = 0; }); clear(); judge(); draw(); kit.say('A fresh handle: nine outlines, not one hole. Press inside an outline to drill it.'); });
  });
  kit.seen(function (on) { if (on) ready(function () {}); });
  fig.querySelectorAll('.tr-hand[hidden]').forEach(function (one) { one.hidden = false; });
});
