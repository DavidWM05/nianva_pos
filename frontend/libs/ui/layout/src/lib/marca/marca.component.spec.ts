import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { LOGO_MARCA, MarcaComponent } from './marca.component';

describe('MarcaComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MarcaComponent] });
  });

  function crear() {
    const fixture = TestBed.createComponent(MarcaComponent);
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('muestra el logo y el nombre por defecto', () => {
    const { el } = crear();
    const img = el.querySelector<HTMLImageElement>('img');

    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('src')).toBe('/assets/marca/logo-n.webp');
    expect(el.textContent).toContain('Nianva POS');
  });

  it('con nombre, el logo es decorativo', () => {
    const { el } = crear();

    expect(el.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('sin nombre deja solo el logo con el texto alternativo de la marca', () => {
    const { fixture, el } = crear();
    fixture.componentRef.setInput('nombreVisible', false);
    fixture.detectChanges();

    expect(el.textContent).not.toContain('Nianva POS');
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('Nianva POS');
  });

  it('usa 28 px para sm y 56 px para md', () => {
    const { fixture, el } = crear();
    const img = el.querySelector<HTMLImageElement>('img');
    expect(img?.getAttribute('width')).toBe('28');
    expect(img?.getAttribute('height')).toBe('28');

    fixture.componentRef.setInput('tamano', 'md');
    fixture.detectChanges();
    expect(img?.getAttribute('width')).toBe('56');
    expect(img?.getAttribute('height')).toBe('56');
  });

  it('acepta un logo por el token de inyección', () => {
    TestBed.overrideProvider(LOGO_MARCA, { useValue: '/otro-logo.webp' });
    const { el } = crear();

    expect(el.querySelector('img')?.getAttribute('src')).toBe('/otro-logo.webp');
  });
});
