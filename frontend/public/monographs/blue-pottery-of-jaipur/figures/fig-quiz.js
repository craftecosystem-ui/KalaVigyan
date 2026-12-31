BP.figure('fig-quiz', function (fig, kit) {
  'use strict';
  var items = Array.prototype.slice.call(fig.querySelectorAll('.qz'));
  var answered = {};

  function textOf(button) {
    var label = button.querySelector('.qz-o');
    return label ? label.textContent : button.textContent;
  }

  function tally() {
    var keys = Object.keys(answered);
    var right = keys.filter(function (key) { return answered[key]; }).length;
    return keys.length + ' of ' + items.length + ' answered, ' + right + ' right.';
  }

  items.forEach(function (item, index) {
    var buttons = Array.prototype.slice.call(item.querySelectorAll('.qz-opts button'));
    var answer = item.querySelector('.qz-ans');
    var correct = buttons.filter(function (button) { return button.hasAttribute('data-ok'); })[0];

    function focusAt(at) {
      var next = buttons[(at + buttons.length) % buttons.length];
      buttons.forEach(function (button) { button.tabIndex = button === next ? 0 : -1; });
      next.focus();
    }

    buttons.forEach(function (button, at) {
      button.tabIndex = at === 0 ? 0 : -1;
      button.addEventListener('click', function () {
        var ok = button === correct;
        buttons.forEach(function (other) {
          other.setAttribute('aria-pressed', String(other === button));
          other.tabIndex = other === button ? 0 : -1;
          var mark = other.querySelector('.qz-mark');
          if (mark) mark.textContent = other === button ? (ok ? 'right' : 'not this one') : '';
        });
        answered[index] = ok;
        if (answer) answer.open = true;
        var said = ok ? 'Question ' + (index + 1) + ': ' + textOf(button) + ' is right.' : 'Question ' + (index + 1) + ': not ' + textOf(button) + '; the word is ' + (correct ? textOf(correct) : '') + '.';
        kit.say(said + ' ' + tally());
      });
      button.addEventListener('keydown', function (event) {
        var here = buttons.indexOf(button);
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); focusAt(here + 1); }
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); focusAt(here - 1); }
        else if (event.key === 'Home') { event.preventDefault(); focusAt(0); }
        else if (event.key === 'End') { event.preventDefault(); focusAt(buttons.length - 1); }
      });
    });
  });
});
