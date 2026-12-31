BP.figure('fig-river-walk', function (fig, kit) {
  'use strict';
  var win = fig.querySelector('[data-win]');
  var go = fig.querySelector('[data-go]');
  var tell = fig.querySelector('[data-tell]');
  var keys = Array.prototype.slice.call(go.querySelectorAll('button'));
  var stops = fig.querySelectorAll('.rw-list .rw-stop');
  var svg = win.querySelector('svg');
  var here = -1;
  var frame = 0;

  function wide() { return svg.getBoundingClientRect().width / keys.length; }
  function show(at) {
    if (at === here) return;
    here = at;
    keys.forEach(function (key, n) { if (n === at) key.setAttribute('aria-current', 'step'); else key.removeAttribute('aria-current'); });
    Array.prototype.forEach.call(stops, function (stop, n) { stop.toggleAttribute('data-here', n === at); });
    tell.replaceChildren.apply(tell, Array.prototype.slice.call(stops[at].cloneNode(true).childNodes));
    if (!kit.reduced() && at > 2 && at < 6) {
      Array.prototype.forEach.call(fig.querySelectorAll('[data-col]'), function (col, n) {
        if (Math.floor(n / 2) === at - 3) {
          col.removeAttribute('data-up');
          void col.getBoundingClientRect();
          col.setAttribute('data-up', '');
        }
      });
    }
  }
  function read() {
    frame = 0;
    var end = win.scrollLeft + win.clientWidth >= win.scrollWidth - 4;
    show(end ? keys.length - 1 : win.scrollLeft < 4 ? 0 : Math.max(0, Math.min(keys.length - 1, Math.floor((win.scrollLeft + win.clientWidth / 2) / wide()))));
  }
  win.addEventListener('scroll', function () { if (!frame) frame = window.requestAnimationFrame(read); }, { passive: true });
  keys.forEach(function (key, at) {
    key.addEventListener('click', function () {
      win.scrollTo({ left: Math.max(0, wide() * (at + 0.5) - win.clientWidth / 2), behavior: kit.reduced() ? 'auto' : 'smooth' });
      kit.say('Stop ' + (at + 1) + ' of ' + keys.length + ': ' + key.textContent + '.');
    });
  });
  go.hidden = false;
  show(0);
});
