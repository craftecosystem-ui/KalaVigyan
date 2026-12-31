BP.figure('fig-strike', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('[data-stage]');
  if (!stage) return;
  var act = stage.querySelector('.sk-act');
  var bar = stage.querySelector('.sk-bar');
  var strike = bar.querySelector('button');
  var count = bar.querySelector('[data-n]');
  var frames = Array.prototype.slice.call(stage.querySelectorAll('.sk-one'));
  var NEAR = [[-138, -63], [-126, -41], [-113, -42], [-101, -43], [-88, -44], [-76, -41]];
  var at = 0;
  var timer = 0;
  function show() {
    frames.forEach(function (frame, place) {
      frame.classList.toggle('at', place === at);
      frame.setAttribute('aria-hidden', String(place !== at));
    });
    count.textContent = String(at);
    strike.textContent = at === frames.length - 1 ? 'Take a new stone' : 'Strike';
  }
  function aim() {
    var spot = NEAR[at];
    act.style.setProperty('--hx', spot[0]);
    act.style.setProperty('--hy', spot[1]);
    act.querySelector('.sk-way').setAttribute('d', 'M' + spot[0] + ' ' + spot[1] + 'L188 5');
    var ring = act.querySelector('.sk-hit');
    ring.setAttribute('cx', spot[0]);
    ring.setAttribute('cy', spot[1]);
  }
  stage.classList.add('on');
  act.hidden = false;
  bar.hidden = false;
  aim();
  show();
  strike.addEventListener('click', function () {
    window.clearTimeout(timer);
    fig.classList.remove('hit');
    if (at === frames.length - 1) {
      at = 0;
      aim();
      show();
      kit.say('A new stone, still in its skin.');
      return;
    }
    aim();
    void act.offsetWidth;
    fig.classList.add('hit');
    at += 1;
    show();
    kit.say('The hammer landed on the near end, and the flake left at the iron. ' + frames[at].querySelector('h4').textContent + '.');
    timer = window.setTimeout(function () { fig.classList.remove('hit'); aim(); }, kit.reduced() ? 0 : 1120);
  });
});
