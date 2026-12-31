BP.figure('fig-one-stone', function (fig, kit) {
  'use strict';
  var grow = fig.querySelector('[data-grow]');
  if (!grow) return;
  var line = grow.querySelector('.gr-line');
  var next = grow.querySelector('[data-act="next"]');
  var steps = Array.prototype.slice.call(grow.querySelectorAll('.gr-one'));
  var buttons = Array.prototype.slice.call(grow.querySelectorAll('.gr-btns button'));
  var at = 0;
  var name = function (index) { return buttons[index].textContent.trim(); };
  function show(index, tell) {
    at = index;
    steps.forEach(function (step, place) {
      step.classList.toggle('at', place === index);
      step.setAttribute('aria-hidden', String(place !== index));
    });
    buttons.forEach(function (button, place) {
      button.setAttribute('aria-pressed', String(place === index));
      button.classList.toggle('done', place < index);
      button.tabIndex = place === index ? 0 : -1;
    });
    next.textContent = index === steps.length - 1 ? 'Back to the pit' : 'Next: ' + name(index + 1).toLowerCase();
    if (tell) kit.say(name(index) + '. ' + steps[index].querySelector('img').alt.replace('Computed picture: ', ''));
  }
  grow.classList.add('on');
  line.hidden = false;
  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () { show(index, true); });
  });
  next.addEventListener('click', function () { show((at + 1) % steps.length, true); });
  grow.querySelector('.gr-btns').addEventListener('keydown', function (event) {
    var to = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? at + 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? at - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? steps.length - 1 : -1;
    if (to < 0 || to >= steps.length) return;
    event.preventDefault();
    show(to, true);
    buttons[to].focus();
  });
  show(0, false);
});
