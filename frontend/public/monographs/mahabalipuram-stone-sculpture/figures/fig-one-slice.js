BP.figure('fig-one-slice', function (fig, kit) {
  'use strict';
  function all(selector) { return Array.prototype.slice.call(fig.querySelectorAll(selector)); }
  function rove(bar) {
    var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
    function hold(target) { buttons.forEach(function (button) { button.tabIndex = button === target ? 0 : -1; }); }
    bar.addEventListener('focusin', function (event) { if (buttons.indexOf(event.target) >= 0) hold(event.target); });
    bar.addEventListener('keydown', function (event) {
      var at = buttons.indexOf(document.activeElement);
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (at < 0 || !step) return;
      event.preventDefault();
      buttons[(at + step + buttons.length) % buttons.length].focus();
    });
    hold(buttons[0]);
    bar.hidden = false;
    return buttons;
  }
  var live = fig.querySelector('.os-live');
  var buttons = rove(fig.querySelector('.os-keys'));
  var rows = all('.os-strip li[data-k]');
  var names = ['left', 'torso', 'right'];
  var WALL = 46;
  var now = '6';
  var frame = 0;
  function source(stage) { return fig.querySelector('.os-s[data-s="' + stage + '"]'); }
  function tops(stage) {
    return Array.prototype.map.call(source(stage).querySelectorAll('.sl-top'), function (path) {
      return path.getAttribute('d').slice(1, -1).split('L').map(function (spot) { return spot.split(' ').map(Number); });
    });
  }
  function skin(stage) { return source(stage).querySelector('.sl-wall').getAttribute('class'); }
  function between(from, to, share) {
    return from.map(function (body, at) {
      return body.map(function (spot, index) { return [0, 1].map(function (axis) { return spot[axis] + (to[at][index][axis] - spot[axis]) * share; }); });
    });
  }
  function drawn(bodies, wall) {
    return names.map(function (name, at) {
      var body = bodies[at];
      var quads = body.map(function (a, index) {
        var b = body[(index + 1) % body.length];
        return b[0] >= a[0] ? '' : 'M' + a.join(' ') + 'L' + b.join(' ') + 'L' + b[0] + ' ' + (b[1] + WALL) + 'L' + a[0] + ' ' + (a[1] + WALL) + 'Z';
      }).join('');
      return '<path class="' + wall + '" d="' + quads + '"/><path class="sl-top" d="M' + body.map(function (spot) { return spot.join(' '); }).join('L') + 'Z"/>';
    }).join('');
  }
  function show(stage) {
    var from = tops(now);
    var to = tops(stage);
    var ghost = source('6').querySelector('.sl-ghost').outerHTML;
    var wall = skin(stage);
    var start = 0;
    now = stage;
    cancelAnimationFrame(frame);
    buttons.forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-k') === stage)); });
    rows.forEach(function (row) { row.classList.toggle('on', row.getAttribute('data-k') === stage); });
    function rest() { live.innerHTML = source(stage).innerHTML; }
    function step(time) {
      if (!start) start = time;
      var share = Math.min(1, (time - start) / 700);
      if (share === 1) return rest();
      live.innerHTML = ghost + drawn(between(from, to, share * share * (3 - 2 * share)), wall);
      frame = requestAnimationFrame(step);
    }
    if (kit.reduced()) rest();
    else frame = requestAnimationFrame(step);
  }
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var stage = button.getAttribute('data-k');
      show(stage);
      kit.say(fig.querySelector('.os-strip li[data-k="' + stage + '"] h4').textContent);
    });
  });
});
