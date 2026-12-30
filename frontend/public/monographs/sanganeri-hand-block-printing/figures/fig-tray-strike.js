BP.figure('fig-tray-strike', function (fig, kit) {
  'use strict';
  var svg = fig.querySelector('.ts-svg');
  var ctl = fig.querySelector('.ts-ctl');
  var scene = fig.querySelector('[data-scene]');
  var one = scene.querySelector('.ts-one');
  var two = scene.querySelector('.ts-two');
  var black = Array.prototype.slice.call(scene.querySelectorAll('[data-k]'));
  var cups = Array.prototype.slice.call(scene.querySelectorAll('[data-f]'));
  var row = black[0].parentNode;
  var buttons = Array.prototype.slice.call(ctl.querySelectorAll('[data-run]'));
  var PLACES = 10;
  var struck = 6;
  var SAID = {
    charge: 'Charge: the block is lowered onto the pad, and the colour wets its relief.',
    strike: 'Strike: the fist presses the block onto the cloth, and the padded bench yields beneath it.'
  };

  function fill(list, key) {
    var pattern = list[0];
    for (var at = list.length; at < PLACES; at += 1) {
      var copy = pattern.cloneNode(true);
      copy.setAttribute(key, at);
      copy.setAttribute('transform', 'translate(' + (31 + at * 112) + ' 278) scale(.5)');
      row.appendChild(copy);
      list.push(copy);
    }
  }

  function draw() {
    black.forEach(function (each, at) { each.toggleAttribute('data-off', at >= struck); });
    cups.forEach(function (each, at) { each.toggleAttribute('data-off', at >= struck - 3); });
    one.setAttribute('transform', 'translate(' + (70 + Math.min(PLACES - 1, struck) * 112) + ' 0)');
    two.setAttribute('transform', 'translate(' + (70 + Math.max(0, struck - 3) * 112) + ' 0)');
  }

  function act(who, name) {
    who.removeAttribute('data-hit');
    who.removeAttribute('data-dip');
    if (kit.reduced()) return;
    who.getBoundingClientRect();
    who.setAttribute(name, '');
  }

  function strike() {
    if (struck >= PLACES + 3) {
      struck = 0;
      draw();
      kit.say('A new row. The outline printer goes ahead alone; after three strikes the filler printer follows.');
      return;
    }
    struck += 1;
    if (struck <= PLACES) act(one, 'data-hit');
    if (struck > 3) act(two, 'data-hit');
    setTimeout(draw, kit.reduced() ? 0 : 400);
    kit.say(struck <= 3 ? 'Strike ' + struck + ': the outline, black at once. ' + (3 - struck ? '' : 'The filler printer can begin.') : struck <= PLACES ? 'Strike ' + struck + ': one printer sets the next outline, the other fills the cups three sprigs behind.' : 'The outlines are done; the filler printer goes on to the end of the row.');
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var run = button.getAttribute('data-run');
      svg.classList.remove('run-charge', 'run-strike');
      if (!kit.reduced()) {
        svg.getBoundingClientRect();
        svg.classList.add('run-' + run);
      }
      kit.say(SAID[run]);
    });
  });
  scene.querySelector('[data-both="strike"]').addEventListener('click', strike);
  scene.querySelector('[data-both="charge"]').addEventListener('click', function () {
    act(one, 'data-dip');
    act(two, 'data-dip');
    kit.say('Both printers lower their blocks onto the pad in the tray, one into the iron black, the other into the begar.');
  });
  svg.addEventListener('animationend', function () { svg.classList.remove('run-charge', 'run-strike'); });
  scene.addEventListener('animationend', function (event) {
    var who = event.target.closest('.ts-man');
    if (who) { who.removeAttribute('data-hit'); who.removeAttribute('data-dip'); }
  });
  fill(black, 'data-k');
  fill(cups, 'data-f');
  draw();
  scene.querySelector('.ts-both').hidden = false;
  ctl.hidden = false;
});
