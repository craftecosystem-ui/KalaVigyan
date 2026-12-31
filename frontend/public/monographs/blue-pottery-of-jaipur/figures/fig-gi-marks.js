BP.figure('fig-gi-marks', function (fig, kit) {
  'use strict';
  var drawing = fig.querySelector('svg[data-lanes]');
  Array.prototype.forEach.call(drawing.querySelectorAll('text.lab'), function (label) { label.removeAttribute('data-line'); label.setAttribute('dy', '0'); });
  var keys = Array.prototype.slice.call(fig.querySelectorAll('.fig-key [data-lane]'));
  var said = {
    '66': 'Word mark, application 66: filed 14 August 2006, in GI Journal Supp 1 from 24 March 2008, certificate 74 on 10 July 2008; its record reads Registered, valid up to 13 August 2026, with 160 authorised users.',
    '540': 'Logo, application 540: filed 28 December 2015, certificate 293 on 29 April 2017, after GI Journal 93; its record gives validity up to 27 December 2025.',
    press: 'Other sources’ years: 2006 in NABARD and Rawal’s feature for 30 Stades, 2008 in Impart.'
  };

  function show(lane) {
    keys.forEach(function (key) { key.setAttribute('aria-pressed', String(key.getAttribute('data-lane') === lane)); });
    if (lane === null) {
      drawing.removeAttribute('data-on');
      kit.say('Both records and the other sources’ years shown.');
      return;
    }
    drawing.setAttribute('data-on', lane);
    kit.say(said[lane]);
  }

  keys.forEach(function (key, at) {
    key.tabIndex = at === 0 ? 0 : -1;
    key.addEventListener('click', function () {
      show(key.getAttribute('aria-pressed') === 'true' ? null : key.getAttribute('data-lane'));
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
