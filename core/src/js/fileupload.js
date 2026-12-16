var IMAGE_TYPES = ['image/jpeg','image/png','image/gif','image/webp','image/svg+xml'];

function formatBytes(bytes) {
  if (bytes < 1024)       return bytes + ' B';
  if (bytes < 1048576)    return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function extOf(name) {
  var parts = name.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase().slice(0, 4) : 'FILE';
}

export function wireDropzone(zone) {
  if (zone.__dgDrop) return;
  zone.__dgDrop = true;

  var fileInput  = zone.querySelector('input[type="file"]');
  var listTarget = zone.dataset.list ? document.getElementById(zone.dataset.list) : null;
  var maxSizeMB  = parseFloat(zone.dataset.maxSize) || 0;
  var accept     = (zone.dataset.accept || (fileInput && fileInput.accept) || '').split(',').map(function(s) { return s.trim().toLowerCase(); }).filter(Boolean);
  var multiple   = !fileInput || fileInput.multiple;
  // Accepted files. They are written back to the file input, so a form that
  // contains the zone submits them (dropped files included).
  var store      = [];

  // Keyboard: the zone opens the file picker with Enter or Space when its
  // input is hidden (the usual markup), since a <label> cannot take focus.
  if (fileInput && !zone.matches('a[href], button, [tabindex]')) {
    zone.tabIndex = 0;
    if (!zone.hasAttribute('role')) zone.setAttribute('role', 'button');
    zone.addEventListener('keydown', function(e) {
      if (e.target !== zone || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      fileInput.click();
    });
  }

  if (!listTarget) {
    listTarget = document.createElement('div');
    listTarget.className = 'dg-file-list';
    zone.insertAdjacentElement('afterend', listTarget);
  }

  /* ---- Drag events ---- */
  zone.addEventListener('dragover', function(e) {
    e.preventDefault();
    zone.classList.add('is-over');
  });
  zone.addEventListener('dragleave', function(e) {
    // Moving over a child of the zone is not leaving it.
    if (e.relatedTarget && zone.contains(e.relatedTarget)) return;
    zone.classList.remove('is-over');
  });
  zone.addEventListener('drop', function(e) {
    e.preventDefault();
    zone.classList.remove('is-over');
    addFiles(e.dataTransfer.files);
  });

  if (fileInput) {
    fileInput.addEventListener('change', function() {
      addFiles(fileInput.files);
    });
  }

  /* ---- File processing ---- */
  // Writes the accepted files to the input. Returns false where the browser
  // cannot set input.files (no DataTransfer constructor).
  function syncInput() {
    if (!fileInput || typeof DataTransfer !== 'function') return false;
    try {
      var dt = new DataTransfer();
      store.forEach(function(f) { dt.items.add(f); });
      fileInput.files = dt.files;
      return true;
    } catch (e) { return false; }
  }

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!multiple) files = files.slice(0, 1);
    files.forEach(function(file) {
      if (!validateFile(file)) return;
      if (!multiple) {
        store.forEach(function(old) { if (old.__dgItem) old.__dgItem.remove(); });
        store = [];
      }
      store.push(file);
      appendItem(file);
    });
    // Without DataTransfer the input keeps the browser's own selection.
    syncInput();
  }

  function validateFile(file) {
    if (accept.length) {
      var ext  = '.' + file.name.split('.').pop().toLowerCase();
      var type = file.type.toLowerCase();
      var ok   = accept.some(function(a) { return a === ext || a === type || a === type.split('/')[0] + '/*'; });
      if (!ok) { showError(file.name, 'Tipo de archivo no permitido'); return false; }
    }
    if (maxSizeMB && file.size > maxSizeMB * 1048576) {
      showError(file.name, 'El archivo supera ' + maxSizeMB + ' MB');
      return false;
    }
    return true;
  }

  function showError(name, msg) {
    var item = buildItem(name, null, 0);
    item.classList.add('is-error');
    var sizeEl = item.querySelector('.dg-file-size');
    if (sizeEl) sizeEl.textContent = msg;
    var bar = item.querySelector('.dg-file-progress-bar');
    if (bar) bar.style.width = '100%';
    listTarget.appendChild(item);
  }

  function appendItem(file) {
    var item = buildItem(file.name, file.type, file.size, file);
    file.__dgItem = item;
    listTarget.appendChild(item);

    // Preview image thumbnail
    if (IMAGE_TYPES.indexOf(file.type) >= 0) {
      var reader = new FileReader();
      reader.onload = function(e) {
        var iconEl = item.querySelector('.dg-file-icon');
        if (iconEl) {
          var img = document.createElement('img');
          img.src = e.target.result;
          img.alt = file.name;
          iconEl.innerHTML = '';
          iconEl.appendChild(img);
        }
      };
      reader.readAsDataURL(file);
    }

    // Real uploads: listen to "dg:file-added" and call event.preventDefault(),
    // then report with detail.progress(percent), detail.done() and
    // detail.error(message). Without a listener that does so, the progress
    // bar is only a demo animation.
    var bar = item.querySelector('.dg-file-progress-bar');
    var added = new CustomEvent('dg:file-added', {
      bubbles: true,
      cancelable: true,
      detail: {
        file: file,
        item: item,
        progress: function(pct) { if (bar) bar.style.width = Math.max(0, Math.min(100, +pct || 0)) + '%'; },
        done: function() {
          if (bar) bar.style.width = '100%';
          item.classList.add('is-done');
          zone.dispatchEvent(new CustomEvent('dg:file-done', { bubbles: true, detail: { file: file } }));
        },
        error: function(msg) {
          item.classList.add('is-error');
          var sizeEl = item.querySelector('.dg-file-size');
          if (sizeEl && msg) sizeEl.textContent = msg;
        }
      }
    });
    if (zone.dispatchEvent(added)) simulateProgress(item);
  }

  function buildItem(name, type, size, file) {
    var item = document.createElement('div');
    item.className = 'dg-file-item';
    item.innerHTML =
      '<div class="dg-file-icon">' + escHtml(extOf(name)) + '</div>' +
      '<div class="dg-file-info">' +
        '<div class="dg-file-name">' + escHtml(name) + '</div>' +
        '<div class="dg-file-size">' + (size ? formatBytes(size) : '') + '</div>' +
        '<div class="dg-file-progress"><div class="dg-file-progress-bar" style="width:0%"></div></div>' +
      '</div>' +
      '<div class="dg-file-remove" role="button" aria-label="Eliminar archivo" tabindex="0">✕</div>';

    var removeBtn = item.querySelector('.dg-file-remove');
    removeBtn.addEventListener('click', function() {
      clearInterval(item.__dgProgress);
      item.remove();
      if (file) {
        store = store.filter(function(f) { return f !== file; });
        syncInput();
      }
      zone.dispatchEvent(new CustomEvent('dg:file-removed', { bubbles: true, detail: { name: name, file: file || null } }));
    });
    removeBtn.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); removeBtn.click(); }
    });

    return item;
  }

  function simulateProgress(item) {
    var bar  = item.querySelector('.dg-file-progress-bar');
    var prog = 0;
    var iv   = setInterval(function() {
      prog = Math.min(100, prog + Math.random() * 18 + 4);
      if (bar) bar.style.width = prog.toFixed(0) + '%';
      if (prog >= 100) {
        clearInterval(iv);
        item.classList.add('is-done');
        zone.dispatchEvent(new CustomEvent('dg:file-done', { bubbles: true }));
      }
    }, 120);
    item.__dgProgress = iv;
  }

  function escHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
}
