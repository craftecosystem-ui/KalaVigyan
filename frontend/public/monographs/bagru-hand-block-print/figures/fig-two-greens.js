BP.figure('fig-two-greens', function (fig, kit) {
  'use strict';
  var button = fig.querySelector('[data-no]');
  var ground = fig.querySelector('[data-pic] rect');
  var head = fig.querySelector('[data-h]');
  var text = fig.querySelector('[data-p]');
  var first = [head.textContent, text.textContent];
  fig.querySelector('[data-keys]').hidden = false;
  button.addEventListener('click', function () {
    var on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    ground.style.fill = on ? 'color-mix(in srgb, var(--dye-bgr-green) 40%, var(--dye-bgr-blue-2))' : 'var(--dye-bgr-green)';
    head.textContent = on ? 'Going back to blue' : first[0];
    text.textContent = on ? 'With no alum the yellow does not last, and the indigo is left. How much goes, and when, is drawn by guess.' : first[1];
    kit.say(head.textContent + '.');
  });
});
