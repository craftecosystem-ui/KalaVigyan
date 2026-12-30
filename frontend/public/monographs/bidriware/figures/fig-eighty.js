BP.figure('fig-eighty', function (fig, kit) {
  'use strict';
  function pick(bar, choose) {
    var list = Array.prototype.slice.call(bar.querySelectorAll('button'));
    function focusable(target) { list.forEach(function (one) { one.tabIndex = one === target ? 0 : -1; }); }
    function press(key) {
      list.forEach(function (one) { one.setAttribute('aria-pressed', String(one.getAttribute('data-c') === key)); });
      focusable(list.filter(function (one) { return one.getAttribute('data-c') === key; })[0] || list[0]);
    }
    focusable(list.filter(function (one) { return one.getAttribute('aria-pressed') === 'true'; })[0] || list[0]);
    list.forEach(function (one, index) {
      one.addEventListener('click', function () { press(one.getAttribute('data-c')); choose(one.getAttribute('data-c')); });
      one.addEventListener('keydown', function (event) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        var next = step ? list[(index + step + list.length) % list.length] : event.key === 'Home' ? list[0] : event.key === 'End' ? list[list.length - 1] : null;
        if (!next) return;
        event.preventDefault();
        focusable(next);
        next.focus();
      });
    });
    bar.hidden = false;
    return press;
  }
  var box = fig.querySelector('.ei-c');
  var grid = fig.querySelector('.ei-g');
  var key = fig.querySelector('[data-key]');
  if (!box || !grid || !key) return;
  var sets = {"gum":[["a",75,"gum disease (gingivitis), moderate to severe"],["c",5,"not"]],"bone":[["a",25,"moderate to severe periodontitis"],["c",55,"not"]],"wear":[["a",47,"abrasion"],["c",33,"not"]],"grind":[["a",29,"attrition"],["c",51,"not"]],"tob":[["a",43,"use tobacco"],["c",37,"do not"]],"cig":[["a",17,"smoke cigarettes"],["c",63,"do not"]],"clean":[["a",28,"poor"],["b",49,"fair"],["c",3,"good"]],"who":[["a",68,"men"],["c",12,"women"]]};
  pick(box.querySelector('[role="toolbar"]'), function (choice) {
    var set = sets[choice];
    var teeth = [];
    set.forEach(function (part) { for (var i = 0; i < part[1]; i += 1) teeth.push(part[0]); });
    grid.querySelectorAll('.tt').forEach(function (tooth, index) { tooth.className = 'tt ' + teeth[index]; });
    grid.parentNode.toggleAttribute('data-plain', choice === 'who' || choice === 'tob' || choice === 'cig');
    key.textContent = '';
    set.forEach(function (part) {
      var item = document.createElement('span');
      var mark = document.createElement('i');
      mark.className = 'tt ' + part[0];
      item.appendChild(mark);
      item.appendChild(document.createTextNode(part[1] + ' ' + part[2]));
      key.appendChild(item);
    });
    var words = set.map(function (part) { return part[1] + ' ' + part[2]; }).join(', ');
    grid.setAttribute('aria-label', 'Eighty teeth: ' + words + '.');
    kit.say('Of 80: ' + words + '.');
  });
  box.hidden = false;
});
