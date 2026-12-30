BP.figure('fig-rekh-guide', function (fig, kit) {
  'use strict';
  var pad = fig.querySelector('[data-pad]');
  var keys = fig.querySelector('[data-keys]');
  var line = fig.querySelector('[data-line]');
  var fill = fig.querySelector('[data-fill]');
  var block = fig.querySelector('[data-block]');
  var lanes = Array.prototype.slice.call(keys.querySelectorAll('[data-lane]'));
  var lane = 'seen';
  var at = [204, 86];
  var struck = false;
  pad.hidden = false; keys.hidden = false;
  function on(node, yes) { if (yes) node.removeAttribute('hidden'); else node.setAttribute('hidden', ''); }
  function place() { block.setAttribute('transform', 'translate(' + at[0] + ' ' + at[1] + ')'); }
  function begin() {
    struck = false;
    at = lane === 'seen' ? [204, 86] : [120, 134];
    on(fill, false); on(block, true); on(line, lane === 'seen');
    place();
  }
  function strike() {
    struck = true;
    fill.setAttribute('transform', 'translate(' + at[0] + ' ' + at[1] + ')');
    on(fill, true); on(block, false); on(line, true);
    var miss = Math.round(Math.sqrt(Math.pow(at[0] - 160, 2) + Math.pow(at[1] - 110, 2)) * 80 / 144);
    kit.say(miss === 0 ? 'Dead on the line.' : 'Off the line by ' + miss + ' mm.' + (lane === 'hidden' ? ' Now the line is shown.' : ''));
  }
  lanes.forEach(function (button) {
    button.addEventListener('click', function () {
      lane = button.getAttribute('data-lane');
      lanes.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      begin();
      kit.say(lane === 'seen' ? 'The outline is black. Bring the block over it and strike.' : 'The outline is there but cannot be seen. Bring the block to where you think it is.');
    });
  });
  pad.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-strike')) { if (struck) { begin(); kit.say('The block is lifted. Move it, then strike.'); } else strike(); return; }
    if (struck) begin();
    at[0] = Math.max(84, Math.min(236, at[0] + Number(button.getAttribute('data-dx'))));
    at[1] = Math.max(86, Math.min(134, at[1] + Number(button.getAttribute('data-dy'))));
    place();
    kit.say('The block moves.');
  });
});
