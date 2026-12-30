BP.figure('fig-what-if', function (fig, kit) {
  'use strict';
  function all(selector) { return Array.prototype.slice.call(fig.querySelectorAll(selector)); }
  function rove(bar) {
    var buttons = Array.prototype.slice.call(bar.querySelectorAll('button'));
    function hold(target) { buttons.forEach(function (button) { button.tabIndex = button === target ? 0 : -1; }); }
    bar.addEventListener('focusin', function (event) { if (buttons.indexOf(event.target) >= 0) hold(event.target); });
    bar.addEventListener('keydown', function (event) {
      var at = buttons.indexOf(document.activeElement);
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (at < 0 || !step) return;
      event.preventDefault();
      buttons[(at + step + buttons.length) % buttons.length].focus();
    });
    hold(buttons[0]);
    bar.hidden = false;
    return buttons;
  }
  var buttons = rove(fig.querySelector('.wi-keys'));
  var live = fig.querySelector('.wi-live');
  var title = fig.querySelector('.wi-hero title');
  var note = fig.querySelector('.wi-hero desc');
  var rows = all('.wi-six li');
  var him = fig.querySelector('.wi-now');
  var well = ['src', 'srcset', 'alt'].map(function (name) { return him.getAttribute(name); });
  var first = live.innerHTML;
  var plain = note.textContent;
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var key = button.getAttribute('data-k');
      var row = rows.filter(function (item) { return item.getAttribute('data-k') === key; })[0];
      buttons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      rows.forEach(function (item) { item.classList.toggle('on', item === row); });
      live.innerHTML = row ? row.querySelector('.wi-s').outerHTML : first;
      var other = row && row.querySelector('.wi-him img');
      ['src', 'srcset', 'alt'].forEach(function (name, at) { him.setAttribute(name, other ? other.getAttribute(name) : well[at]); });
      title.textContent = row ? button.textContent : 'The slab as it should be';
      note.textContent = row ? row.querySelector('p').textContent : plain;
      kit.say(row ? button.textContent + '. ' + row.querySelector('p').textContent : 'Drawn with a dark skin and a pale necklace.');
    });
  });
});
