BP.figure('fig-time-place', function (fig, kit) {
  'use strict';
  var slide = fig.querySelector('input[type="range"]');
  var out = fig.querySelector('output');
  var rows = Array.prototype.slice.call(fig.querySelectorAll('.tp-list li'));
  var places = Array.prototype.slice.call(fig.querySelectorAll('.tp-p'));

  function mark(node, name, on) {
    if (on) node.setAttribute(name, '');
    else node.removeAttribute(name);
  }

  function said(row) {
    var words = row.querySelector('.s').cloneNode(true);
    words.querySelectorAll('.kcite').forEach(function (cite) { cite.remove(); });
    return words.textContent.replace(/\s+/g, ' ').trim();
  }

  function show(speak) {
    var at = Number(slide.value);
    var now = rows[at] || null;
    var reached = {};
    rows.forEach(function (row, index) {
      if (index <= at) reached[row.getAttribute('data-p')] = true;
      mark(row, 'data-on', row === now);
      mark(row, 'data-off', index > at);
    });
    places.forEach(function (place) {
      var name = place.getAttribute('data-p');
      mark(place, 'data-on', Boolean(now) && now.getAttribute('data-p') === name);
      mark(place, 'data-off', !reached[name]);
    });
    var words = now ? now.querySelector('b').textContent + ', ' + now.getAttribute('data-p') : 'all years';
    out.textContent = words;
    slide.setAttribute('aria-valuetext', words);
    if (speak) kit.say(now ? words + '. ' + said(now) : 'All years shown.');
  }

  slide.addEventListener('input', function () { show(true); });
  fig.querySelector('.tp-ctl').hidden = false;
  show(false);
});
