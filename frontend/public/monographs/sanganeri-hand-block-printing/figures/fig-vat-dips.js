BP.figure('fig-vat-dips', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.vd-grid');
  var controls = fig.querySelector('.vd-ctl');
  var go = fig.querySelector('[data-go]');
  var again = fig.querySelector('[data-again]');
  var steps = Array.prototype.slice.call(fig.querySelectorAll('.vd-steps li'));
  var MOST = 4;
  var state = { at: 'air', dips: MOST };
  var AFTER = ['', 'the cloth is a pale sky blue', 'the blue is darker', 'darker again', 'a deep blue'];

  function paint() {
    var down = state.at === 'vat';
    stage.setAttribute('data-at', state.at);
    stage.setAttribute('data-dips', String(state.dips));
    fig.querySelectorAll('.vd-m').forEach(function (dot) {
      dot.classList.toggle('next', down && dot.classList.contains('d' + (state.dips + 1)));
    });
    steps.forEach(function (step) {
      var key = step.getAttribute('data-k');
      var on = down ? key !== 'air' : key === 'air' && state.dips > 0;
      if (on) step.setAttribute('data-on', '');
      else step.removeAttribute('data-on');
    });
    go.textContent = down ? 'Lift it into the air' : state.dips === 0 ? 'Lower the cloth into the vat' : state.dips === MOST ? 'Begin again' : 'Dip it again';
    again.hidden = state.dips === 0 && !down || state.dips === MOST && !down;
  }

  function fresh() {
    state = { at: 'air', dips: 0 };
    paint();
    kit.say('A white cloth, printed and washed, above the vat.');
  }

  go.addEventListener('click', function () {
    if (state.at === 'vat') {
      state.at = 'air';
      state.dips += 1;
      paint();
      kit.say('Dip ' + state.dips + ', in the air: the leucoindigo in the fibre turns to blue indigo and stays; ' + AFTER[state.dips] + '.');
      return;
    }
    if (state.dips === MOST) {
      fresh();
      return;
    }
    state.at = 'vat';
    paint();
    kit.say('Dip ' + (state.dips + 1) + ', under the liquor: the pleats are opened and colourless leucoindigo goes into the fibre. No new blue yet.');
  });
  again.addEventListener('click', function () {
    fresh();
    go.focus();
  });
  controls.hidden = false;
  paint();
});
