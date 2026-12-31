BP.figure('fig-hist-arrivals', function (fig, kit) {
  'use strict';
  var drawing = fig.querySelector('.fig-body svg');
  var keys = Array.prototype.slice.call(fig.querySelectorAll('.fig-key [data-k]'));
  var said = {
    '17': 'Before 1700: from Kathiawar in the mid-17th century, a belief Impart reports, and from Gujarat in the late 16th and early 17th century, as Incredible India tells it.',
    '18': 'Under Sawai Jai Singh: from Gujarat and Andhra, with Malwa, particularly Sironj, a conjecture of the GI application. Jain and Hada state it of Gujarat and Malwa both, in December 2012.',
    '20': 'Around 1960 and the 1970s: Khatri screen printers from Mirpur and Sind, and block carvers from Farrukhabad.'
  };

  function show(era) {
    keys.forEach(function (key) { key.setAttribute('aria-pressed', String(key.getAttribute('data-k') === era)); });
    if (era === null) {
      drawing.removeAttribute('data-on');
      kit.say('Every account shown.');
      return;
    }
    drawing.setAttribute('data-on', era);
    kit.say(said[era]);
  }

  keys.forEach(function (key, at) {
    key.tabIndex = at === 0 ? 0 : -1;
    key.addEventListener('click', function () {
      show(key.getAttribute('aria-pressed') === 'true' ? null : key.getAttribute('data-k'));
    });
    key.addEventListener('keydown', function (event) {
      var last = keys.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowDown: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      keys.forEach(function (other, index) { other.tabIndex = index === next ? 0 : -1; });
      keys[next].focus();
    });
  });
});
