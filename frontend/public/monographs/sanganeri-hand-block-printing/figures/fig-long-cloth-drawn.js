BP.figure('fig-long-cloth-drawn', function (fig, kit) {
  'use strict';
  var petals = Array.prototype.slice.call(fig.querySelectorAll('.lf-pet a'));
  var stages = document.querySelectorAll('#fig-long-cloth .mk-st');
  var open = fig.querySelector('[data-open]');
  if (stages.length !== petals.length) return;
  petals.forEach(function (petal, n) {
    petal.addEventListener('click', function (event) {
      event.preventDefault();
      var copy = stages[n].cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('[aria-labelledby]'), function (part) {
        part.removeAttribute('aria-labelledby');
        part.setAttribute('aria-hidden', 'true');
      });
      Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (part) { part.removeAttribute('id'); });
      var panel = document.createElement('div');
      panel.className = 'mk-st';
      while (copy.firstChild) panel.appendChild(copy.firstChild);
      open.replaceChildren(panel);
      petals.forEach(function (other) { other.toggleAttribute('data-on', other === petal); });
      kit.say(petal.getAttribute('aria-label'));
      open.scrollIntoView({ block: 'nearest', behavior: kit.reduced() ? 'auto' : 'smooth' });
    });
  });
});
