BP.figure('fig-sf-watch', function (fig, kit) {
  'use strict';
  var all = function (selector, root) { return Array.prototype.slice.call((root || fig).querySelectorAll(selector)); };
  var tabs = all('[data-tab]');
  var panes = all('.pl-pane');
  var bar = fig.querySelector('.pl-tabs');
  var ORDER = { alum: 'iron', iron: 'none', none: 'alum' };
  var WORD = { alum: 'alum', iron: 'iron', none: 'nothing' };
  var DONE = {
    alum: ['is printed with alum, almost clear', 'turns red', 'stays red'],
    iron: ['is printed with iron, black at once', 'stays black', 'stays black'],
    none: ['is left without a mordant', 'takes only a weak stain', 'is gone: the sun took its stain']
  };

  function say(pane, words) {
    if (!pane.hidden) kit.say(words);
  }

  function go(pane, step, quiet) {
    var items = all('.pl-steps > li', pane);
    var part = pane.getAttribute('data-part');
    pane.setAttribute('data-step', String(step));
    items.forEach(function (item, at) { item.hidden = at + 1 !== step; });
    pane.querySelector('[data-prev]').disabled = step === 1;
    var next = pane.querySelector('[data-next]');
    var last = step === items.length;
    next.textContent = last ? 'Start again' : part === 'c' ? ['Dip in the red bath', 'Lay it in the sun'][step - 1] : part === 'b' ? 'Dip again' : 'Next';
    pane.querySelector('[data-count]').textContent = step + ' of ' + items.length;
    if (!quiet) say(pane, items[step - 1].querySelector('h4').textContent + '.');
  }

  function open(key) {
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-tab') === key;
      tab.setAttribute('aria-pressed', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    panes.forEach(function (pane) { pane.hidden = pane.getAttribute('data-part') !== key; });
  }

  tabs.forEach(function (tab, at) {
    tab.addEventListener('click', function () {
      open(tab.getAttribute('data-tab'));
      kit.say(tab.textContent + '.');
    });
    tab.addEventListener('keydown', function (event) {
      var last = tabs.length - 1;
      var next = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });

  panes.forEach(function (pane) {
    var count = all('.pl-steps > li', pane).length;
    pane.querySelector('[data-next]').addEventListener('click', function () {
      var step = Number(pane.getAttribute('data-step'));
      go(pane, step === count ? 1 : step + 1);
    });
    pane.querySelector('[data-prev]').addEventListener('click', function () {
      var step = Number(pane.getAttribute('data-step'));
      if (step > 1) go(pane, step - 1);
    });
    pane.querySelector('.pl-ctl').hidden = false;
    go(pane, 1, true);
  });

  all('.pl-cell').forEach(function (cell) {
    cell.addEventListener('click', function () {
      var now = ORDER[cell.getAttribute('data-m')];
      var step = Number(cell.closest('.pl-pane').getAttribute('data-step'));
      cell.setAttribute('data-m', now);
      cell.querySelector('[data-word]').textContent = WORD[now];
      kit.say(cell.querySelector('.vh').textContent + DONE[now][step - 1] + '.');
    });
  });

  fig.setAttribute('data-live', '');
  bar.hidden = false;
  open('c');
});
