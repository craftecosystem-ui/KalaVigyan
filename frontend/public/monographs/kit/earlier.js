(function () {
  'use strict';
  var FAILED = 'The file could not be made just now. Try again.';

  function saved(link) {
    if (!link || !/^https:\/\//.test(link.url) || !/^[A-Za-z0-9_.-]+$/.test(link.fileName)) throw new Error('no file named');
    return fetch(link.url, { cache: 'no-store', credentials: 'omit' }).then(function (answer) {
      if (!answer.ok) throw new Error('the file answered ' + answer.status);
      return answer.blob();
    }).then(function (blob) {
      var address = URL.createObjectURL(blob);
      var anchor = document.createElement('a');
      anchor.href = address;
      anchor.download = link.fileName;
      anchor.hidden = true;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(function () { URL.revokeObjectURL(address); }, 60000);
      return link.fileName;
    });
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-kv-earlier]');
    if (!button || button.getAttribute('aria-disabled')) return;
    var line = button.closest('.kv-earlier');
    var said = line.querySelector('[role="status"]');
    var both = line.querySelectorAll('[data-kv-earlier]');
    both.forEach(function (one) { one.setAttribute('aria-disabled', 'true'); });
    said.textContent = 'Making the ' + button.textContent;
    fetch(button.getAttribute('data-kv-earlier'), { cache: 'no-store' }).then(function (answer) {
      if (!answer.ok) throw new Error('the service answered ' + answer.status);
      return answer.json();
    }).then(saved).then(function (name) { said.textContent = 'Saved as ' + name; }, function () { said.textContent = FAILED; }).finally(function () {
      both.forEach(function (one) { one.removeAttribute('aria-disabled'); });
    });
  });
})();
