import { ApplicationRef, Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EditDialog } from './edit-dialog';

describe('EditDialog', () => {
  let injector: Injector;
  const dialog = () => document.querySelector('app-edit-dialog') as HTMLElement | null;
  const render = () => TestBed.inject(ApplicationRef).tick();

  beforeEach(() => {
    TestBed.configureTestingModule({});
    injector = TestBed.inject(Injector);
  });

  afterEach(() => dialog()?.remove());

  it('shows the heading, label and initial values', () => {
    void EditDialog.open(injector, {
      heading: 'Editar award', nameLabel: 'Título', name: 'Prêmio', description: 'Desc',
    });
    render();
    expect(dialog()!.querySelector('h2')!.textContent).toBe('Editar award');
    expect(dialog()!.querySelector('label[for="edit-dialog-name"]')!.textContent).toBe('Título');
    expect(dialog()!.querySelector<HTMLInputElement>('#edit-dialog-name')!.value).toBe('Prêmio');
    expect(dialog()!.querySelector<HTMLTextAreaElement>('#edit-dialog-description')!.value).toBe('Desc');
  });

  it('defaults the label to "Nome" and a missing description to empty', () => {
    void EditDialog.open(injector, { heading: 'Editar indicado', name: 'Ana', description: null });
    render();
    expect(dialog()!.querySelector('label[for="edit-dialog-name"]')!.textContent).toBe('Nome');
    expect(dialog()!.querySelector<HTMLTextAreaElement>('#edit-dialog-description')!.value).toBe('');
  });

  it('resolves trimmed values on save and removes itself', async () => {
    const result = EditDialog.open(injector, { heading: 'Editar indicado', name: 'Ana' });
    render();
    const name = dialog()!.querySelector<HTMLInputElement>('#edit-dialog-name')!;
    name.value = '  Bia  ';
    name.dispatchEvent(new Event('input'));
    const description = dialog()!.querySelector<HTMLTextAreaElement>('#edit-dialog-description')!;
    description.value = ' nova ';
    description.dispatchEvent(new Event('input'));
    render();
    dialog()!.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await expect(result).resolves.toEqual({ name: 'Bia', description: 'nova' });
    expect(dialog()).toBeNull();
  });

  it('disables Salvar while the name is blank', () => {
    void EditDialog.open(injector, { heading: 'Editar categoria', name: '' });
    render();
    expect(dialog()!.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
  });

  it('resolves null on Cancelar', async () => {
    const result = EditDialog.open(injector, { heading: 'Editar categoria', name: 'X' });
    render();
    dialog()!.querySelector<HTMLButtonElement>('button[type="button"]')!.click();
    await expect(result).resolves.toBeNull();
    expect(dialog()).toBeNull();
  });
});
