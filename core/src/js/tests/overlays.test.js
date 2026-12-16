import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { wireGallery, wireNavToggle, wireTableEditable } from '../extras.js';
import { wirePopover, closeAllPopovers } from '../popover.js';
import { wireTooltip } from '../tooltip.js';
import { wireCarousel } from '../carousel.js';
import { wireProgressBars } from '../progress.js';
import { openOverlay, closeOverlay } from '../overlays.js';
import { openStack } from '../utils.js';

beforeAll(() => {
  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
});

afterEach(() => {
  document.body.replaceChildren();
  openStack.length = 0;
  document.body.removeAttribute('style');
});

function key(el, k) {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
}

describe('editable table', () => {
  function table() {
    document.body.innerHTML = '<table class="dg-table-editable"><tbody><tr><td class="is-editable"><span class="dg-badge">Activo</span></td></tr></tbody></table>';
    const t = document.querySelector('table');
    wireTableEditable(t);
    return { t, td: t.querySelector('td') };
  }

  it('restores the original markup on cancel', () => {
    const { td } = table();
    const html = td.innerHTML;
    td.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(td.querySelector('.dg-td-edit')).toBeTruthy();
    td.querySelector('.dg-td-cancel').click();
    expect(td.innerHTML).toBe(html);
  });

  it('keeps the markup when saving the same text', () => {
    const { td } = table();
    const html = td.innerHTML;
    td.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    td.querySelector('.dg-td-save').click();
    expect(td.innerHTML).toBe(html);
  });

  it('saves new text and fires dg:cell-saved', () => {
    const { t, td } = table();
    const saved = vi.fn();
    t.addEventListener('dg:cell-saved', saved);
    td.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    td.querySelector('.dg-td-edit').value = 'Inactivo';
    key(td.querySelector('.dg-td-edit'), 'Enter');
    expect(td.textContent).toBe('Inactivo');
    expect(saved.mock.calls[0][0].detail).toMatchObject({ value: 'Inactivo', original: 'Activo' });
  });

  it('starts editing from the keyboard and keeps Escape inside the cell', () => {
    const { td } = table();
    const outer = vi.fn();
    expect(td.tabIndex).toBe(0);
    td.focus();
    key(td, 'F2');
    const input = td.querySelector('.dg-td-edit');
    expect(input).toBeTruthy();
    document.addEventListener('keydown', outer);
    key(input, 'Escape');
    expect(td.querySelector('.dg-td-edit')).toBeNull();
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener('keydown', outer);
  });
});

describe('nav toggle', () => {
  it('starts from the state written in the markup', () => {
    document.body.innerHTML = '<button class="dg-nav-item-toggle is-expanded">A</button><div class="dg-nav-sub is-open"></div>' +
      '<button class="dg-nav-item-toggle">B</button><div class="dg-nav-sub"></div>';
    const [a, b] = document.querySelectorAll('.dg-nav-item-toggle');
    wireNavToggle(a); wireNavToggle(b);
    expect(a.getAttribute('aria-expanded')).toBe('true');
    expect(b.getAttribute('aria-expanded')).toBe('false');
    a.click();
    expect(a.getAttribute('aria-expanded')).toBe('false');
  });
});

const VIEWER = '<div class="dg-lightbox-backdrop" id="visor" role="dialog" aria-modal="true" aria-label="Visor" hidden>' +
  '<button type="button" class="dg-lightbox-close" aria-label="Cerrar">x</button>' +
  '<button type="button" class="dg-lightbox-nav is-prev" aria-label="Anterior">&lt;</button>' +
  '<img class="dg-lightbox-img" alt="">' +
  '<button type="button" class="dg-lightbox-nav is-next" aria-label="Siguiente">&gt;</button>' +
  '<div class="dg-lightbox-caption"></div></div>';
const GALLERY = '<div class="dg-gallery"><div class="dg-gallery-item"><img src="a.jpg" alt="Uno"></div><div class="dg-gallery-item"><img src="b.jpg" alt="Dos"></div></div>';

describe('lightbox', () => {
  it('uses the viewer written in the page, shared by every gallery', () => {
    document.body.innerHTML = GALLERY + GALLERY + VIEWER;
    const [g1, g2] = document.querySelectorAll('.dg-gallery');
    wireGallery(g1); wireGallery(g2);
    const viewer = document.getElementById('visor');
    g2.querySelectorAll('.dg-gallery-item')[1].click();
    expect(viewer.hidden).toBe(false);
    expect(viewer.querySelector('.dg-lightbox-caption').textContent).toBe('Dos');
    viewer.querySelector('.dg-lightbox-close').click();
    expect(viewer.hidden).toBe(true);
    expect(document.querySelectorAll('.dg-lightbox-backdrop').length).toBe(1);
  });

  it('still builds a viewer when the page has none, with a deprecation warning', () => {
    document.body.innerHTML = GALLERY;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    wireGallery(document.querySelector('.dg-gallery'));
    document.querySelector('.dg-gallery-item').click();
    const viewer = document.querySelector('.dg-lightbox-backdrop');
    expect(viewer.hidden).toBe(false);
    expect(warn).toHaveBeenCalled();
    viewer.querySelector('.dg-lightbox-close').click();
    expect(viewer.hidden).toBe(true);
    warn.mockRestore();
  });

  it('is keyboard usable, keeps Escape to itself and returns focus', () => {
    document.body.innerHTML = GALLERY + VIEWER;
    wireGallery(document.querySelector('.dg-gallery'));
    const item = document.querySelector('.dg-gallery-item');
    const backdrop = document.querySelector('.dg-lightbox-backdrop');
    const outer = vi.fn();
    expect(item.tabIndex).toBe(0);
    expect(item.getAttribute('aria-label')).toBe('Uno');
    item.focus();
    key(item, 'Enter');
    expect(backdrop.hidden).toBe(false);
    expect(document.activeElement).toBe(backdrop.querySelector('.dg-lightbox-close'));
    document.addEventListener('keydown', outer);
    key(document.activeElement, 'Escape');
    expect(backdrop.hidden).toBe(true);
    expect(document.activeElement).toBe(item);
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener('keydown', outer);
  });
});

describe('popover', () => {
  it('resets the other triggers when one opens, and closes on demand', () => {
    document.body.innerHTML = '<button data-dg-popover id="t1">1</button><div class="dg-popover"><a href="#">x</a></div>' +
      '<button data-dg-popover id="t2">2</button><div class="dg-popover"><a href="#">y</a></div>';
    const [t1, t2] = document.querySelectorAll('[data-dg-popover]');
    wirePopover(t1); wirePopover(t2);
    t1.click();
    expect(t1.getAttribute('aria-expanded')).toBe('true');
    t2.click();
    expect(t1.getAttribute('aria-expanded')).toBe('false');
    expect(t2.getAttribute('aria-expanded')).toBe('true');
    expect(closeAllPopovers()).toBe(t2);
    expect(t2.getAttribute('aria-expanded')).toBe('false');
    expect(closeAllPopovers()).toBe(null);
  });
});

describe('tooltip', () => {
  it('keeps an existing description and links the tooltip', () => {
    document.body.innerHTML = '<button data-tip="Más información" aria-describedby="hint">?</button><p id="hint">Ayuda</p>';
    const el = document.querySelector('button');
    wireTooltip(el);
    const ids = el.getAttribute('aria-describedby').split(' ');
    expect(ids[0]).toBe('hint');
    el.dispatchEvent(new Event('mouseenter'));
    const tip = document.getElementById(ids[1]);
    expect(tip.textContent).toBe('Más información');
    expect(tip.classList.contains('is-visible')).toBe(true);
    key(el, 'Escape');
    expect(tip.classList.contains('is-visible')).toBe(false);
  });

  it('does not describe an element with its own label again', () => {
    document.body.innerHTML = '<button aria-label="Cerrar" data-tip="Cerrar">x</button>';
    const el = document.querySelector('button');
    wireTooltip(el);
    expect(el.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('carousel', () => {
  it('syncs the dots of the focus variant and stays quiet on resize', () => {
    document.body.innerHTML = '<div class="dg-carousel dg-carousel-focus" data-dg-carousel><div class="dg-carousel-inner">' +
      '<div class="dg-carousel-item">1</div><div class="dg-carousel-item">2</div><div class="dg-carousel-item">3</div></div>' +
      '<button data-dg-carousel-go="0"></button><button data-dg-carousel-go="1"></button><button data-dg-carousel-go="2"></button>' +
      '<button class="dg-carousel-next"></button></div>';
    const el = document.querySelector('.dg-carousel');
    wireCarousel(el);
    const slide = vi.fn();
    el.addEventListener('dg:slide', slide);
    el.querySelector('.dg-carousel-next').click();
    const dots = el.querySelectorAll('[data-dg-carousel-go]');
    expect(dots[1].classList.contains('is-active')).toBe(true);
    expect(dots[1].getAttribute('aria-current')).toBe('true');
    expect(slide).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('resize'));
    expect(slide).toHaveBeenCalledTimes(1);
  });
});

describe('progress', () => {
  it('reads the value and does not replay on a second init', () => {
    window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
    document.body.innerHTML = '<div class="dg-progress"><div class="dg-progress-bar" style="width: 60%"></div></div>' +
      '<div class="dg-progress" data-value="25"><div class="dg-progress-bar dg-w-1-4"></div></div>';
    wireProgressBars(document);
    const [a, b] = document.querySelectorAll('.dg-progress');
    expect(a.getAttribute('aria-valuenow')).toBe('60');
    expect(b.getAttribute('aria-valuenow')).toBe('25');
    const bar = a.querySelector('.dg-progress-bar');
    bar.style.width = '60%'; // as after its animation
    wireProgressBars(document);
    expect(bar.style.width).toBe('60%');
    delete window.IntersectionObserver;
  });
});

describe('overlays', () => {
  it('restores the page\'s own body overflow', () => {
    document.body.style.overflow = 'clip';
    document.body.insertAdjacentHTML('beforeend', '<div class="dg-modal-backdrop" id="m" hidden><div class="dg-modal"><button>x</button></div></div>');
    const m = document.getElementById('m');
    openOverlay(m);
    expect(document.body.style.overflow).toBe('hidden');
    closeOverlay(m);
    expect(document.body.style.overflow).toBe('clip');
  });
});
