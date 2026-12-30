BP.figure('fig-red-pot', function (fig, kit) {
  'use strict';
  var button = fig.querySelector('[data-stir]');
  fig.querySelector('[data-keys]').hidden = false;
  function show(part, on) { var node = fig.querySelector(part); if (on) node.removeAttribute('hidden'); else node.setAttribute('hidden', ''); }
  button.addEventListener('click', function () {
    var on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    show('[data-layers]', !on); show('[data-tags]', !on); show('[data-mix]', on);
    kit.say(on ? 'Stirred: one earth-red paste. The pale grains stand for the alum, which will hold the dye.' : 'Before stirring, five layers.');
  });
});
