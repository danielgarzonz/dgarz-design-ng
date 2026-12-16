import { afterEach, describe, expect, it, vi } from 'vitest';
import { wireMask, wireCurrency } from '../mask.js';
import { cellVal, wireSortable } from '../sortable.js';
import { wireCombobox } from '../combobox.js';
import { wireDatePicker, setDatepickerText } from '../datepicker.js';
import { wireDropzone } from '../fileupload.js';

afterEach(() => { document.body.replaceChildren(); });

function field(attrs) {
  const input = document.createElement('input');
  Object.entries(attrs).forEach(([k, v]) => input.setAttribute(k, v));
  document.body.appendChild(input);
  return input;
}

function type(input, value, caret = value.length) {
  input.value = value;
  input.setSelectionRange(caret, caret);
  input.dispatchEvent(new InputEvent('input', { bubbles: true }));
}

function key(el, k, extra = {}) {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra });
  el.dispatchEvent(e);
  return e;
}

describe('mask', () => {
  it.each([
    ['phone', 'numeric'], ['phone_co', 'numeric'], ['card', 'numeric'], ['date_exp', 'numeric'], ['zip', 'numeric'],
  ])('preset %s opens the %s keyboard', (preset, mode) => {
    const input = field({ 'data-mask': preset });
    wireMask(input);
    expect(input.getAttribute('inputmode')).toBe(mode);
  });

  it('uses the text keyboard when the mask takes letters', () => {
    const input = field({ 'data-mask-pattern': 'AA-9999' });
    wireMask(input);
    expect(input.getAttribute('inputmode')).toBe('text');
  });

  it('keeps an autocomplete set by the author', () => {
    const input = field({ 'data-mask': 'card', autocomplete: 'cc-number' });
    wireMask(input);
    expect(input.getAttribute('autocomplete')).toBe('cc-number');
  });

  it('formats as before when typing at the end', () => {
    const input = field({ 'data-mask': 'phone' });
    wireMask(input);
    input.focus();
    type(input, '3001234567');
    expect(input.value).toBe('(300) 123-4567');
    expect(input.selectionStart).toBe(input.value.length);
  });

  it('keeps the caret in place when editing in the middle', () => {
    const input = field({ 'data-mask': 'card' });
    wireMask(input);
    input.focus();
    type(input, '1234 5678');
    // Insert "9" after "12": the caret should stay right after the 9.
    type(input, '129345678', 3);
    expect(input.value).toBe('1293 4567 8');
    expect(input.selectionStart).toBe(3);
  });

  it('lets Backspace delete a selection that starts after a literal', () => {
    const input = field({ 'data-mask': 'card' });
    wireMask(input);
    input.focus();
    type(input, '12345678');
    input.setSelectionRange(5, 9); // "5678", right after the space
    expect(key(input, 'Backspace').defaultPrevented).toBe(false);
  });

  it('still skips a literal with Backspace when nothing is selected', () => {
    const input = field({ 'data-mask': 'card' });
    wireMask(input);
    input.focus();
    type(input, '12345');
    input.setSelectionRange(5, 5); // right after the space
    expect(key(input, 'Backspace').defaultPrevented).toBe(true);
    expect(input.selectionStart).toBe(4);
  });
});

describe('currency', () => {
  it('formats cents with two places by default', () => {
    const input = field({ 'data-currency': '', value: '150000' });
    wireCurrency(input);
    expect(input.value).toBe('$1,500.00');
  });

  it('has no decimal separator with data-places="0"', () => {
    const input = field({ 'data-currency': '', 'data-places': '0', value: '1500' });
    wireCurrency(input);
    expect(input.value).toBe('$1,500');
    type(input, '$1,5007');
    expect(input.value).toBe('$15,007');
  });
});

describe('sortable', () => {
  function row(...cells) {
    const tr = document.createElement('tr');
    tr.innerHTML = cells.map((c) => `<td>${c}</td>`).join('');
    return tr;
  }

  it.each([
    ['1.234.567', 1234567], ['1.234,56', 1234.56], ['$1,234.50', 1234.5], ['1,5', 1.5], ['1,234', 1234],
    ['1.5', 1.5], ['45 %', 45], ['-3', -3], ['1.234,56 €', 1234.56], ['12', 12],
  ])('reads %s as the number %s', (text, value) => {
    expect(cellVal(row(text), 0)).toBe(value);
  });

  it('reads DD/MM/YYYY and YYYY-MM-DD dates', () => {
    expect(cellVal(row('15/03/2025'), 0)).toBe(new Date(2025, 2, 15).getTime());
    expect(cellVal(row('2025-03-15'), 0)).toBe(new Date(2025, 2, 15).getTime());
  });

  it('keeps text with digits as text', () => {
    expect(cellVal(row('Pedido A-12'), 0)).toBe('pedido a-12');
  });

  it('sorts numbers, dates and text in the right order', () => {
    const table = document.createElement('table');
    table.innerHTML = '<thead><tr><th class="dg-sortable">N</th><th class="dg-sortable">F</th><th class="dg-sortable">T</th></tr></thead><tbody>' +
      '<tr><td>1.234.567</td><td>02/01/2025</td><td>A-12</td></tr>' +
      '<tr><td>99</td><td>15/12/2024</td><td>A-2</td></tr>' +
      '<tr><td>1.500,25</td><td>01/02/2025</td><td>A-100</td></tr></tbody>';
    document.body.appendChild(table);
    wireSortable(table);
    const ths = table.querySelectorAll('th');
    const col = (i) => [...table.querySelectorAll('tbody tr')].map((r) => r.children[i].textContent);
    ths[0].click();
    expect(col(0)).toEqual(['99', '1.500,25', '1.234.567']);
    ths[1].click();
    expect(col(1)).toEqual(['15/12/2024', '02/01/2025', '01/02/2025']);
    ths[2].click();
    expect(col(2)).toEqual(['A-2', 'A-12', 'A-100']);
    ths[2].click();
    expect(col(2)).toEqual(['A-100', 'A-12', 'A-2']);
  });

  it('honors data-sort', () => {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td data-sort="3">tres</td>';
    expect(cellVal(tr, 0)).toBe(3);
  });
});

function combobox(single = false) {
  document.body.innerHTML = `<div class="dg-combobox" ${single ? 'data-single' : ''}>
    <div class="dg-combobox-control"><input class="dg-combobox-input" aria-label="País"></div>
    <div class="dg-combobox-dropdown" hidden><div class="dg-combobox-list">
      <div class="dg-combobox-option" data-value="mx"><span class="dg-combobox-label">México</span></div>
      <div class="dg-combobox-option" data-value="co"><span class="dg-combobox-label">Colombia</span></div>
    </div></div></div>`;
  const el = document.querySelector('.dg-combobox');
  wireCombobox(el);
  return { el, input: el.querySelector('input'), list: el.querySelector('.dg-combobox-list') };
}

describe('combobox', () => {
  it('exposes the combobox pattern', () => {
    const { input, list } = combobox();
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-controls')).toBe(list.id);
    expect(list.getAttribute('role')).toBe('listbox');
    expect(list.getAttribute('aria-multiselectable')).toBe('true');
    list.querySelectorAll('.dg-combobox-option').forEach((o) => {
      expect(o.getAttribute('role')).toBe('option');
      expect(o.getAttribute('aria-selected')).toBe('false');
    });
  });

  it('works with the keyboard and keeps focus after choosing', () => {
    const { el, input } = combobox(true);
    input.focus();
    key(input, 'ArrowDown');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    const first = el.querySelector('.dg-combobox-option');
    expect(input.getAttribute('aria-activedescendant')).toBe(first.id);
    key(input, 'Enter');
    expect(first.getAttribute('aria-selected')).toBe('true');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(input);
  });

  it('closes with Escape without letting it reach a modal', () => {
    const { el, input } = combobox();
    const outer = vi.fn();
    input.focus();
    key(input, 'ArrowDown');
    document.addEventListener('keydown', outer);
    key(input, 'Escape');
    expect(el.classList.contains('is-open')).toBe(false);
    expect(outer).not.toHaveBeenCalled();
    // Closed: Escape goes on as usual.
    key(input, 'Escape');
    expect(outer).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', outer);
  });

  it('does not close when clicking into the search box of an open list', () => {
    const { el, input } = combobox();
    input.click();
    expect(el.classList.contains('is-open')).toBe(true);
    input.click();
    expect(el.classList.contains('is-open')).toBe(true);
  });

  it('removes a tag with the keyboard', () => {
    const { el, input } = combobox();
    input.click();
    el.querySelector('.dg-combobox-option').click();
    const remove = el.querySelector('.dg-combobox-tag-remove');
    expect(remove.getAttribute('tabindex')).toBe('0');
    key(remove, 'Enter');
    expect(el.querySelector('.dg-combobox-tag')).toBeNull();
  });
});

describe('date picker', () => {
  function picker(attrs = {}) {
    const form = document.createElement('form');
    const input = document.createElement('input');
    input.className = 'dg-input dg-datepicker';
    Object.entries(attrs).forEach(([k, v]) => input.setAttribute(k, v));
    form.appendChild(input);
    document.body.appendChild(form);
    wireDatePicker(input);
    const cal = document.body.querySelector('.dg-cal:last-of-type');
    return { form, input, cal };
  }

  it('stays readonly when not required (as before)', () => {
    const { input } = picker();
    expect(input.readOnly).toBe(true);
  });

  it('keeps "required" working: the empty field blocks the form', () => {
    const { form, input } = picker({ required: '' });
    expect(input.readOnly).toBe(false);
    expect(input.getAttribute('inputmode')).toBe('none');
    expect(form.checkValidity()).toBe(false);
    expect(key(input, 'a').defaultPrevented).toBe(true);
  });

  it('opens from the keyboard and moves focus into the calendar', () => {
    const { input, cal } = picker({ value: '15/03/2026' });
    input.focus();
    key(input, 'Enter');
    expect(cal.hidden).toBe(false);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement.dataset.date).toBe('2026/3/15');
  });

  it('moves between days with the arrows and picks with Enter', () => {
    const { input, cal } = picker({ value: '31/03/2026' });
    const changed = vi.fn();
    input.addEventListener('change', changed);
    input.focus();
    key(input, 'Enter');
    key(document.activeElement, 'ArrowRight'); // into April
    expect(document.activeElement.dataset.date).toBe('2026/4/1');
    key(document.activeElement, 'ArrowDown');
    expect(document.activeElement.dataset.date).toBe('2026/4/8');
    key(document.activeElement, 'Enter');
    expect(input.value).toBe('08/04/2026');
    expect(changed).toHaveBeenCalled();
    expect(cal.hidden).toBe(true);
    expect(document.activeElement).toBe(input);
  });

  it('closes with Escape inside the calendar without reaching a modal', () => {
    const { input, cal } = picker();
    const outer = vi.fn();
    input.focus();
    key(input, 'Enter');
    document.addEventListener('keydown', outer);
    key(document.activeElement, 'Escape');
    expect(cal.hidden).toBe(true);
    expect(document.activeElement).toBe(input);
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener('keydown', outer);
  });

  it('has no duplicate ids with several time pickers', () => {
    picker({ 'data-time': '' });
    picker({ 'data-time': '' });
    document.querySelectorAll('.dg-datepicker').forEach((i) => i.click());
    expect(document.querySelectorAll('#dgCalH, #dgCalM').length).toBe(0);
    expect(document.querySelectorAll('[data-dg-cal-h]').length).toBe(2);
  });

  it('makes navigation reachable by keyboard', () => {
    const { input, cal } = picker();
    input.click();
    cal.querySelectorAll('[data-ca]').forEach((n) => {
      expect(n.getAttribute('role')).toBe('button');
      expect(n.getAttribute('tabindex')).toBe('0');
    });
  });

  it('speaks Spanish by default, as before', () => {
    const { input, cal } = picker({ value: '15/03/2026' });
    input.click();
    expect(cal.getAttribute('aria-label')).toBe('Selector de fecha');
    expect(cal.querySelector('[data-date="2026/3/15"]').getAttribute('aria-label')).toBe('15 de marzo de 2026');
    expect(cal.querySelector('.dg-cal-title').textContent).toBe('Marzo 2026');
    expect(cal.querySelector('.dg-cal-weekday').textContent).toBe('Lu');
  });

  it('follows the language of the page or data-lang', () => {
    const wrap = document.createElement('div');
    wrap.setAttribute('lang', 'en-US');
    document.body.appendChild(wrap);
    const inWrap = (attrs) => {
      const input = document.createElement('input');
      input.className = 'dg-input dg-datepicker';
      Object.entries(attrs).forEach(([k, v]) => input.setAttribute(k, v));
      wrap.appendChild(input);
      wireDatePicker(input);
      input.click();
      return document.body.querySelector('.dg-cal:last-of-type');
    };
    const cal = inWrap({ value: '15/03/2026 10:00', 'data-time': '' });
    expect(cal.getAttribute('aria-label')).toBe('Date picker');
    expect(cal.querySelector('[data-ca="prev"]').getAttribute('aria-label')).toBe('Previous month');
    expect(cal.querySelector('[data-date="2026/3/15"]').getAttribute('aria-label')).toBe('March 15, 2026');
    expect(cal.querySelector('.dg-cal-title').textContent).toBe('March 2026');
    expect(cal.querySelector('.dg-cal-weekday').textContent).toBe('Mo');
    expect(cal.querySelector('[data-ca="apply"]').textContent).toBe('Apply');

    // data-lang on the input wins over the page language.
    expect(inWrap({ 'data-lang': 'es' }).getAttribute('aria-label')).toBe('Selector de fecha');
  });

  it('takes texts for other languages from setDatepickerText', () => {
    setDatepickerText('fr', { date: 'Sélecteur de date', prevMonth: 'Mois "précédent"' });
    const { input, cal } = picker({ 'data-lang': 'fr', value: '15/03/2026' });
    input.click();
    expect(cal.getAttribute('aria-label')).toBe('Sélecteur de date');
    expect(cal.querySelector('[data-ca="prev"]').getAttribute('aria-label')).toBe('Mois "précédent"');
    expect(cal.querySelector('[data-ca="next"]').getAttribute('aria-label')).toBe('Next month');
    expect(cal.querySelector('.dg-cal-title').textContent).toBe('Mars 2026');
  });
});

describe('dropzone', () => {
  function zone(inner = '<input type="file" multiple hidden>') {
    document.body.innerHTML = `<form><label class="dg-dropzone" data-accept=".pdf">${inner}</label></form>`;
    const el = document.querySelector('.dg-dropzone');
    wireDropzone(el);
    return el;
  }

  it('is reachable by keyboard and opens the picker', () => {
    const el = zone();
    const input = el.querySelector('input');
    const click = vi.spyOn(input, 'click');
    expect(el.tabIndex).toBe(0);
    key(el, 'Enter');
    expect(click).toHaveBeenCalled();
  });

  it('removes a file with the keyboard', () => {
    const el = zone();
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    drop.dataTransfer = { files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] };
    el.dispatchEvent(drop);
    const remove = document.querySelector('.dg-file-remove');
    key(remove, 'Enter');
    expect(document.querySelector('.dg-file-item')).toBeNull();
  });

  it('escapes the file extension', () => {
    const el = zone();
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    drop.dataTransfer = { files: [new File(['x'], 'x.<svg', { type: '' })] };
    el.dataset.accept = '';
    el.dispatchEvent(drop);
    expect(document.querySelector('.dg-file-icon svg')).toBeNull();
  });

  it('lets a real upload replace the demo progress', () => {
    const el = zone();
    let api;
    el.addEventListener('dg:file-added', (e) => { e.preventDefault(); api = e.detail; });
    const done = vi.fn();
    el.addEventListener('dg:file-done', done);
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    drop.dataTransfer = { files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] };
    el.dispatchEvent(drop);
    api.progress(40);
    expect(api.item.querySelector('.dg-file-progress-bar').style.width).toBe('40%');
    api.done();
    expect(api.item.classList.contains('is-done')).toBe(true);
    expect(done).toHaveBeenCalledTimes(1);
  });
});
