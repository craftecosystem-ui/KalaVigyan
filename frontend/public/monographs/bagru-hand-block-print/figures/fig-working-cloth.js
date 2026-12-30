BP.figure('fig-working-cloth', function (fig, kit) {
  'use strict';
  return kit.need('cloth').then(function () {
    var cloth = window.BP.cloth;
    var one = function (name) { return fig.querySelector('[data-' + name + ']'); };
    var list = function (query) { return Array.prototype.slice.call(fig.querySelectorAll(query)); };
    var NAME = {};
    list('[data-tool]').forEach(function (button) { NAME[button.getAttribute('data-tool')] = button.textContent; });
    var GOALS = [
      { open: 'cream', leaf: 'cream', round: 'cream', petal: 'red', line: 'black', best: 5, says: 'red and black flowers on cream' },
      { open: 'sky', leaf: 'cream', round: 'cream', petal: 'cream', line: 'cream', best: 5, says: 'plain cream shapes on pale blue' },
      { open: 'blue2', leaf: 'sky', round: 'cream', petal: 'cream', line: 'cream', best: 6, says: 'two blues, with cream rounds' },
      { open: 'blue2', leaf: 'blue2', round: 'cream', petal: 'red', line: 'black', best: 9, says: 'red and black flowers on blue' },
      { open: 'green', leaf: 'sky', round: 'cream', petal: 'red', line: 'black', best: 10, says: 'red flowers on green, with blue leaves' }
    ];
    var steps = cloth.REGISTRY.slice(0, 8);
    var mode = '';
    var goal = 0;
    var ARROW = { up: 'M2 9L7 4L12 9', down: 'M2 5L7 10L12 5', off: 'M3 3L11 11M11 3L3 11' };

    function paint(svg, tones, start) {
      svg.innerHTML = cloth.patch(tones);
      svg.setAttribute('aria-label', start + cloth.words(tones) + '.');
    }
    function light(rules) {
      list('[data-rule]').forEach(function (item) { item.classList.toggle('is-on', rules.indexOf(Number(item.getAttribute('data-rule'))) > -1); });
    }
    function say(head, text, rules, unknown) {
      var box = one('said');
      box.textContent = '';
      var bold = document.createElement('b');
      bold.textContent = head;
      box.appendChild(bold);
      box.appendChild(document.createTextNode(text + (rules.length ? ' Rule' + (rules.length > 1 ? 's ' : ' ') + rules.join(' and ') + '.' : '')));
      box.classList.toggle('is-unknown', Boolean(unknown));
      light(rules);
    }
    function move(from, to) {
      var held = steps.splice(from, 1)[0];
      if (to >= 0) steps.splice(to, 0, held);
      draw();
      say('The cloth has been worked again', to < 0 ? NAME[held] + ' is taken out.' : NAME[held] + ' is now step ' + (to + 1) + '.', []);
      var rows = list('[data-diary] li');
      var row = rows[Math.min(Math.max(to < 0 ? from : to, 0), rows.length - 1)];
      var button = row && (row.querySelector('button:not(:disabled)'));
      if (button) button.focus();
    }
    function control(kind, name, at, off) {
      var button = document.createElement('button');
      button.type = 'button';
      button.disabled = off;
      button.innerHTML = '<svg viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="' + ARROW[kind] + '"/></svg><span class="vh"></span>';
      button.lastChild.textContent = name;
      button.addEventListener('click', function () { move(at, kind === 'up' ? at - 1 : kind === 'down' ? at + 1 : -1); });
      return button;
    }
    function matches(tones) {
      return ['open', 'leaf', 'round', 'petal', 'line'].every(function (part) { return tones[part] === GOALS[goal][part]; });
    }
    function draw() {
      var worked = cloth.work(steps);
      paint(one('now'), cloth.look(worked.cloth, 'now'), 'What the printer sees: ');
      if (mode === 'goal') {
        var want = GOALS[goal];
        paint(one('later'), { open: want.open, leaf: want.leaf, round: want.round, petal: want.petal, line: want.line, cracks: { round: '', leaf: '' } }, 'The cloth to match: ');
      } else paint(one('later'), cloth.look(worked.cloth, 'later'), 'What is in the cloth, once every colour has come: ');
      one('later-h').textContent = mode === 'goal' ? 'The cloth to match' : 'What is in the cloth';
      var diary = one('diary');
      diary.textContent = '';
      steps.forEach(function (tool, at) {
        var item = document.createElement('li');
        var number = document.createElement('b');
        var name = document.createElement('span');
        var moves = document.createElement('div');
        number.textContent = at + 1;
        name.textContent = NAME[tool];
        moves.className = 'mv';
        moves.appendChild(control('up', 'Move step ' + (at + 1) + ' earlier', at, at === 0));
        moves.appendChild(control('down', 'Move step ' + (at + 1) + ' later', at, at === steps.length - 1));
        moves.appendChild(control('off', 'Take step ' + (at + 1) + ' out', at, false));
        if (!worked.lines[at].ok) { item.className = 'is-off'; var why = document.createElement('span'); why.className = 'vh'; why.textContent = ', not worked: ' + worked.lines[at].says; name.appendChild(why); }
        item.appendChild(number);
        item.appendChild(name);
        item.appendChild(moves);
        diary.appendChild(item);
      });
      one('empty').hidden = steps.length > 0;
      list('[data-tool]').forEach(function (button) { button.classList.toggle('is-next', mode === 'follow' && cloth.REGISTRY[steps.length] === button.getAttribute('data-tool')); });
      return worked;
    }
    function start(name) {
      if (name === 'goal' && mode === 'goal') goal = (goal + 1) % GOALS.length;
      mode = name;
      steps = [];
      list('[data-mode]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-mode') === name)); });
      draw();
      if (name === 'follow') say('Follow Bagru', 'The next step in the Registry’s order is marked. Press it.', []);
      if (name === 'own') say('Make your own', 'Any step, in any order. Move a step in the diary and the cloth is worked again.', []);
      if (name === 'goal') say('Cloth ' + (goal + 1) + ' of ' + GOALS.length, 'Make ' + GOALS[goal].says + '. It can be done in ' + GOALS[goal].best + ' steps. Press the button above again for another.', []);
    }
    function press(tool) {
      if (!mode) { mode = 'own'; list('[data-mode]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-mode') === 'own')); }); }
      if (mode === 'follow' && cloth.REGISTRY[steps.length] !== tool) {
        if (steps.length >= cloth.REGISTRY.length) say('The cloth is finished', 'Move a step in the diary to see what the order was for.', []);
        else say('Not yet', 'The Registry’s order has another step here: ' + NAME[cloth.REGISTRY[steps.length]] + '.', []);
        return;
      }
      var before = cloth.work(steps).cloth;
      var done = cloth.step(before, tool);
      if (!done.ok) { say(NAME[tool], done.says, done.rules, true); return; }
      steps.push(tool);
      draw();
      say('Step ' + steps.length + ': ' + NAME[tool], done.says, done.rules);
      if (mode === 'goal' && matches(cloth.look(done.cloth, 'now'))) say('That is the cloth', 'Made in ' + steps.length + ' steps' + (steps.length <= GOALS[goal].best ? ', the fewest there are.' : '. It can be done in ' + GOALS[goal].best + '.'), []);
      if (mode === 'follow' && steps.length === cloth.REGISTRY.length) say('Step ' + steps.length + ': ' + NAME[tool], done.says + ' The cloth is finished. Now move a step in the diary.', done.rules);
    }
    list('[data-tool]').forEach(function (button) { button.addEventListener('click', function () { press(button.getAttribute('data-tool')); }); });
    var modes = list('[data-mode]');
    modes.forEach(function (button, at) {
      button.tabIndex = at ? -1 : 0;
      button.addEventListener('click', function () { start(button.getAttribute('data-mode')); });
      button.addEventListener('keydown', function (event) {
        var to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: modes.length - 1 }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        to = (to + modes.length) % modes.length;
        modes.forEach(function (each, index) { each.tabIndex = index === to ? 0 : -1; });
        modes[to].focus();
      });
    });
    one('again').addEventListener('click', function () { var was = mode || 'own'; mode = ''; start(was); });
    ['modes', 'said', 'tools', 'diary-box'].forEach(function (name) { one(name).hidden = false; });
    fig.querySelector('[data-wk]').classList.add('is-live');
    draw();
    say('A cloth with two steps to go', 'Mud hides the flowers on the left; on the right is what lies under it. Give it its yellow and its last wash, move a step in the diary, or begin with a bare cloth.', []);
  });
});
