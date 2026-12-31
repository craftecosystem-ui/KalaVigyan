BP.figure('fig-lit-stone', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('[data-stage]');
  var buttons = Array.prototype.slice.call(fig.querySelectorAll('.picks button'));
  if (!stage || !buttons.length) return;
  var SAID = {
    "raw": "As dug: cloudy brown and yellow.",
    "sun": "After the sun: drier, and some brown stones on their way to red.",
    "little": "Too little heat: the stone has stopped at salmon.",
    "right": "Right: red, rosy, chestnut and white, in clear bands.",
    "again": "Heated slowly and repeatedly: deep blood-red.",
    "much": "Too much heat: the colour is gone."
  };
  var burning = 0;
  function calm() {
    window.clearTimeout(burning);
    stage.classList.remove('burn');
  }
  function hold(index) {
    buttons.forEach(function (button, place) {
      button.setAttribute('aria-pressed', String(place === index));
      button.tabIndex = place === index ? 0 : -1;
    });
  }
  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () {
      calm();
      hold(index);
      stage.setAttribute('data-v', button.dataset.v);
      kit.say(SAID[button.dataset.v]);
    });
    button.addEventListener('keydown', function (event) {
      var step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      buttons[(index + step + buttons.length) % buttons.length].focus();
    });
  });
  if (kit.reduced()) return;
  stage.setAttribute('data-v', 'raw');
  burning = window.setTimeout(function () {
    stage.classList.add('burn');
    void stage.offsetWidth;
    stage.setAttribute('data-v', 'right');
    burning = window.setTimeout(calm, 3400);
  }, 900);
});
