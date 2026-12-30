BP.figure('fig-seventeen', function (fig, kit) {
  'use strict';
  var ASK = [["How many use the registered name to sell?",1,"Use it","Do not use it"],["How many chose access to finance as a trouble?",14,"Chose it","Did not"],["How many chose a lack of government support?",13,"Chose it","Did not"],["How many chose too few workers?",7,"Chose it","Did not"]];
  var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
  var list = function (query) { return Array.prototype.slice.call(fig.querySelectorAll(query)); };
  var live = one('live'), guess = one('guess'), said = one('said'), tags = list('[data-tag]'), answers = list('[data-all] > li');
  var at = 0, told = false;

  function place(tag, x, y) { tag.style.transform = 'translate(' + (3 + x * 20) + 'px,' + y + 'px)'; }
  function mixed() {
    var order = tags.map(function (tag, i) { return i; });
    for (var i = order.length - 1; i > 0; i -= 1) { var j = Math.floor(Math.random() * (i + 1)), keep = order[i]; order[i] = order[j]; order[j] = keep; }
    return order;
  }
  function line() {
    var n = Number(guess.value);
    one('guessed').textContent = n + ' of 17';
    guess.setAttribute('aria-valuetext', n + ' of 17');
    tags.forEach(function (tag, i) { tag.classList.remove('is-yes'); tag.classList.toggle('is-guess', i < n); place(tag, i, i < n ? 38 : 50); });
    one('pic').setAttribute('aria-label', 'Seventeen blank tags in a row, ' + n + ' of them lifted for your guess.');
  }
  function start(n) {
    at = n;
    told = false;
    live.classList.remove('is-told');
    one('question').textContent = ASK[n][0];
    list('[data-ask]').forEach(function (button, i) { button.setAttribute('aria-pressed', String(i === n)); });
    one('show').textContent = 'Show';
    said.textContent = '';
    line();
  }
  function tell() {
    var n = ASK[at][1], mine = Number(guess.value), yes = 0, no = 0;
    told = true;
    live.classList.add('is-told');
    one('yes').textContent = ASK[at][2] + ': ' + n;
    one('no').textContent = ASK[at][3] + ': ' + (17 - n);
    mixed().forEach(function (t, i) {
      var on = i < n;
      tags[t].classList.remove('is-guess');
      tags[t].classList.toggle('is-yes', on);
      if (on) { place(tags[t], yes, 5); yes += 1; } else { place(tags[t], no, 83); no += 1; }
    });
    one('pic').setAttribute('aria-label', ASK[at][2] + ': ' + n + '. ' + ASK[at][3] + ': ' + (17 - n) + '.');
    one('show').textContent = at < ASK.length - 1 ? 'Next' : 'Again';
    said.textContent = '';
    var head = document.createElement('h4');
    head.textContent = n + ' of 17. ' + (mine === n ? 'You had it.' : 'You said ' + mine + '.');
    said.appendChild(head);
    said.appendChild(answers[at].querySelector('p').cloneNode(true));
  }
  list('[data-ask]').forEach(function (button, i) { button.addEventListener('click', function () { start(i); }); });
  guess.addEventListener('input', function () { if (told) start(at); else line(); });
  one('show').addEventListener('click', function () { if (told) start((at + 1) % ASK.length); else tell(); });
  live.hidden = false;
  one('all').hidden = true;
  start(0);
});
