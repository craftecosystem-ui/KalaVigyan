BP.figure('fig-one-slip', function (fig, kit) {
  'use strict';
  function all(selector) { return Array.prototype.slice.call(fig.querySelectorAll(selector)); }
  var whole = fig.querySelector('.sp-whole');
  var broke = fig.querySelector('.sp-broke');
  var word = fig.querySelector('.sp-word');
  var stone = fig.querySelector('.sp-stone');
  var hit = fig.querySelector('.sp-hit');
  var mend = fig.querySelector('.sp-mend');
  var act = fig.querySelector('.sp-act');
  var him = fig.querySelector('.sp-him');
  function set(broken) {
    him.classList.toggle('whole', !broken);
    whole.style.display = broken ? 'none' : 'inline';
    broke.style.display = broken ? 'inline' : 'none';
    word.style.display = broken ? 'inline' : 'none';
    hit.hidden = broken;
    mend.hidden = !broken;
  }
  act.hidden = false;
  hit.hidden = true;
  mend.hidden = false;
  mend.addEventListener('click', function () {
    set(false);
    stone.classList.add('on');
    kit.say('Mended, as the poet has it, with no joint to be seen. No carver today claims that.');
    hit.focus();
  });
  hit.addEventListener('click', function () {
    set(true);
    stone.classList.remove('on');
    kit.say('Cracked through. There is no undo: only the poet knows a hand that could mend it.');
    mend.focus();
  });
});
