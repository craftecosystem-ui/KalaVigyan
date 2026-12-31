BP.figure('fig-rain-warmth', function (fig, kit) {
  'use strict';
  var slide = fig.querySelector('input[type="range"]');
  var controls = fig.querySelector('.rw-ctl');
  var values = {};
  fig.querySelectorAll('.fig-table tbody tr').forEach(function (row) {
    values[row.querySelector('th').textContent.trim()] = Array.prototype.map.call(row.querySelectorAll('td'), function (cell) { return cell.textContent.trim(); });
  });

  function show() {
    var year = slide.value;
    var v = values[year];
    fig.querySelectorAll('svg [data-y]').forEach(function (mark) { mark.toggleAttribute('data-on', mark.getAttribute('data-y') === year); });
    var words = year + ': Khordha ' + v[0] + ' mm and ' + v[1] + ' °C, Puri ' + v[2] + ' mm and ' + v[3] + ' °C.';
    slide.setAttribute('aria-valuetext', words);
    kit.say(words);
  }

  slide.addEventListener('input', show);
  fig.querySelectorAll('.rw-art').forEach(function (art) {
    art.addEventListener('click', function (event) {
      var box = art.getBoundingClientRect();
      var year = Math.round(1981 + ((event.clientX - box.left) / box.width * 332 - 36.45) / 6.5);
      slide.value = String(Math.max(1981, Math.min(2025, year)));
      show();
    });
  });
  controls.hidden = false;
  show();
});
