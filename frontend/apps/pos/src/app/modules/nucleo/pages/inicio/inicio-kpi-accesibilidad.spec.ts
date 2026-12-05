import { createRequire } from 'node:module';
import { TestBed } from '@angular/core/testing';
import { KpiComponent } from '@nianva/ui-feedback';
import { describe, expect, it } from 'vitest';

describe('accesibilidad del indicador de Inicio con comparación y serie', () => {
  it('pasa axe con comparación y serie', async () => {
    TestBed.configureTestingModule({ imports: [KpiComponent] });
    const fixture = TestBed.createComponent(KpiComponent);
    fixture.componentRef.setInput('etiqueta', 'Ventas');
    fixture.componentRef.setInput('valor', 14);
    fixture.componentRef.setInput('formato', 'dinero');
    fixture.componentRef.setInput('comparacion', { variacion: -3, subirEsBueno: false, etiqueta: 'vs. 1–5 nov' });
    fixture.componentRef.setInput('serie', [14, 2.5, 30.25]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('svg[role="img"]')).not.toBeNull();

    const require = createRequire(import.meta.url);
    const axe: {
      run(nodo: Element, opciones: { rules: Record<string, { enabled: boolean }> }): Promise<{
        violations: { id: string }[];
      }>;
    } = createRequire(require.resolve('@axe-core/playwright'))('axe-core');
    const resultado = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map(({ id }) => id)).toEqual([]);
  });
});
