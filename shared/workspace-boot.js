/* Establish embedded context before the document can paint its access screen. */
(function (window, document) {
  'use strict';
  const root = document.documentElement;
  let embedded = false;
  try { embedded = window.self !== window.top && window.top.location.origin === location.origin; } catch (_) {}
  const planning = /\/(headcount|carreira)\//.test(location.pathname);
  if (embedded) root.classList.add('erp-embedded');
  if (!embedded && !planning) return;
  root.classList.add('gt-module-booting');
  let finished = false;
  const timer = setTimeout(() => fail(), 12000);
  function notify(type) {
    if (embedded) window.parent.postMessage({type}, location.origin);
  }
  function ready() {
    if (finished) return;
    requestAnimationFrame(() => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      root.classList.remove('gt-module-booting');
      root.dataset.moduleReady = 'true';
      notify('gt360:module-ready');
    });
  }
  function fail() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    root.classList.remove('gt-module-booting');
    root.dataset.moduleReady = 'error';
    if (embedded) notify('gt360:module-error');
    else {
      const main = document.querySelector('main') || document.body;
      const error = document.createElement('p');
      error.setAttribute('role', 'alert');
      error.textContent = 'Não foi possível abrir o módulo. Atualize a página para tentar novamente.';
      main.replaceChildren(error);
    }
  }
  window.GTModuleBoot = {ready, fail};
})(window, document);
