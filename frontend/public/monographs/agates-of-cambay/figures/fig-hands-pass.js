BP.figure('fig-hands-pass', function (fig, kit) {
  'use strict';
  var button = fig.querySelector('[data-act="pass"]');
  var views = Array.prototype.map.call(fig.querySelectorAll('.crew, .fig-drawing > svg'), function (view) { return Array.prototype.slice.call(view.querySelectorAll('.stop')); });
  var words = [
    'Weighed out on the merchant’s scales.',
    'To the chipper. The merchant still holds the line.',
    'Back, and out to the grinder.',
    'To the driller.',
    'To the polisher, the opiya.',
    'To the women of the family, or hired help, to be strung.',
    'Sorted by quality, and sold.'
  ];
  var at = -1;
  button.addEventListener('click', function () {
    at = at === 6 ? -1 : at + 1;
    views.forEach(function (stops) { stops.forEach(function (stop, index) { stop.classList.toggle('dim', at >= 0 && index !== at); }); });
    button.textContent = at === 6 ? 'See all seven' : 'Pass the bead on';
    kit.say(at < 0 ? 'All seven passes.' : words[at]);
  });
});
