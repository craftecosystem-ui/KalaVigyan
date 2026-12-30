BP.figure('fig-six-dips', function (fig, kit) {
  'use strict';
  var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
  var cloth = one('cloth'), tone = one('tone'), dip = one('dip-now'), again = one('again'), word = one('word');
  var shades = Array.prototype.slice.call(fig.querySelectorAll('[data-shades] li'));
  var done = 0, clocks = [];
  function later(ms, fn) { clocks.push(window.setTimeout(fn, kit.reduced() ? 0 : ms)); }
  function rest() {
    dip.disabled = done === 6;
    dip.textContent = done === 6 ? 'Six dips: no more' : done ? 'Dip it again' : 'Dip the cloth';
  }
  function said() {
    if (done === 1) return '1 dip: a pale sky blue.';
    if (done === 6) return '6 dips: the darkest it will get. Now into alum and water, to fix it.';
    return done + ' dips: a deeper blue.';
  }
  dip.addEventListener('click', function () {
    if (dip.disabled) return;
    dip.disabled = true;
    word.textContent = 'Down it goes. Under the dye there is no blue to see on it.';
    cloth.classList.add('is-down');
    later(1000, function () { tone.style.fill = 'var(--dye-vat-liquor)'; });
    later(2300, function () { cloth.classList.remove('is-down'); word.textContent = 'Up, and the air is at it.'; });
    later(3300, function () {
      done += 1;
      tone.style.fill = 'var(--dye-bgr-blue-' + done + ')';
      shades[done - 1].classList.add('is-done');
      word.textContent = said();
      rest();
    });
  });
  again.addEventListener('click', function () {
    clocks.forEach(window.clearTimeout);
    clocks = [];
    done = 0;
    cloth.classList.remove('is-down');
    tone.style.fill = '';
    shades.forEach(function (shade) { shade.classList.remove('is-done'); });
    word.textContent = 'White cloth, not dipped yet.';
    rest();
  });
  one('live').hidden = false;
  word.hidden = false;
  word.textContent = 'White cloth, not dipped yet.';
  fig.querySelector('.sd').classList.add('is-live');
});
