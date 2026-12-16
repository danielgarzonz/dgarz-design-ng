var MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
var MONTHS_SHORT = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
var WEEKDAYS = ['Lu','Ma','Mi','Ju','Vi','Sa','Do'];

// Texts of the calendar. The language comes from data-lang on the input, else
// from the nearest lang attribute (<html lang>); without one it is Spanish.
// Other languages: dgarz.setDatepickerText('fr', { cancel: 'Annuler', ... });
// a language without texts uses English ones, with month and day names from
// the browser (Intl).
var TEXT = {
  es: {
    date: 'Selector de fecha', time: 'Selector de hora', range: 'Selector de rango de fechas',
    prevMonth: 'Mes anterior', nextMonth: 'Mes siguiente', pickMonth: 'Elegir mes',
    prevYear: 'Año anterior', nextYear: 'Año siguiente', pickYear: 'Elegir año',
    prevYears: 'Años anteriores', nextYears: 'Años siguientes',
    hourUp: 'Subir hora', hourDown: 'Bajar hora', minUp: 'Subir minutos', minDown: 'Bajar minutos',
    cancel: 'Cancelar', apply: 'Aplicar', rangeStart: 'Elige la fecha de inicio', rangeEnd: 'Elige la fecha final'
  },
  en: {
    date: 'Date picker', time: 'Time picker', range: 'Date range picker',
    prevMonth: 'Previous month', nextMonth: 'Next month', pickMonth: 'Choose month',
    prevYear: 'Previous year', nextYear: 'Next year', pickYear: 'Choose year',
    prevYears: 'Previous years', nextYears: 'Next years',
    hourUp: 'Hour up', hourDown: 'Hour down', minUp: 'Minutes up', minDown: 'Minutes down',
    cancel: 'Cancel', apply: 'Apply', rangeStart: 'Choose the start date', rangeEnd: 'Choose the end date'
  }
};

export function setDatepickerText(lang, text) {
  lang = String(lang).toLowerCase();
  var base = TEXT[lang] || TEXT[lang.split('-')[0]] || TEXT.en, out = {};
  for (var k in base) out[k] = text && text[k] != null ? String(text[k]) : base[k];
  TEXT[lang] = out;
}

function langOf(input) {
  var own = input.getAttribute('data-lang'), host = input.closest('[lang]');
  return (own || (host && host.getAttribute('lang')) || 'es').toLowerCase();
}

function textFor(lang) {
  return TEXT[lang] || TEXT[lang.split('-')[0]] || TEXT.en;
}

function cap(str) { return str.charAt(0).toUpperCase() + str.slice(1); }

// Month and weekday names. Spanish keeps its own short forms; other
// languages ask the browser. Weeks start on Monday in every language.
function namesFor(lang) {
  if (lang.split('-')[0] !== 'es') {
    try {
      var months = [], short = [], week = [];
      for (var i = 0; i < 12; i++) {
        var d = new Date(2024, i, 1);
        months.push(cap(d.toLocaleDateString(lang, { month: 'long' })));
        short.push(cap(d.toLocaleDateString(lang, { month: 'short' })).replace(/\.$/, ''));
      }
      for (var j = 0; j < 7; j++) week.push(cap(new Date(2024, 0, 1 + j).toLocaleDateString(lang, { weekday: 'short' })).slice(0, 2));
      return { months: months, short: short, week: week };
    } catch (e) { /* unknown language tag: Spanish names */ }
  }
  return { months: MONTHS_ES, short: MONTHS_SHORT, week: WEEKDAYS };
}

// "15 de marzo de 2026" / "March 15, 2026" (day) and "marzo de 2026" (month).
function longDate(date, lang, withDay) {
  var opts = withDay ? { day: 'numeric', month: 'long', year: 'numeric' } : { month: 'long', year: 'numeric' };
  try { return date.toLocaleDateString(lang, opts); } catch (e) {
    var m = MONTHS_ES[date.getMonth()].toLowerCase();
    return (withDay ? date.getDate() + ' de ' : '') + m + ' de ' + date.getFullYear();
  }
}

// Interactive parts of the calendar are <div>s styled by the CSS; these
// attributes make them focusable and announce them as buttons.
function btnAttrs(label, focusable) {
  return ' role="button" tabindex="' + (focusable ? '0' : '-1') + '"' + (label ? ' aria-label="' + String(label).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"' : '');
}

function pad(n) { return n < 10 ? '0' + n : '' + n; }

function isSameDay(a, b) {
  return a && b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth()    === b.getMonth()    &&
    a.getDate()     === b.getDate();
}

function isDisabledDate(date, min, max) {
  if (min && date < min) return true;
  if (max && date > max) return true;
  return false;
}

function formatDate(date, fmt, h, m) {
  var d  = pad(date.getDate());
  var mo = pad(date.getMonth() + 1);
  var y  = date.getFullYear();
  return fmt
    .replace('DD', d).replace('MM', mo).replace('YYYY', y)
    .replace('HH', pad(h || 0)).replace('mm', pad(m || 0));
}

function parseInput(str, fmt) {
  var order = [];
  ['DD','MM','YYYY','HH','mm'].forEach(function(p) { if (fmt.indexOf(p) >= 0) order.push(p); });
  var pattern = fmt
    .replace(/DD|MM/g, '(\\d{2})')
    .replace('YYYY', '(\\d{4})')
    .replace(/HH|mm/g, '(\\d{2})');
  var m = str.match(new RegExp('^' + pattern + '$'));
  if (!m) return null;
  var vals = {};
  order.forEach(function(p, i) { vals[p] = +m[i + 1]; });
  var dt = new Date(vals['YYYY'] || 0, (vals['MM'] || 1) - 1, vals['DD'] || 1, vals['HH'] || 0, vals['mm'] || 0);
  return isNaN(dt.getTime()) ? null : dt;
}

export function wireDatePicker(input) {
  if (input.__dgCal) return;
  input.__dgCal = true;

  // Modes: a date (default), a date and time (data-time), only a time
  // (.dg-timepicker or data-time-only) and a range of dates (data-range).
  var timeOnly = input.classList.contains('dg-timepicker') || input.hasAttribute('data-time-only');
  var isRange  = !timeOnly && input.hasAttribute('data-range');
  var withTime = timeOnly || (!isRange && input.hasAttribute('data-time'));
  var minDate  = input.dataset.min ? new Date(input.dataset.min + 'T00:00') : null;
  var maxDate  = input.dataset.max ? new Date(input.dataset.max + 'T00:00') : null;
  var fmt      = input.dataset.format || (timeOnly ? 'HH:mm' : withTime ? 'DD/MM/YYYY HH:mm' : 'DD/MM/YYYY');
  var stepM    = Math.max(1, parseInt(input.dataset.minuteStep || '1', 10));
  var RANGE_SEP = ' – ';
  var lang  = langOf(input);
  var T     = textFor(lang);
  var NAMES = namesFor(lang);
  var rangeStart = null, rangeEnd = null;

  var today    = new Date();
  var viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  var selected = null;
  var selH = today.getHours();
  var selM = today.getMinutes();
  var mode = 'days'; // 'days' | 'months' | 'years'
  var focusDay = null; // day focused with the keyboard in the grid

  if (isRange && input.value) {
    var ends = input.value.split(RANGE_SEP);
    rangeStart = parseInput(ends[0] || '', fmt);
    rangeEnd   = parseInput(ends[1] || '', fmt);
    if (rangeStart) viewDate = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1);
  } else if (timeOnly && input.value) {
    var tm = input.value.match(/^(\d{1,2}):(\d{2})$/);
    if (tm) { selH = +tm[1]; selM = +tm[2]; }
  } else if (input.value) {
    var parsed = parseInput(input.value, fmt);
    if (parsed) {
      selected = parsed;
      viewDate = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
      if (withTime) { selH = parsed.getHours(); selM = parsed.getMinutes(); }
    }
  }

  var cal = document.createElement('div');
  cal.className = 'dg-cal';
  cal.setAttribute('hidden', '');
  cal.setAttribute('role', 'dialog');
  cal.setAttribute('aria-modal', 'true');
  cal.setAttribute('aria-label', timeOnly ? T.time : isRange ? T.range : T.date);
  if (timeOnly) cal.classList.add('dg-cal-time-only');
  document.body.appendChild(cal);

  /* ---- Render ---- */
  // Re-rendering replaces the calendar's markup: put focus back on the same
  // control (same day, same arrow…) when it was inside the calendar.
  var KEEP = ['data-ca', 'data-ta', 'data-month', 'data-year', 'data-date'];
  function render() {
    var active = document.activeElement;
    var keep = null;
    if (active && active !== cal && cal.contains(active)) {
      for (var k = 0; k < KEEP.length; k++) {
        if (active.hasAttribute(KEEP[k])) { keep = '[' + KEEP[k] + '="' + active.getAttribute(KEEP[k]) + '"]'; break; }
      }
      if (!keep) keep = '';
    }
    if (mode === 'months') renderMonths();
    else if (mode === 'years') renderYears();
    else renderDays();
    if (keep !== null) focusInside(keep && cal.querySelector(keep));
  }

  // Default focus, by priority: the grid's day, the chosen month/year, else
  // the first control.
  function focusInside(el) {
    el = el || cal.querySelector('.dg-cal-day[tabindex="0"]') || cal.querySelector('.dg-cal-select-item.is-selected') || cal.querySelector('[tabindex="0"]');
    if (el) el.focus({ preventScroll: true });
  }

  function renderDays() {
    var month = viewDate.getMonth();
    var year  = viewDate.getFullYear();
    var firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0
    var daysInMonth  = new Date(year, month + 1, 0).getDate();
    var daysInPrev   = new Date(year, month, 0).getDate();

    var cells = '';
    // The day that takes Tab focus in the grid: the selected one, else today,
    // else the 1st (kept on the focused day while moving with the arrows).
    var rovingDay = focusDay && focusDay.getMonth() === month && focusDay.getFullYear() === year ? focusDay
      : (!isRange && selected && selected.getMonth() === month && selected.getFullYear() === year) ? selected
      : (isRange && rangeStart && rangeStart.getMonth() === month && rangeStart.getFullYear() === year) ? rangeStart
      : (today.getMonth() === month && today.getFullYear() === year) ? today
      : new Date(year, month, 1);
    for (var p = firstWeekday - 1; p >= 0; p--) {
      cells += '<div class="dg-cal-day is-other-month is-empty" aria-hidden="true">' + (daysInPrev - p) + '</div>';
    }
    for (var d = 1; d <= daysInMonth; d++) {
      var date = new Date(year, month, d);
      var cls  = 'dg-cal-day';
      if (isSameDay(date, today))    cls += ' is-today';
      if (!isRange && isSameDay(date, selected)) cls += ' is-selected';
      if (isRange) {
        if (isSameDay(date, rangeStart) || isSameDay(date, rangeEnd)) cls += ' is-selected';
        if (rangeStart && rangeEnd && !isSameDay(rangeStart, rangeEnd)) {
          if (isSameDay(date, rangeStart)) cls += ' is-range-start';
          if (isSameDay(date, rangeEnd))   cls += ' is-range-end';
          if (date > rangeStart && date < rangeEnd) cls += ' is-in-range';
        }
      }
      var off = isDisabledDate(date, minDate, maxDate);
      if (off) cls += ' is-disabled';
      var picked = cls.indexOf('is-selected') > -1;
      cells += '<div class="' + cls + '" data-date="' + year + '/' + (month + 1) + '/' + d + '"' +
        btnAttrs(longDate(date, lang, true), isSameDay(date, rovingDay)) +
        (off ? ' aria-disabled="true"' : '') +
        (picked ? ' aria-pressed="true"' : '') +
        (isSameDay(date, today) ? ' aria-current="date"' : '') + '>' + d + '</div>';
    }
    var filled = firstWeekday + daysInMonth;
    var rem    = filled % 7 === 0 ? 0 : 7 - (filled % 7);
    for (var n = 1; n <= rem; n++) {
      cells += '<div class="dg-cal-day is-other-month is-empty" aria-hidden="true">' + n + '</div>';
    }

    var timeHtml = '';
    if (withTime) {
      timeHtml =
        '<div class="dg-cal-time">' +
          '<div class="dg-cal-time-unit">' +
            '<div class="dg-cal-time-btn" data-ta="h+"' + btnAttrs(T.hourUp, true) + '>▲</div>' +
            '<div class="dg-cal-time-val" data-dg-cal-h aria-live="polite">' + pad(selH) + '</div>' +
            '<div class="dg-cal-time-label">h</div>' +
            '<div class="dg-cal-time-btn" data-ta="h-"' + btnAttrs(T.hourDown, true) + '>▼</div>' +
          '</div>' +
          '<div class="dg-cal-time-sep">:</div>' +
          '<div class="dg-cal-time-unit">' +
            '<div class="dg-cal-time-btn" data-ta="m+"' + btnAttrs(T.minUp, true) + '>▲</div>' +
            '<div class="dg-cal-time-val" data-dg-cal-m aria-live="polite">' + pad(selM) + '</div>' +
            '<div class="dg-cal-time-label">min</div>' +
            '<div class="dg-cal-time-btn" data-ta="m-"' + btnAttrs(T.minDown, true) + '>▼</div>' +
          '</div>' +
        '</div>' +
        '<div class="dg-cal-footer">' +
          '<button class="dg-btn dg-btn-sm" data-ca="cancel" type="button">' + T.cancel + '</button>' +
          '<button class="dg-btn dg-btn-primary dg-btn-sm" data-ca="apply" type="button">' + T.apply + '</button>' +
        '</div>';
    }

    if (timeOnly) { cal.innerHTML = timeHtml; return; }
    var hint = isRange ? '<div class="dg-cal-hint">' + (rangeStart && !rangeEnd ? T.rangeEnd : T.rangeStart) + '</div>' : '';
    cal.innerHTML =
      hint +
      '<div class="dg-cal-header">' +
        '<div class="dg-cal-nav" data-ca="prev"' + btnAttrs(T.prevMonth, true) + '>‹</div>' +
        '<div class="dg-cal-title" data-ca="to-months"' + btnAttrs(T.pickMonth + ', ' + longDate(viewDate, lang, false), true) + '>' + NAMES.months[month] + ' ' + year + '</div>' +
        '<div class="dg-cal-nav" data-ca="next"' + btnAttrs(T.nextMonth, true) + '>›</div>' +
      '</div>' +
      '<div class="dg-cal-grid">' +
        NAMES.week.map(function(w) { return '<div class="dg-cal-weekday">' + w + '</div>'; }).join('') +
        cells +
      '</div>' +
      timeHtml;
  }

  function renderMonths() {
    var year = viewDate.getFullYear();
    var curM = viewDate.getMonth();
    cal.innerHTML =
      '<div class="dg-cal-header">' +
        '<div class="dg-cal-nav" data-ca="prev"' + btnAttrs(T.prevYear, true) + '>‹</div>' +
        '<div class="dg-cal-title" data-ca="to-years"' + btnAttrs(T.pickYear + ', ' + year, true) + '>' + year + '</div>' +
        '<div class="dg-cal-nav" data-ca="next"' + btnAttrs(T.nextYear, true) + '>›</div>' +
      '</div>' +
      '<div class="dg-cal-select-grid">' +
        NAMES.short.map(function(m, i) {
          var cls = 'dg-cal-select-item' + (i === curM ? ' is-selected' : '');
          return '<div class="' + cls + '" data-month="' + i + '"' + btnAttrs(NAMES.months[i], true) + '>' + m + '</div>';
        }).join('') +
      '</div>';
  }

  function renderYears() {
    var year  = viewDate.getFullYear();
    var start = Math.floor(year / 12) * 12;
    var items = '';
    for (var y = start; y < start + 12; y++) {
      var cls = 'dg-cal-select-item' + (y === year ? ' is-selected' : '');
      items += '<div class="' + cls + '" data-year="' + y + '"' + btnAttrs('', true) + '>' + y + '</div>';
    }
    cal.innerHTML =
      '<div class="dg-cal-header">' +
        '<div class="dg-cal-nav" data-ca="prev"' + btnAttrs(T.prevYears, true) + '>‹</div>' +
        '<div class="dg-cal-title">' + start + ' – ' + (start + 11) + '</div>' +
        '<div class="dg-cal-nav" data-ca="next"' + btnAttrs(T.nextYears, true) + '>›</div>' +
      '</div>' +
      '<div class="dg-cal-select-grid">' + items + '</div>';
  }

  /* ---- Position ---- */
  function position() {
    var r  = input.getBoundingClientRect();
    var sy = window.scrollY || document.documentElement.scrollTop;
    var sx = window.scrollX || document.documentElement.scrollLeft;
    cal.style.left = (r.left + sx) + 'px';
    cal.style.top  = (r.bottom + sy + 6) + 'px';
    // Flip upward if not enough room below
    var ch = cal.offsetHeight || 320;
    if (r.bottom + ch + 6 > window.innerHeight) {
      cal.style.top = (r.top + sy - ch - 6) + 'px';
    }
    // Shift left if overflows right edge
    var cw = cal.offsetWidth || 288;
    if (r.left + cw > window.innerWidth) {
      cal.style.left = (window.innerWidth - cw - 8 + sx) + 'px';
    }
  }

  function open(withFocus) {
    mode = 'days';
    focusDay = null;
    if (!isRange && selected) viewDate = new Date(selected.getFullYear(), selected.getMonth(), 1);
    render();
    cal.removeAttribute('hidden');
    input.setAttribute('aria-expanded', 'true');
    position();
    // Opened from the keyboard: focus goes into the calendar.
    if (withFocus) focusInside();
  }

  function close() {
    if (cal.hasAttribute('hidden')) return;
    var hadFocus = cal.contains(document.activeElement);
    cal.setAttribute('hidden', '');
    input.setAttribute('aria-expanded', 'false');
    if (hadFocus) input.focus({ preventScroll: true });
  }

  function isOpen() { return !cal.hasAttribute('hidden'); }

  // Moves the keyboard focus to another day, changing month if needed.
  function moveDay(base, days) {
    var next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
    focusDay = next;
    if (next.getMonth() !== viewDate.getMonth() || next.getFullYear() !== viewDate.getFullYear()) {
      viewDate = new Date(next.getFullYear(), next.getMonth(), 1);
    }
    renderDays();
    focusInside(cal.querySelector('[data-date="' + next.getFullYear() + '/' + (next.getMonth() + 1) + '/' + next.getDate() + '"]'));
  }

  cal.addEventListener('keydown', function(e) {
    var t = e.target;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {
      // aria-modal dialog: Tab cycles inside the calendar.
      var f = Array.prototype.filter.call(cal.querySelectorAll('[tabindex="0"], button'), function(n) { return !n.disabled; });
      if (f.length) {
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && t === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && t === last) { e.preventDefault(); first.focus(); }
      }
      e.stopPropagation();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute('role') === 'button') {
      e.preventDefault();
      t.click();
      return;
    }
    if (mode === 'days' && t.dataset && t.dataset.date) {
      var parts = t.dataset.date.split('/');
      var base = new Date(+parts[0], +parts[1] - 1, +parts[2]);
      var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (step) { e.preventDefault(); moveDay(base, step); return; }
      if (e.key === 'PageUp' || e.key === 'PageDown') {
        e.preventDefault();
        var target = new Date(base.getFullYear(), base.getMonth() + (e.key === 'PageUp' ? -1 : 1), 1);
        var last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
        target.setDate(Math.min(base.getDate(), last));
        moveDay(target, 0);
      }
    }
  });

  /* ---- Selection ---- */
  function commit() {
    if (isRange) {
      if (!rangeStart || !rangeEnd) return;
      input.value = formatDate(rangeStart, fmt) + RANGE_SEP + formatDate(rangeEnd, fmt);
    } else if (timeOnly) {
      input.value = formatDate(today, fmt, selH, selM);
    } else {
      if (!selected) return;
      input.value = formatDate(selected, fmt, selH, selM);
    }
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new Event('input',  { bubbles: true }));
  }

  /* ---- Events ---- */
  cal.addEventListener('click', function(e) {
    var t = e.target;

    // Day cell
    var dayEl = t.closest('.dg-cal-day:not(.is-disabled):not(.is-empty):not(.is-other-month)');
    if (dayEl && dayEl.dataset.date) {
      var parts = dayEl.dataset.date.split('/');
      var picked = new Date(+parts[0], +parts[1] - 1, +parts[2], selH, selM);
      if (isRange) {
        // First click: start. Second click: end (or a new start if earlier).
        if (!rangeStart || rangeEnd || picked < rangeStart) { rangeStart = picked; rangeEnd = null; render(); }
        else { rangeEnd = picked; render(); commit(); close(); }
        return;
      }
      selected  = picked;
      if (!withTime) { commit(); close(); }
      else           { render(); }
      return;
    }

    // Navigation & title
    var nav = t.closest('[data-ca]');
    if (nav) {
      switch (nav.dataset.ca) {
        case 'prev':
          if (mode === 'days')   viewDate.setMonth(viewDate.getMonth() - 1);
          if (mode === 'months') viewDate.setFullYear(viewDate.getFullYear() - 1);
          if (mode === 'years')  viewDate.setFullYear(viewDate.getFullYear() - 12);
          render(); break;
        case 'next':
          if (mode === 'days')   viewDate.setMonth(viewDate.getMonth() + 1);
          if (mode === 'months') viewDate.setFullYear(viewDate.getFullYear() + 1);
          if (mode === 'years')  viewDate.setFullYear(viewDate.getFullYear() + 12);
          render(); break;
        case 'to-months': mode = 'months'; render(); break;
        case 'to-years':  mode = 'years';  render(); break;
        case 'apply':
          if (timeOnly) commit();
          else if (selected) { selected.setHours(selH, selM); commit(); }
          close(); break;
        case 'cancel': close(); break;
      }
      return;
    }

    // Month selector
    var mEl = t.closest('[data-month]');
    if (mEl) { viewDate.setMonth(+mEl.dataset.month); mode = 'days'; render(); return; }

    // Year selector
    var yEl = t.closest('[data-year]');
    if (yEl) { viewDate.setFullYear(+yEl.dataset.year); mode = 'months'; render(); return; }

    // Time buttons
    var tb = t.closest('[data-ta]');
    if (tb) {
      switch (tb.dataset.ta) {
        case 'h+': selH = (selH + 1) % 24;  break;
        case 'h-': selH = (selH + 23) % 24; break;
        case 'm+': selM = (Math.floor(selM / stepM) * stepM + stepM) % 60; break;
        case 'm-': selM = (Math.ceil(selM / stepM) * stepM - stepM + 60) % 60; break;
      }
      var hEl = cal.querySelector('[data-dg-cal-h]');
      var mEl2 = cal.querySelector('[data-dg-cal-m]');
      if (hEl)  hEl.textContent  = pad(selH);
      if (mEl2) mEl2.textContent = pad(selM);
    }
  });

  input.addEventListener('click', function() {
    if (cal.hasAttribute('hidden')) open(); else close();
  });
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ' || (e.key === 'ArrowDown' && (e.altKey || !isOpen()))) {
      e.preventDefault();
      open(true);
    }
    // Handled here: Escape must not also close a modal around the field.
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); close(); }
  });
  if (input.required) {
    // A readonly field is skipped by form validation, so "required" would
    // never block the submit. Required pickers stay editable for validation
    // only: typing is blocked and no on-screen keyboard opens.
    input.setAttribute('inputmode', 'none');
    input.setAttribute('autocomplete', 'off');
    ['beforeinput', 'paste', 'drop'].forEach(function(type) {
      input.addEventListener(type, function(e) { e.preventDefault(); });
    });
    input.addEventListener('keydown', function(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || e.key === 'Escape' || /^(Arrow|Home|End|Page|Shift|Control|Meta|Alt|F\d)/.test(e.key)) return;
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete') e.preventDefault();
    });
  } else {
    input.setAttribute('readonly', '');
  }
  input.setAttribute('aria-haspopup', 'dialog');
  input.setAttribute('aria-expanded', 'false');

  document.addEventListener('click', function(e) {
    // composedPath() is taken when the click happens: a day cell that the
    // calendar re-renders (range, date + time) still counts as inside.
    var path = e.composedPath ? e.composedPath() : [e.target];
    if (!cal.hasAttribute('hidden') && path.indexOf(cal) < 0 && e.target !== input) close();
  });
}
