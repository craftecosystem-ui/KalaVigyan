BP.figure('fig-three-blocks-drawn', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('[data-stage]');
  var rest = fig.querySelector('[data-rest]');
  var ghost = fig.querySelector('[data-ghost]');
  var lens = fig.querySelector('[data-lens]');
  var spot = fig.querySelector('[data-spot]');
  var buttons = Array.prototype.slice.call(fig.querySelectorAll('.rg-ctl button'));
  var phase = 'sun';
  var laid = { rekh: [0, 0], datai: [9, 6] };
  var hand = '';
  var at = [0, 0];
  var drag = null;
  var untouched = true;
  function button(name) { return fig.querySelector('[data-act="' + name + '"]'); }
  function shift(p) { return 'translate(' + p[0] + ' ' + p[1] + ')'; }
  function off() {
    var o = laid.rekh || [0, 0];
    var n = Math.round(Math.hypot(laid.datai[0] - o[0], laid.datai[1] - o[1]));
    return n === 0 ? 'exactly on its mark' : n === 1 ? '1 hair off' : n + ' hairs off';
  }
  function draw() {
    fig.setAttribute('data-phase', phase);
    if (hand) fig.setAttribute('data-live', hand); else fig.removeAttribute('data-live');
    [['[data-line]', laid.rekh], ['[data-fill]', laid.datai]].forEach(function (pair) {
      Array.prototype.forEach.call(fig.querySelectorAll(pair[0]), function (part) {
        part.toggleAttribute('data-off', !pair[1]);
        if (pair[1]) part.setAttribute('transform', shift(pair[1]));
      });
    });
    var o = laid.rekh || laid.datai || [0, 0];
    lens.setAttribute('transform', 'translate(' + (168 - (273 + o[0]) * 5) + ' ' + (722 - (445 + o[1]) * 5) + ') scale(5)');
    spot.setAttribute('transform', shift(o));
    ghost.setAttribute('transform', shift(at));
    ['rekh', 'datai'].forEach(function (name) {
      button(name).setAttribute('aria-pressed', String(hand === name));
      button(name).disabled = !untouched && (phase !== 'harda' || Boolean(laid[name]));
      fig.querySelector('[data-what="' + name + '"]').textContent = untouched || !laid[name] ? (name === 'rekh' ? 'iron' : 'alum') : name === 'rekh' || !laid.rekh ? 'struck' : 'struck, ' + off();
    });
    button('strike').disabled = !hand;
    button('bath').disabled = phase !== 'harda' || !(laid.rekh && laid.datai);
    button('sun').disabled = phase !== 'bath';
    var open = buttons.filter(function (b) { return !b.disabled; });
    if (!open.some(function (b) { return b.tabIndex === 0; })) open.forEach(function (b, n) { b.tabIndex = n ? -1 : 0; });
  }
  function carry() {
    if (!(laid.rekh && laid.datai)) return;
    var d = [laid.datai[0] - laid.rekh[0], laid.datai[1] - laid.rekh[1]];
    Array.prototype.forEach.call(document.querySelectorAll('[data-own-fill]'), function (part) { part.setAttribute('transform', shift(d)); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-own-said]'), function (part) { part.textContent = 'your own, its filler ' + off(); });
  }
  function say(words) { rest.hidden = true; kit.say(words); }
  function take(name) {
    var o = laid.rekh || [0, 0];
    hand = name;
    at = name === 'rekh' ? [70, 44] : [o[0] + 64, o[1] - 38];
  }
  function fresh(name) {
    untouched = false;
    phase = 'harda';
    laid = { rekh: null, datai: null };
    take(name || 'rekh');
    draw();
    say(hand === 'rekh' ? 'The cloth is yellow with harda. Bring the outline block over it and strike.' : 'The filler first: with no outline down there is no black to aim by.');
  }
  function strike() {
    if (!hand) return;
    var name = hand;
    var blind = name === 'datai' && !laid.rekh;
    laid[name] = at.slice();
    var next = name === 'rekh' ? 'datai' : 'rekh';
    hand = '';
    if (!laid[next]) take(next);
    draw();
    carry();
    if (blind) say('With no outline down there was no black to aim by. The outline block usually goes first; lay it now and see how far they miss.');
    else if (name === 'rekh' && !laid.datai) say('Black at once, so the filler can now be placed by it. Bring the second block over the outline and strike.');
    else say('The filler lies ' + off() + '. Alum prints clear, and a pinch of geru shows where it went. Both blocks are down: the red bath is open.');
  }
  function move(x, y) {
    at = [Math.max(-420, Math.min(420, Math.round(x))), Math.max(-420, Math.min(420, Math.round(y)))];
    ghost.setAttribute('transform', shift(at));
  }
  function place(event) {
    var box = stage.getBoundingClientRect();
    return [(event.clientX - box.left) * 980 / box.width, (event.clientY - box.top) * 900 / box.height];
  }
  stage.addEventListener('pointermove', function (event) {
    if (!hand) return;
    var p = place(event);
    if (event.pointerType === 'mouse') move(p[0] - 520, p[1] - 424);
    else if (drag) move(drag[2] + p[0] - drag[0], drag[3] + p[1] - drag[1]);
  });
  stage.addEventListener('pointerdown', function (event) {
    if (!hand || event.pointerType === 'mouse') return;
    var p = place(event);
    drag = [p[0], p[1], at[0], at[1]];
    if (stage.setPointerCapture) stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointerup', function () { drag = null; });
  stage.addEventListener('pointercancel', function () { drag = null; });
  stage.addEventListener('click', function (event) {
    if (event.pointerType !== 'touch' && hand) strike();
  });
  stage.addEventListener('keydown', function (event) {
    var step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (step && hand) {
      event.preventDefault();
      var n = event.shiftKey ? 10 : 1;
      move(at[0] + step[0] * n, at[1] + step[1] * n);
    } else if ((event.key === 'Enter' || event.key === ' ') && hand) {
      event.preventDefault();
      strike();
    }
  });
  function choose(name) {
    if (untouched || phase !== 'harda') { fresh(name); return; }
    take(name);
    draw();
    say(name === 'rekh' ? 'The outline block is in hand.' : 'The filler block is in hand.');
  }
  var acts = {
    fresh: function () { fresh(); },
    rekh: function () { choose('rekh'); },
    datai: function () { choose('datai'); },
    strike: strike,
    bath: function () {
      phase = 'bath';
      hand = '';
      draw();
      say('Out of the red bath: red on the alum, black on the iron, and the ground tinged.');
    },
    sun: function () {
      phase = 'sun';
      draw();
      say('The sun has made the ground white again.' + (laid.rekh && laid.datai ? ' The filler stays ' + off() + '.' : ''));
    }
  };
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      acts[b.getAttribute('data-act')]();
      if (b.disabled) {
        var open = buttons.filter(function (x) { return !x.disabled; });
        buttons.forEach(function (x) { x.tabIndex = x === open[0] ? 0 : -1; });
        open[0].focus({ preventScroll: true });
      }
    });
    b.addEventListener('keydown', function (event) {
      var way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!way) return;
      event.preventDefault();
      var open = buttons.filter(function (x) { return !x.disabled; });
      var next = open[(open.indexOf(b) + way + open.length) % open.length];
      buttons.forEach(function (x) { x.tabIndex = x === next ? 0 : -1; });
      next.focus();
    });
    b.tabIndex = b === buttons[0] ? 0 : -1;
  });
});
