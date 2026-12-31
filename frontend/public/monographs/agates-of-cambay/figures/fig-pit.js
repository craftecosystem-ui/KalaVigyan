BP.figure('fig-pit', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.pi');
  var button = fig.querySelector('[data-act="count"]');
  button.hidden = false;
  button.addEventListener('click', function () {
    var on = stage.classList.toggle('counted');
    button.setAttribute('aria-pressed', String(on));
    kit.say(on ? 'Two at the rim and eleven below: thirteen.' : 'The numbers are gone.');
  });
});
