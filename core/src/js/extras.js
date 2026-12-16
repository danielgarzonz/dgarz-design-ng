/* ---- Gallery / Lightbox ---- */
// The viewer is written in the page once and shared by every gallery:
//   <div class="dg-lightbox-backdrop" id="lightbox" role="dialog" aria-modal="true" aria-label="Visor de imagen" hidden>
//     <button type="button" class="dg-lightbox-close" aria-label="Cerrar">✕</button>
//     <button type="button" class="dg-lightbox-nav is-prev" aria-label="Anterior">‹</button>
//     <img class="dg-lightbox-img" alt="">
//     <button type="button" class="dg-lightbox-nav is-next" aria-label="Siguiente">›</button>
//     <div class="dg-lightbox-caption"></div>
//   </div>
// A gallery uses data-dg-lightbox="#id", else the first .dg-lightbox-backdrop
// of the page. Without one, the viewer is built in JavaScript as before
// (deprecated in 1.x, removed in 2.0).
var lightboxWarned = false;
function legacyLightbox() {
  if (!lightboxWarned && typeof console !== 'undefined') {
    lightboxWarned = true;
    console.warn('dgarz: a .dg-gallery without a .dg-lightbox-backdrop in the page is deprecated and will stop opening in 2.0. Write the viewer in the HTML.');
  }
  var backdrop = document.createElement('div');
  backdrop.className = 'dg-lightbox-backdrop';
  backdrop.setAttribute('hidden', '');
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Visor de imagen');
  backdrop.innerHTML =
    '<button type="button" class="dg-lightbox-close" aria-label="Cerrar">✕</button>' +
    '<button type="button" class="dg-lightbox-nav is-prev" aria-label="Anterior">‹</button>' +
    '<img class="dg-lightbox-img" alt="" />' +
    '<button type="button" class="dg-lightbox-nav is-next" aria-label="Siguiente">›</button>' +
    '<div class="dg-lightbox-caption"></div>';
  document.body.appendChild(backdrop);
  return backdrop;
}

// Wires a viewer once; galleries hand it their items through __dgShow.
function wireLightbox(backdrop) {
  if (backdrop.__dgShow) return;
  var img      = backdrop.querySelector('.dg-lightbox-img');
  var caption  = backdrop.querySelector('.dg-lightbox-caption');
  var closeBtn = backdrop.querySelector('.dg-lightbox-close');
  var prevBtn  = backdrop.querySelector('.is-prev');
  var nextBtn  = backdrop.querySelector('.is-next');
  var items = [], current = 0, returnFocus = null;
  if (backdrop.tabIndex < 0 || !backdrop.hasAttribute('tabindex')) backdrop.tabIndex = -1;

  function show() {
    var item  = items[current];
    var imgEl = item.querySelector('img');
    if (img) {
      img.src = imgEl ? (imgEl.dataset.src || imgEl.src) : '';
      img.alt = imgEl ? imgEl.alt : '';
    }
    if (caption) caption.textContent = item.dataset.caption || (imgEl && imgEl.alt) || '';
    [prevBtn, nextBtn].forEach(function(b) { if (b) b.style.display = items.length > 1 ? '' : 'none'; });
  }
  function close() {
    if (backdrop.hasAttribute('hidden')) return;
    backdrop.setAttribute('hidden', '');
    if (returnFocus && returnFocus.focus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }
  function prev() { current = (current - 1 + items.length) % items.length; show(); }
  function next() { current = (current + 1) % items.length; show(); }

  backdrop.__dgShow = function(list, idx) {
    items = list; current = idx;
    returnFocus = document.activeElement;
    show();
    backdrop.removeAttribute('hidden');
    (closeBtn || backdrop).focus({ preventScroll: true });
  };

  if (closeBtn) closeBtn.addEventListener('click', close);
  if (prevBtn) prevBtn.addEventListener('click', function(e) { e.stopPropagation(); prev(); });
  if (nextBtn) nextBtn.addEventListener('click', function(e) { e.stopPropagation(); next(); });
  backdrop.addEventListener('click', function(e) { if (e.target === backdrop) close(); });
  // Capture phase: the lightbox handles its keys before the global handler,
  // so Escape closes only the lightbox, not a modal underneath it.
  document.addEventListener('keydown', function(e) {
    if (backdrop.hasAttribute('hidden')) return;
    if (e.key === 'Escape')      { e.stopPropagation(); close(); }
    if (e.key === 'ArrowLeft')   prev();
    if (e.key === 'ArrowRight')  next();
    if (e.key === 'Tab') {
      // Keep focus inside the viewer.
      var f = Array.prototype.filter.call(backdrop.querySelectorAll('button'), function(b) { return b.style.display !== 'none'; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      var inside = backdrop.contains(document.activeElement);
      if (e.shiftKey && (!inside || document.activeElement === first || document.activeElement === backdrop)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (!inside || document.activeElement === last)) { e.preventDefault(); first.focus(); }
      e.stopPropagation();
    }
  }, true);
}

function lightboxFor(gallery) {
  var ref = gallery.getAttribute('data-dg-lightbox');
  var box = ref ? document.querySelector(ref) : document.querySelector('.dg-lightbox-backdrop');
  if (!box) box = gallery.__dgOwnLightbox || (gallery.__dgOwnLightbox = legacyLightbox());
  wireLightbox(box);
  return box;
}

export function wireGallery(gallery) {
  if (gallery.__dgGallery) return;
  gallery.__dgGallery = true;

  var items = Array.prototype.slice.call(gallery.querySelectorAll('.dg-gallery-item'));
  // Looked up when opening, so a viewer added after init is still found.
  function open(idx) { lightboxFor(gallery).__dgShow(items, idx); }

  items.forEach(function(item, i) {
    item.addEventListener('click', function() { open(i); });
    // Items are often plain <div>s: make them reachable and usable by keyboard.
    if (!item.matches('a[href], button, [tabindex]')) {
      item.tabIndex = 0;
      if (!item.hasAttribute('role')) item.setAttribute('role', 'button');
      if (!item.hasAttribute('aria-label')) {
        var thumb = item.querySelector('img');
        var name = item.dataset.caption || (thumb && thumb.alt);
        if (name) item.setAttribute('aria-label', name);
      }
      item.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
      });
    }
  });
}

/* ---- FAQ ---- */
export function wireFAQ(faq) {
  if (faq.__dgFaq) return;
  faq.__dgFaq = true;

  var items    = Array.prototype.slice.call(faq.querySelectorAll('.dg-faq-item'));
  var search   = faq.querySelector('.dg-faq-search');

  items.forEach(function(item) {
    var question = item.querySelector('.dg-faq-question');
    var answer   = item.querySelector('.dg-faq-answer');
    if (!question || !answer) return;

    question.addEventListener('click', function() {
      var open = item.classList.contains('is-open');
      // Close all
      items.forEach(function(i) { i.classList.remove('is-open'); });
      if (!open) item.classList.add('is-open');
    });
  });

  if (search) {
    search.addEventListener('input', function() {
      var q = search.value.toLowerCase().trim();
      items.forEach(function(item) {
        var text = item.textContent.toLowerCase();
        item.classList.toggle('is-hidden', q.length > 0 && !text.includes(q));
      });
    });
  }
}

/* ---- Nested sidebar nav ---- */
export function wireNavToggle(toggle) {
  if (toggle.__dgNavToggle) return;
  toggle.__dgNavToggle = true;

  var sub = toggle.nextElementSibling;
  if (!sub || !sub.classList.contains('dg-nav-sub')) return;

  toggle.addEventListener('click', function() {
    var open = toggle.classList.contains('is-expanded');
    toggle.classList.toggle('is-expanded', !open);
    sub.classList.toggle('is-open', !open);
    toggle.setAttribute('aria-expanded', String(!open));
  });
  // Start from the state written in the markup (is-expanded or is-open).
  var startOpen = toggle.classList.contains('is-expanded') || sub.classList.contains('is-open');
  toggle.classList.toggle('is-expanded', startOpen);
  sub.classList.toggle('is-open', startOpen);
  toggle.setAttribute('aria-expanded', String(startOpen));
}

/* ---- Inline table editing ---- */
export function wireTableEditable(table) {
  if (table.__dgTableEdit) return;
  table.__dgTableEdit = true;

  // Keyboard: editable cells take focus; Enter or F2 starts editing.
  Array.prototype.forEach.call(table.querySelectorAll('td.is-editable'), function(td) {
    if (!td.hasAttribute('tabindex')) td.tabIndex = 0;
  });
  table.addEventListener('keydown', function(e) {
    if ((e.key === 'Enter' || e.key === 'F2') && e.target.matches && e.target.matches('td.is-editable')) {
      e.preventDefault();
      edit(e.target);
    }
  });
  table.addEventListener('dblclick', function(e) {
    var td = e.target.closest('td.is-editable');
    if (td) edit(td);
  });

  function edit(td) {
    if (td.querySelector('.dg-td-edit')) return;

    var original = td.textContent.trim();
    var originalHtml = td.innerHTML;
    // Restores the cell exactly as it was (badges, links…), not as plain text.
    function restore() { td.innerHTML = originalHtml; td.focus({ preventScroll: true }); }
    td.innerHTML =
      '<input class="dg-td-edit" value="' + escHtml(original) + '" />' +
      '<div class="dg-td-actions">' +
        '<button class="dg-td-save" type="button">Guardar</button>' +
        '<button class="dg-td-cancel" type="button">Cancelar</button>' +
      '</div>';

    var input = td.querySelector('.dg-td-edit');
    input.focus();
    input.select();

    td.querySelector('.dg-td-save').addEventListener('click', function() {
      var val = input.value.trim() || original;
      if (val === original) restore();
      else { td.textContent = val; td.focus({ preventScroll: true }); }
      table.dispatchEvent(new CustomEvent('dg:cell-saved', { bubbles: true, detail: { td: td, value: val, original: original } }));
    });
    td.querySelector('.dg-td-cancel').addEventListener('click', restore);
    input.addEventListener('keydown', function(e) {
      // Handled here: Escape must not also close a modal around the table.
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); }
      if (e.key === 'Enter')  td.querySelector('.dg-td-save').click();
      if (e.key === 'Escape') td.querySelector('.dg-td-cancel').click();
    });
  }
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
