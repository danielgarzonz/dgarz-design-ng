import { DUR } from './utils.js';
import { openOverlay, closeOverlay } from './overlays.js';

// dgAlert, dgConfirm and dgPrompt open a modal written in the page and wait
// for the answer: dgarz.dgConfirm('#deleteProject') resolves true or false.
// The modal is plain HTML; inside it, [data-dg-confirm] is the confirm button,
// [data-dg-close] cancels, [data-dg-error] shows a preConfirm error and, for
// dgPrompt, [data-dg-prompt] (or the first text field) is the field.
// The older call with an options object, dgConfirm({ title: ... }), builds
// the modal in JavaScript. It still works in 1.x, is deprecated, and goes in 2.0.

function isModalRef(ref) {
  return typeof ref === 'string' || !!(ref && ref.nodeType === 1);
}

var warned = {};
function warnLegacy(name) {
  if (warned[name] || typeof console === 'undefined') return;
  warned[name] = true;
  console.warn('dgarz: ' + name + '({ ... }) is deprecated and will be removed in 2.0. ' +
    'Write the modal in the HTML and call dgarz.' + name + '("#id").');
}

function runHtml(ref, kind, opts) {
  opts = opts || {};
  var found = typeof ref === 'string' ? document.querySelector(ref) : ref;
  if (!found) return Promise.reject(new Error('dgarz.' + kind + ': no modal matches ' + ref));
  var overlay = found.closest('.dg-modal-backdrop') || found;
  var confirmBtn = overlay.querySelector('[data-dg-confirm]');
  var errorEl = overlay.querySelector('[data-dg-error]');
  var inputEl = kind === 'dgPrompt'
    ? overlay.querySelector('[data-dg-prompt]') ||
      overlay.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea')
    : null;
  var closers = Array.prototype.slice.call(overlay.querySelectorAll('[data-dg-close]'));
  var cancelValue = kind === 'dgPrompt' ? null : kind === 'dgConfirm' ? false : undefined;

  // A call still waiting on this same modal is answered as cancelled.
  if (overlay.__dgAnswer) overlay.__dgAnswer(cancelValue);

  return new Promise(function (resolve) {
    var settled = false;
    var obs = null;

    function setBusy(on) {
      if (!confirmBtn) return;
      confirmBtn.classList.toggle('is-loading', on);
      confirmBtn.disabled = on;
      closers.forEach(function (c) { c.disabled = on; });
    }
    function finish(value) {
      if (settled) return;
      settled = true;
      if (obs) obs.disconnect();
      if (confirmBtn) confirmBtn.removeEventListener('click', onConfirm);
      overlay.__dgAnswer = null;
      setBusy(false);
      if (overlay.getAttribute('aria-hidden') !== 'true') closeOverlay(overlay);
      resolve(value);
    }
    function onConfirm(e) {
      e.preventDefault();
      var value = inputEl ? inputEl.value : (kind === 'dgConfirm' ? true : undefined);
      if (!opts.preConfirm) { finish(value); return; }
      if (errorEl) errorEl.hidden = true;
      setBusy(true);
      Promise.resolve()
        .then(function () { return opts.preConfirm(value); })
        .then(function () { finish(value); })
        .catch(function (err) {
          if (settled) return;
          setBusy(false);
          var msg = (err && err.message) || String(err);
          if (errorEl) { errorEl.textContent = msg; errorEl.hidden = false; }
          else if (typeof console !== 'undefined') console.error(err);
        });
    }

    overlay.__dgAnswer = finish;
    if (errorEl) errorEl.hidden = true;
    if (inputEl) inputEl.value = opts.value != null ? String(opts.value) : inputEl.defaultValue;
    if (confirmBtn) confirmBtn.addEventListener('click', onConfirm);
    openOverlay(overlay);
    if (inputEl) {
      inputEl.focus({ preventScroll: true });
      if (inputEl.select) inputEl.select();
    }
    // Closed any other way (a [data-dg-close] button, or Escape / outside
    // click on a dismissible alert): answered as cancelled.
    if (typeof MutationObserver !== 'undefined') {
      obs = new MutationObserver(function () {
        if (overlay.getAttribute('aria-hidden') === 'true') finish(cancelValue);
      });
      obs.observe(overlay, { attributes: true, attributeFilter: ['aria-hidden'] });
    }
  });
}

var ICON_SYMBOL = { success: '#dg-check', warning: '#dg-alert-tri', danger: '#dg-x', info: '#dg-info' };
var uid = 0;

function escHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildDialog(opts) {
  uid++;
  var titleId = 'dgc-title-' + uid;

  var iconHtml = opts.icon
    ? '<span class="dg-modal-icon is-' + opts.icon + '">' +
        (opts.icon === 'success'
          ? '<svg class="dg-check-animated" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="dg-check-path" d="m5 12 4.5 4.5L19 7"/></svg>'
          : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<use href="' + (ICON_SYMBOL[opts.icon] || ICON_SYMBOL.info) + '"></use>' +
            '</svg>') +
      '</span>'
    : '';

  var titleHtml = opts.title
    ? '<h3 class="dg-modal-title" id="' + titleId + '">' + escHtml(opts.title) + '</h3>'
    : '';

  var inputHtml = opts.input
    ? '<div class="dg-field dg-mt-3"><input type="' + (opts.inputType || 'text') + '" class="dg-input" data-dgc-input' +
        (opts.inputPlaceholder ? ' placeholder="' + escHtml(opts.inputPlaceholder) + '"' : '') +
        (opts.inputValue ? ' value="' + escHtml(opts.inputValue) + '"' : '') + '></div>'
    : '';

  var bodyHtml =
    '<div class="dg-modal-body">' +
      iconHtml + titleHtml +
      (opts.text ? '<p>' + escHtml(opts.text) + '</p>' : '') +
      inputHtml +
      '<div class="dg-confirm-error" data-dgc-error hidden aria-live="polite"></div>' +
    '</div>';

  var cancelHtml = opts.cancelText !== null
    ? '<button type="button" class="dg-btn dg-btn-cancel" data-dgc-cancel>' + escHtml(opts.cancelText) + '</button>'
    : '';
  var confirmHtml =
    '<button type="button" class="dg-btn dg-btn-primary" data-dgc-confirm>' +
      escHtml(opts.confirmText) +
    '</button>';

  var backdrop = document.createElement('div');
  backdrop.className = 'dg-modal-backdrop';
  backdrop.setAttribute('data-dg-backdrop', '');
  backdrop.hidden = true;
  backdrop.innerHTML =
    '<div class="dg-modal dg-modal-sm dg-modal-confirm" role="alertdialog" aria-modal="true"' +
        (opts.dismissible ? ' data-dg-dismissible' : '') +
        (opts.title ? ' aria-labelledby="' + titleId + '"' : '') + '>' +
      bodyHtml +
      '<div class="dg-modal-footer">' + cancelHtml + confirmHtml + '</div>' +
    '</div>';
  document.body.appendChild(backdrop);
  return backdrop;
}

function run(opts) {
  var backdrop = buildDialog(opts);
  var cancelBtn = backdrop.querySelector('[data-dgc-cancel]');
  var confirmBtn = backdrop.querySelector('[data-dgc-confirm]');
  var errorEl = backdrop.querySelector('[data-dgc-error]');
  var inputEl = backdrop.querySelector('[data-dgc-input]');
  var cancelValue = opts.input ? null : false;

  return new Promise(function (resolve) {
    var settled = false;
    var obs = (typeof MutationObserver !== 'undefined') ? new MutationObserver(function () {
      if (backdrop.getAttribute('aria-hidden') === 'true') settle(cancelValue);
    }) : null;
    if (obs) obs.observe(backdrop, { attributes: true, attributeFilter: ['aria-hidden'] });

    function settle(value) {
      if (settled) return;
      settled = true;
      if (obs) obs.disconnect();
      closeOverlay(backdrop);
      setTimeout(function () { backdrop.remove(); }, DUR);
      resolve(value);
    }

    if (cancelBtn) cancelBtn.addEventListener('click', function () { settle(cancelValue); });

    confirmBtn.addEventListener('click', function () {
      var value = opts.input ? (inputEl ? inputEl.value : '') : true;
      if (!opts.preConfirm) { settle(value); return; }
      errorEl.hidden = true;
      confirmBtn.classList.add('is-loading');
      confirmBtn.disabled = true;
      if (cancelBtn) cancelBtn.disabled = true;
      Promise.resolve()
        .then(function () { return opts.preConfirm(value); })
        .then(function () { settle(value); })
        .catch(function (err) {
          confirmBtn.classList.remove('is-loading');
          confirmBtn.disabled = false;
          if (cancelBtn) cancelBtn.disabled = false;
          errorEl.textContent = (err && err.message) || String(err);
          errorEl.hidden = false;
        });
    });

    openOverlay(backdrop);

    if (inputEl) {
      inputEl.focus({ preventScroll: true });
      if (inputEl.select) inputEl.select();
    } else {
      var focusCancel = opts.focusCancel != null ? opts.focusCancel : (opts.icon === 'danger');
      var focusTarget = (focusCancel && cancelBtn) ? cancelBtn : confirmBtn;
      focusTarget.focus({ preventScroll: true });
    }
  });
}

export function dgConfirm(ref, opts) {
  if (isModalRef(ref)) return runHtml(ref, 'dgConfirm', opts);
  warnLegacy('dgConfirm');
  var o = ref || {};
  return run({
    title: o.title,
    text: o.text,
    icon: o.icon || 'warning',
    confirmText: o.confirmText || 'Confirmar',
    cancelText: o.cancelText === null ? null : (o.cancelText || 'Cancelar'),
    focusCancel: o.focusCancel,
    preConfirm: o.preConfirm,
    dismissible: o.dismissible
  });
}

export function dgAlert(ref, opts) {
  if (isModalRef(ref)) return runHtml(ref, 'dgAlert', opts).then(function () {});
  warnLegacy('dgAlert');
  var o = ref || {};
  return run({
    title: o.title,
    text: o.text,
    icon: o.icon || 'info',
    confirmText: o.confirmText || 'Aceptar',
    cancelText: null,
    focusCancel: false,
    dismissible: o.dismissible
  }).then(function () {});
}

export function dgPrompt(ref, opts) {
  if (isModalRef(ref)) return runHtml(ref, 'dgPrompt', opts);
  warnLegacy('dgPrompt');
  var o = ref || {};
  return run({
    title: o.title,
    text: o.text,
    icon: o.icon,
    input: true,
    inputType: o.inputType,
    inputValue: o.inputValue,
    inputPlaceholder: o.inputPlaceholder,
    confirmText: o.confirmText || 'Aceptar',
    cancelText: o.cancelText === null ? null : (o.cancelText || 'Cancelar'),
    preConfirm: o.preConfirm,
    dismissible: o.dismissible
  });
}
