import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { init } from '../index.js';
import { dgAlert, dgConfirm, dgPrompt } from '../confirm.js';
import { openStack } from '../utils.js';

const tick = () => new Promise((r) => setTimeout(r, 0));
const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

function alertModal(id, { dismissible = false, prompt = false } = {}) {
  return `<div class="dg-modal-backdrop" id="${id}" data-dg-backdrop hidden>
    <div class="dg-modal dg-modal-sm" role="alertdialog" aria-modal="true" aria-labelledby="${id}-t"${dismissible ? ' data-dg-dismissible' : ''}>
      <div class="dg-modal-body">
        <h3 class="dg-modal-title" id="${id}-t">Título</h3>
        ${prompt ? '<input class="dg-input" value="Inicial" aria-label="Nombre">' : ''}
        <p class="dg-confirm-error" data-dg-error hidden></p>
      </div>
      <div class="dg-modal-footer">
        <button class="dg-btn dg-btn-cancel" data-dg-close>Cancelar</button>
        <button class="dg-btn dg-btn-primary" data-dg-confirm>Aceptar</button>
      </div>
    </div>
  </div>`;
}

beforeAll(() => init(document));
beforeEach(() => {
  // Close anything a previous test left open, then start from a clean page.
  while (openStack.length) openStack.pop();
  document.body.innerHTML = '';
});

describe('alerts written in the HTML', () => {
  it('dgConfirm resolves true with [data-dg-confirm] and closes the modal', async () => {
    document.body.innerHTML = alertModal('borrar');
    const answer = dgConfirm('#borrar');
    const overlay = document.getElementById('borrar');
    expect(overlay.hidden).toBe(false);
    overlay.querySelector('[data-dg-confirm]').click();
    await expect(answer).resolves.toBe(true);
    expect(overlay.getAttribute('aria-hidden')).toBe('true');
  });

  it('dgConfirm resolves false with [data-dg-close]', async () => {
    document.body.innerHTML = alertModal('borrar');
    const answer = dgConfirm('#borrar');
    document.querySelector('[data-dg-close]').click();
    await expect(answer).resolves.toBe(false);
  });

  it('does not close on an outside click or Escape', async () => {
    document.body.innerHTML = alertModal('borrar');
    const settled = vi.fn();
    dgConfirm('#borrar').then(settled);
    const overlay = document.getElementById('borrar');
    overlay.click(); // the backdrop itself: an outside click
    key(document.activeElement || document.body, 'Escape');
    await tick();
    expect(overlay.getAttribute('aria-hidden')).toBe('false');
    expect(settled).not.toHaveBeenCalled();
    overlay.querySelector('[data-dg-confirm]').click();
    await tick();
    expect(settled).toHaveBeenCalledWith(true);
  });

  it('closes on Escape with data-dg-dismissible, answered as cancelled', async () => {
    document.body.innerHTML = alertModal('aviso', { dismissible: true });
    const answer = dgConfirm('#aviso');
    key(document.body, 'Escape');
    await expect(answer).resolves.toBe(false);
  });

  it('keeps a modal opened with data-dg-open fixed too', async () => {
    document.body.innerHTML = '<button data-dg-open="#borrar">Abrir</button>' + alertModal('borrar');
    document.querySelector('[data-dg-open]').click();
    const overlay = document.getElementById('borrar');
    expect(overlay.getAttribute('aria-hidden')).toBe('false');
    overlay.click();
    key(document.body, 'Escape');
    expect(overlay.getAttribute('aria-hidden')).toBe('false');
  });

  it('dgPrompt returns the field value, or null when cancelled', async () => {
    document.body.innerHTML = alertModal('nombre', { prompt: true });
    const input = document.querySelector('#nombre input');
    let answer = dgPrompt('#nombre', { value: 'Proyectos 2026' });
    expect(input.value).toBe('Proyectos 2026');
    expect(document.activeElement).toBe(input);
    input.value = 'Fotos';
    document.querySelector('#nombre [data-dg-confirm]').click();
    await expect(answer).resolves.toBe('Fotos');

    answer = dgPrompt('#nombre');
    expect(input.value).toBe('Inicial'); // back to the value written in the HTML
    document.querySelector('#nombre [data-dg-close]').click();
    await expect(answer).resolves.toBe(null);
  });

  it('shows a preConfirm error inside the modal and lets the user retry', async () => {
    document.body.innerHTML = alertModal('publicar');
    let tries = 0;
    const answer = dgConfirm('#publicar', {
      preConfirm: () => { tries++; if (tries === 1) throw new Error('Sin conexión'); },
    });
    const confirm = document.querySelector('[data-dg-confirm]');
    const error = document.querySelector('[data-dg-error]');
    confirm.click();
    await tick(); await tick();
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe('Sin conexión');
    expect(confirm.disabled).toBe(false);
    expect(document.getElementById('publicar').getAttribute('aria-hidden')).toBe('false');
    confirm.click();
    await expect(answer).resolves.toBe(true);
  });

  it('dgAlert resolves when closed and rejects for a missing modal', async () => {
    document.body.innerHTML = alertModal('listo');
    const answer = dgAlert('#listo');
    document.querySelector('[data-dg-confirm]').click();
    await expect(answer).resolves.toBe(undefined);
    await expect(dgAlert('#no-existe')).rejects.toThrow('no modal matches #no-existe');
  });
});

describe('alerts built from an options object (deprecated)', () => {
  it('still work, warn once, and do not close on an outside click', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const settled = vi.fn();
    dgConfirm({ title: '¿Eliminar?' }).then(settled);
    expect(warn).toHaveBeenCalledTimes(1);
    const overlay = document.querySelector('.dg-modal-backdrop');
    overlay.click();
    key(document.body, 'Escape');
    await tick();
    expect(settled).not.toHaveBeenCalled();
    overlay.querySelector('[data-dgc-confirm]').click();
    await tick();
    expect(settled).toHaveBeenCalledWith(true);
    warn.mockRestore();
  });

  it('close on Escape with dismissible: true', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const answer = dgConfirm({ title: '¿Seguir?', dismissible: true });
    key(document.body, 'Escape');
    await expect(answer).resolves.toBe(false);
    warn.mockRestore();
  });
});
