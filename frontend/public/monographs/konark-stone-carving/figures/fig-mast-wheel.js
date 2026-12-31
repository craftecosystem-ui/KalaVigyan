BP.figure('fig-mast-wheel', function (fig, kit) {
  'use strict';
  var bare = fig.querySelector('.mw-bare');
  var button = fig.querySelector('[data-mw]');
  var states = ['Pencil: the outline drawn on the sized block.', 'Scored: the pencil line cut in with a tool.', 'Roughed out: the outer stone knocked away.', 'Planes: the block broken into its main planes.', 'Drilled: recesses drilled to depth.', 'Detailed: features carved, tool marks left.', 'Finished: tool marks gone, surfaces finished.'];
  var run = 0;
  function done() {
    cancelAnimationFrame(run);
    run = 0;
    bare.hidden = true;
  }
  function play() {
    done();
    if (kit.reduced()) { kit.say('The seven states stand side by side, from the pencil line at the left to the finished rim at the right.'); return; }
    bare.style.setProperty('--mw', '0deg');
    bare.hidden = false;
    var start = 0, told = -1;
    function frame(now) {
      if (!start) start = now;
      var t = Math.min(1, Math.max(0, now - start - 900) / 7700);
      var at = Math.min(6, Math.floor(t * 7));
      if (at !== told) { told = at; kit.say(states[at]); }
      bare.style.setProperty('--mw', (t * 180).toFixed(2) + 'deg');
      if (t < 1) run = requestAnimationFrame(frame); else done();
    }
    run = requestAnimationFrame(frame);
  }
  button.addEventListener('click', play);
  button.hidden = false;
  kit.onMotion(done);
});
