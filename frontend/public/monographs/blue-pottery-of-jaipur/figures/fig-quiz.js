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

  var bar = fig.querySelector('.qz-go');
  var back = bar.querySelector('[data-back]');
  var next = bar.querySelector('[data-on]');
  var all = bar.querySelector('[data-all]');
  var place = bar.querySelector('.qz-at');
  var at = 0;

  function ask(index, quiet) {
    at = Math.max(0, Math.min(items.length - 1, index));
    items.forEach(function (item, one) { item.classList.toggle('is-on', one === at); });
    back.disabled = at === 0;
    next.disabled = at === items.length - 1;
    place.textContent = (at + 1) + ' of ' + items.length;
    if (!quiet) kit.say('Question ' + (at + 1) + ' of ' + items.length + '. ' + tally());
  }

  back.addEventListener('click', function () { ask(at - 1); });
  next.addEventListener('click', function () { ask(at + 1); });
  all.addEventListener('click', function () {
    var on = fig.classList.toggle('is-all');
    all.setAttribute('aria-pressed', String(on));
    back.hidden = next.hidden = place.hidden = on;
    kit.say(on ? 'All eleven questions shown.' : 'One question at a time.');
  });

  fig.classList.add('is-one');
  bar.hidden = false;
  ask(0, true);
});
