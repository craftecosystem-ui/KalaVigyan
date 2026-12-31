BP.figure('fig-mast-act', function (fig) {
  'use strict';
  var button = fig.querySelector('[data-kv-save]');
  if (!button) return;
  var key = 'kv-saved:Sanganeri-Hand-Block-Printing';

  function stored() {
    try { return window.localStorage.getItem(key) === '1'; } catch (error) { return false; }
  }

  function keep(on) {
    try {
      if (on) window.localStorage.setItem(key, '1');
      else window.localStorage.removeItem(key);
      return true;
    } catch (error) { return false; }
  }

  function show(on) {
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'Saved' : 'Save';
  }

  show(stored());
  button.hidden = false;
  button.addEventListener('click', function () {
    var on = button.getAttribute('aria-pressed') !== 'true';
    var kept = keep(on);
    var toast = (window.KV && window.KV.toast) || function () {};
    if (!kept) {
      toast('Not saved', 'This browser does not let the page keep it.', 'error');
      return;
    }
    show(on);
    if (on) toast('Saved', 'This browser keeps the page marked as saved.', 'success');
    else toast('No longer saved', null, 'success');
  });
});
