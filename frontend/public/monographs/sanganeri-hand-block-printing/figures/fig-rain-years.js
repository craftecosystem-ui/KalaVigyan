BP.figure('fig-rain-years', function (fig, kit) {
  'use strict';
  var slide = fig.querySelector('input[type="range"]');
  var controls = fig.querySelector('.ry-ctl');
  var now = fig.querySelector('.ry-now');
  var art = fig.querySelector('.ry-art');
  var values = {};
  fig.querySelectorAll('.fig-table tbody tr').forEach(function (row) {
    var cells = row.querySelectorAll('td');
    values[row.querySelector('th').textContent.trim()] = [cells[0].textContent.trim(), cells[1].textContent.trim()];
  });

  function show(speak) {
    var year = slide.value;
    fig.querySelectorAll('[data-y]').forEach(function (mark) {
      if (mark.getAttribute('data-y') === year) mark.setAttribute('data-on', '');
      else mark.removeAttribute('data-on');
    });
    now.setAttribute('transform', 'translate(' + (36.45 + (Number(year) - 1981) * 6.5).toFixed(1) + ' 0)');
    var words = year + ': ' + values[year][0] + ' mm of rain, ' + values[year][1] + ' °C over the year.';
    slide.setAttribute('aria-valuetext', words);
    if (speak) kit.say(words);
  }

  slide.addEventListener('input', function () { show(true); });
  art.addEventListener('click', function (event) {
    var box = art.getBoundingClientRect();
    var year = Math.round(1981 + ((event.clientX - box.left) / box.width * 332 - 36.45) / 6.5);
    slide.value = String(Math.max(1981, Math.min(2025, year)));
    show(true);
  });
  controls.hidden = false;
  show(true);
});
