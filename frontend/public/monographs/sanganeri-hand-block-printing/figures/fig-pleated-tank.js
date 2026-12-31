BP.figure('fig-pleated-tank', function (fig, kit) {
  'use strict';
  var art = fig.querySelector('.pt-art');
  var key = fig.querySelector('button[data-pleats]');

  key.addEventListener('click', function () {
    var closed = key.getAttribute('aria-pressed') !== 'true';
    key.setAttribute('aria-pressed', String(closed));
    art.setAttribute('data-pleats', closed ? 'closed' : 'open');
    kit.say(closed ? 'Two pleats left closed: the air in them kept the dye out, and the lifted cloth is patchy.' : 'Every pleat opened under the liquor: the lifted cloth is evenly blue.');
  });

  var play = fig.querySelector('.pt-play');
  var folds = Array.prototype.slice.call(play.querySelectorAll('[data-pl]'));
  var keys = Array.prototype.slice.call(play.querySelectorAll('[data-open-one]'));
  var lift = play.querySelector('[data-lift]');

  function shut() { return keys.filter(function (key) { return key.getAttribute('aria-pressed') !== 'true'; }).map(function (key, n) { return keys.indexOf(key) + 1; }); }
  function set(at, open) {
    folds[at].setAttribute('data-open', open ? '1' : '0');
    folds[at].removeAttribute('data-now');
    keys[at].setAttribute('aria-pressed', String(open));
  }
  function fold() {
    play.setAttribute('data-state', 'in');
    keys.forEach(function (key, at) { set(at, false); key.disabled = false; });
    lift.disabled = false;
  }
  keys.forEach(function (key, at) {
    key.addEventListener('click', function () {
      var open = key.getAttribute('aria-pressed') !== 'true';
      set(at, open);
      if (open) folds[at].setAttribute('data-now', '');
      var left = shut().length;
      kit.say(open ? 'Pleat ' + (at + 1) + ' is open and its air has left. ' + (left ? left + ' still closed.' : 'All six are open.') : 'Pleat ' + (at + 1) + ' is closed again, with air in it.');
    });
  });
  lift.addEventListener('click', function () {
    var left = shut();
    play.setAttribute('data-state', 'up');
    keys.forEach(function (key) { key.disabled = true; });
    lift.disabled = true;
    play.querySelector('[data-fold]').focus({ preventScroll: true });
    kit.say(left.length ? 'Lifted after the first dip: pale sky blue, and patchy where the air sat, at pleat ' + left.join(', ') + '.' : 'Lifted after the first dip: an even pale sky blue.');
  });
  play.querySelector('[data-fold]').addEventListener('click', function () {
    fold();
    kit.say('Folded in six pleats and lowered into the tank, with air in every fold. Open them one by one.');
  });
  fold();
  play.querySelector('.pt-ctl').hidden = false;
});
