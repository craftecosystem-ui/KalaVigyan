BP.figure('fig-rock-of-years', function (fig, kit) {
  'use strict';
  function pick(bar, choose) {
    var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
    function set(index) {
      buttons.forEach(function (button, place) {
        button.setAttribute('aria-pressed', String(place === index));
        button.tabIndex = place === index ? 0 : -1;
      });
    }
    buttons.forEach(function (button, index) {
      button.addEventListener('click', function () { set(index); choose(button.dataset.v, button); });
      button.addEventListener('keydown', function (event) {
        var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        buttons[(index + step + buttons.length) % buttons.length].focus();
      });
    });
    return set;
  }
  var stage = fig.querySelector('.stage');
  var said = {
    "all": "The whole face: two worked ends, raw rock between them, one painted line.",
    "dated": "Only what is dated: the 7th and 8th centuries at one end, 1957 and 1984 at the other.",
    "said": "Only what is claimed: one unbroken line, painted from end to end.",
    "raw": "Only the raw rock: more than 1,100 years with no carving trade shown by any source on this page."
  };
  pick(fig.querySelector('.kv-pick'), function (value) {
    stage.setAttribute('data-v', value);
    kit.say(said[value]);
  });
});
