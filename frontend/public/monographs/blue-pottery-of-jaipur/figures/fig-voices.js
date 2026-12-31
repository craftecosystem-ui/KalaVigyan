BP.figure('fig-voices', function (fig, kit) {
  'use strict';
  var stage = fig.querySelector('.fig-stage');
  var svg = fig.querySelector('.rd-svg');
  var road = fig.querySelector('#fig-voices-road');
  var cam = fig.querySelector('.rd-cam');
  var cart = fig.querySelector('.rd-cart');
  var wheel = fig.querySelector('.rd-wheel');
  var stops = Array.prototype.slice.call(fig.querySelectorAll('.vo'));
  var bar = fig.querySelector('.rd-go');
  var range = bar.querySelector('input');
  var back = bar.querySelector('[data-back]');
  var next = bar.querySelector('[data-on]');
  var all = bar.querySelector('[data-all]');
  var narrow = window.matchMedia('(max-width: 767px)');
  var LAST = stops.length - 1;
  var LEFT = 150;
  var RIGHT = 930;
  var VIEW = 560;
  var names = Array.prototype.map.call(fig.querySelectorAll('.rd-place'), function (name) { return { el: name, box: name.getBBox() }; });
  var heights = [];
  var at = 0;

  var length = road.getTotalLength();
  for (var i = 0; i <= 200; i += 1) {
    var point = road.getPointAtLength(length * i / 200);
    heights.push([point.x, point.y]);
  }

  function heightAt(x) {
    for (var i = 1; i < heights.length; i += 1) if (heights[i][0] >= x) return heights[i][1];
    return heights[heights.length - 1][1];
  }

  function place(part) {
    var x = LEFT + (RIGHT - LEFT) * part;
    cart.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + (heightAt(x) + 12).toFixed(1) + 'px)';
    wheel.style.transform = 'rotate(' + ((x - LEFT) / 36 * 180 / Math.PI).toFixed(0) + 'deg)';
    var shift = narrow.matches ? -830 * part : 0;
    cam.style.transform = narrow.matches ? 'translateX(' + shift.toFixed(1) + 'px)' : 'none';
    names.forEach(function (name) {
      var inside = !narrow.matches || (name.box.x + shift >= 0 && name.box.x + name.box.width + shift <= VIEW);
      name.el.style.visibility = inside ? '' : 'hidden';
    });
  }

  function show(index, quiet) {
    at = Math.max(0, Math.min(LAST, index));
    stops.forEach(function (stop, one) { stop.classList.toggle('is-on', one === at); });
    range.value = String(at + 1);
    range.setAttribute('aria-valuetext', 'Stop ' + (at + 1) + ' of ' + stops.length + ': ' + stops[at].querySelector('.k').textContent);
    back.disabled = at === 0;
    next.disabled = at === LAST;
    place(at / LAST);
    if (!quiet) kit.say('Stop ' + (at + 1) + ' of ' + stops.length + ': ' + stops[at].querySelector('.k').textContent + '.');
  }

  function frame() {
    svg.setAttribute('viewBox', narrow.matches ? '0 60 ' + VIEW + ' 520' : '0 60 1440 520');
    place(at / LAST);
  }

  function partAt(event) {
    var box = stage.getBoundingClientRect();
    return Math.max(0, Math.min(1, ((event.clientX - box.left) / box.width - 0.12) / 0.72));
  }

  stage.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-held');
  });
  stage.addEventListener('pointermove', function (event) {
    if (!stage.classList.contains('is-held')) return;
    var part = partAt(event);
    var near = Math.round(part * LAST);
    if (near !== at) show(near);
    place(part);
  });
  function letGo(event) {
    if (!stage.classList.contains('is-held')) return;
    stage.classList.remove('is-held');
    if (event.type === 'pointerup') show(Math.round(partAt(event) * LAST));
    else show(at, true);
  }
  stage.addEventListener('pointerup', letGo);
  stage.addEventListener('pointercancel', letGo);

  range.addEventListener('input', function () { show(Number(range.value) - 1); });
  back.addEventListener('click', function () { show(at - 1); });
  next.addEventListener('click', function () { show(at + 1); });
  all.addEventListener('click', function () {
    var on = fig.classList.toggle('is-all');
    all.setAttribute('aria-pressed', String(on));
    kit.say(on ? 'All eight stops shown.' : 'One stop at a time.');
  });
  narrow.addEventListener('change', frame);

  fig.classList.add('is-road');
  bar.hidden = false;
  frame();
  show(0, true);
});
