BP.figure('fig-wall', function (fig, kit) {
  'use strict';
  var wall = fig.querySelector('.wl');
  var tiles = Array.prototype.slice.call(fig.querySelectorAll('[data-tile]'));
  var controls = fig.querySelector('.dnc-controls');
  var before = fig.querySelector('[data-before]');
  var play = fig.querySelector('[data-play]');
  var timers = [];
  function raw(tile) { return tile.classList.contains('wl-raw'); }
  function name(tile, index) {
    tile.setAttribute('aria-pressed', String(raw(tile)));
    tile.setAttribute('aria-label', 'Tile ' + (index + 1) + (raw(tile) ? ', before the fire' : ', fired'));
  }
  var WORDS = ['Every tile has', 'One tile has not', 'Two tiles have not', 'Three tiles have not', 'Four tiles have not', 'Five tiles have not', 'Six tiles have not', 'Seven tiles have not', 'Eight tiles have not', 'Nine tiles have not', 'Ten tiles have not', 'Eleven tiles have not', 'Twelve tiles have not', 'Thirteen tiles have not', 'Fourteen tiles have not', 'No tile has'];
  var count = fig.querySelector('[data-count]');
  function tally() { count.textContent = WORDS[tiles.filter(raw).length] + ' been through the kiln.'; }
  function set(tile, on) { tile.classList.toggle('wl-raw', on); name(tile, tiles.indexOf(tile)); tally(); }
  function halt() { timers.forEach(window.clearTimeout); timers = []; }
  function arrive() {
    if (kit.reduced() || !('IntersectionObserver' in window)) { fig.setAttribute('data-lit', ''); return; }
    var last = tiles.filter(raw)[0];
    tiles.forEach(function (tile) { set(tile, true); });
    fig.setAttribute('data-lit', '');
    var watch = new IntersectionObserver(function (seen) {
      if (!seen.some(function (each) { return each.isIntersecting && each.intersectionRect.height > 110; })) return;
      watch.disconnect();
      if (timers.length || kit.reduced() || !tiles.every(raw)) return;
      tiles.forEach(function (tile) {
        if (tile === last) return;
        timers.push(window.setTimeout(function () { set(tile, false); }, 700 + (tile.offsetLeft / wall.offsetWidth) * 2200 + (tile.offsetTop / wall.offsetHeight) * 500));
      });
      timers.push(window.setTimeout(function () { timers = []; }, 4400));
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] });
    watch.observe(wall);
    kit.onMotion(function () { if (kit.reduced() && tiles.every(raw)) { halt(); watch.disconnect(); tiles.forEach(function (tile) { set(tile, tile === last); }); } });
  }
  function mark() { before.setAttribute('aria-pressed', String(tiles.every(raw))); }
  function all(on) { tiles.forEach(function (tile) { set(tile, on); }); mark(); }
  function columns() {
    var top = tiles[0].offsetTop, n = 0;
    while (n < tiles.length && tiles[n].offsetTop === top) n += 1;
    return n || 1;
  }
  function reach(index) {
    tiles.forEach(function (tile, at) { tile.tabIndex = at === index ? 0 : -1; });
  }
  tiles.forEach(function (tile, index) {
    tile.disabled = false;
    name(tile, index);
    tile.addEventListener('click', function () {
      halt();
      set(tile, !raw(tile));
      reach(index);
      mark();
      kit.say(raw(tile) ? 'Before the fire: the cobalt and the copper are nearly black, the white coat a dull white.' : 'After the fire: cobalt deep blue, copper turquoise, the coat white under the glaze.');
    });
    tile.addEventListener('keydown', function (event) {
      var n = columns(), step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[event.key];
      var next = event.key === 'Home' ? 0 : event.key === 'End' ? tiles.length - 1 : step === undefined ? -1 : index + step;
      if (next < 0 || next >= tiles.length) return;
      event.preventDefault();
      reach(next);
      tiles[next].focus();
    });
  });
  reach(9);
  before.addEventListener('click', function () {
    halt();
    var on = !tiles.every(raw);
    all(on);
    kit.say(on ? 'Before the fire: the whole wall is painted, and there is no blue on it.' : 'After the fire: cobalt deep blue, copper turquoise, the coat white under the glaze.');
  });
  play.addEventListener('click', function () {
    halt();
    if (kit.reduced()) { all(false); kit.say('Fired: cobalt deep blue, copper turquoise, the coat white under the glaze.'); return; }
    all(true);
    kit.say('In the kiln.');
    tiles.forEach(function (tile, index) {
      timers.push(window.setTimeout(function () { set(tile, false); }, 1300 + ((index * 7) % 15) * 110));
    });
    timers.push(window.setTimeout(function () { mark(); kit.say('Fired: cobalt deep blue, copper turquoise, the coat white under the glaze.'); }, 4000));
  });
  kit.onMotion(function () { if (kit.reduced() && timers.length) { halt(); all(false); } });
  wall.classList.add('wl-near');
  arrive();
  controls.hidden = false;
});
