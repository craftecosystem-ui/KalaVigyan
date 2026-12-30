(function () {
  'use strict';
  var box = document.querySelector('[data-kv-field]');
  if (!box) return;
  var FIRST = { quotes: 6, images: 6 };
  var NOUN = { quotes: 'quotes', images: 'photographs' };
  var HEAD = { quotes: 'In the artisan’s words', images: 'From the workshops' };
  var at = '/api/crafts/' + encodeURIComponent(box.getAttribute('data-kv-field')) + '/field-voices?kind=';

  function made(name, given, inside) {
    var el = document.createElement(name);
    Object.keys(given || {}).forEach(function (key) { if (given[key] != null) el.setAttribute(key, given[key]); });
    [].concat(inside == null ? [] : inside).forEach(function (part) { if (part) el.append(part); });
    return el;
  }

  function read(kind, cursor) {
    return fetch(at + kind + (cursor == null ? '' : '&cursor=' + encodeURIComponent(cursor)), { headers: { accept: 'application/json' } }).then(function (answer) {
      if (!answer.ok) throw new Error('the field voices answered ' + answer.status);
      return answer.json();
    }).then(function (list) {
      if (!list || typeof list.total !== 'number' || !Array.isArray(list[kind])) throw new Error('the field voices answered in another shape');
      return list;
    });
  }

  function rest(kind, cursor) {
    if (cursor == null) return Promise.resolve([]);
    return read(kind, cursor).then(function (list) {
      if (list.nextCursor === cursor) throw new Error('the list does not move on');
      return rest(kind, list.nextCursor).then(function (more) { return list[kind].concat(more); });
    });
  }

  function quote(voice) {
    var spoken = made('p', { lang: voice.language, dir: 'auto', 'class': 'kf-q' }, '“' + voice.quote + '”');
    var english = voice.english && voice.english !== voice.quote ? made('p', { lang: 'en', 'class': 'kf-en' }, [voice.english, voice.englishSource === 'MACHINE' ? made('span', { 'class': 'kf-mt' }, ' Machine translation') : null]) : null;
    var audio = /^\/api\/field-voices\/testimony\/[0-9a-f-]{36}\/audio$/.test(voice.audioPath || '') ? made('audio', { controls: '', preload: 'none', src: voice.audioPath, 'aria-label': 'Hear it in the speaker’s own voice' }) : null;
    var full = voice.recordingId ? made('a', { href: '/voices/' + encodeURIComponent(voice.recordingId) }, 'Read the full interview') : null;
    return made('li', { 'data-field-voice': '' }, made('figure', {}, [made('blockquote', {}, [spoken, english]), audio, made('figcaption', {}, [made('span', {}, voice.citation), full])]));
  }

  function photo(one) {
    if (!/^https:\/\//.test(one.imageUrl)) return null;
    var img = made('img', { src: one.imageUrl, alt: one.alt, width: one.width, height: one.height, loading: 'lazy', decoding: 'async' });
    return made('li', { 'data-field-photo': '' }, made('figure', { 'class': 'plate whole' }, [made('div', { 'class': 'ph' }, img), made('figcaption', {}, [made('p', { 'class': 'cap' }, one.caption || one.groups[0].label), made('p', { 'class': 'credit' }, [one.credit, made('span', {}, ' ' + one.statement + ' Rights holder: ' + one.rightsHolder + '.')])])]));
  }

  function photos(list) {
    var groups = new Map();
    list.forEach(function (one) {
      var first = one.groups[0];
      var key = first.kind + ':' + first.key;
      if (!groups.has(key)) groups.set(key, { label: first.label, held: [] });
      groups.get(key).held.push(one);
    });
    return Array.from(groups.values()).map(function (group) {
      return made('div', { 'class': 'kf-g' }, [made('h4', {}, group.label), made('ul', { 'class': 'kf-ph' }, group.held.map(photo))]);
    });
  }

  function part(kind, first) {
    if (!first.total) return null;
    var id = 'kv-field-' + kind;
    var items = first[kind];
    var next = first.nextCursor;
    var open = false;
    var list = made(kind === 'quotes' ? 'ul' : 'div', { id: id, 'class': kind === 'quotes' ? 'kf-v' : 'kf-gs' });
    var draw = function () {
      var shown = open ? items : items.slice(0, FIRST[kind]);
      list.replaceChildren.apply(list, kind === 'quotes' ? shown.map(quote) : photos(shown));
    };
    draw();
    var parts = [made('h3', { 'class': 'kv-sub-h', id: id + '-h' }, HEAD[kind]), list];
    if (first.total > FIRST[kind]) {
      var all = 'Show all ' + first.total + ' ' + NOUN[kind];
      var button = made('button', { type: 'button', 'class': 'kv-btn sm', 'aria-expanded': 'false', 'aria-controls': id }, all);
      var said = made('p', { role: 'status', 'class': 'kf-s' });
      button.addEventListener('click', function () {
        if (button.getAttribute('aria-disabled')) return;
        var turn = function () {
          open = !open;
          draw();
          button.setAttribute('aria-expanded', String(open));
          button.textContent = open ? 'Show fewer' : all;
          said.textContent = '';
        };
        if (open || next == null) { turn(); return; }
        button.setAttribute('aria-disabled', 'true');
        said.textContent = 'Reading all ' + first.total + ' ' + NOUN[kind] + '.';
        rest(kind, next).then(function (more) { items = items.concat(more); next = null; turn(); }, function () {
          said.textContent = 'The ' + NOUN[kind] + ' could not be read. Press the button to try again.';
        }).then(function () { button.removeAttribute('aria-disabled'); });
      });
      parts.push(made('p', { 'class': 'kf-m' }, button), said);
    }
    return made('section', { 'aria-labelledby': id + '-h', 'data-field-part': kind }, parts);
  }

  function shown(parts) {
    box.replaceChildren(made('div', { 'class': 'kv-wrap kf-in' }, parts));
    box.hidden = false;
  }

  function ask() {
    Promise.all([read('quotes'), read('images')]).then(function (lists) {
      var parts = [part('quotes', lists[0]), part('images', lists[1])].filter(Boolean);
      if (parts.length) shown(parts); else { box.hidden = true; box.replaceChildren(); }
    }).catch(function () {
      var again = made('button', { type: 'button', 'class': 'kv-btn sm' }, 'Try again');
      again.addEventListener('click', ask);
      shown([made('p', { role: 'status', 'class': 'kf-s' }, 'The recorded words and workshop pictures kept for this craft could not be read just now.'), made('p', { 'class': 'kf-m' }, again)]);
    });
  }

  function start() { (window.requestIdleCallback || setTimeout)(ask); }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
