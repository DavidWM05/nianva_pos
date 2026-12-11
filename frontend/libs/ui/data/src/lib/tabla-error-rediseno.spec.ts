import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { beforeEach, describe, expect, it } from 'vitest';

import { ColumnaListado, MetaListado } from './listado.types';
import { TablaComponent } from './tabla.component';

interface Fila { id: number; nombre: string }

const columnas: ColumnaListado<Fila>[] = [{ tipo: 'principal', campo: 'nombre', encabezado: 'Nombre' }];
const meta: MetaListado = { total: 1, page: 1, rows: 25, filtros_aplicados: {}, permisos: {} };

describe('TablaComponent error', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TablaComponent], providers: [provideAnimationsAsync()] }).compileComponents();
  });

  it('muestra el mensaje y Reintentar emite reintentar', () => {
    const fixture = TestBed.createComponent(TablaComponent<Fila>);
    fixture.componentRef.setInput('columnas', columnas);
    fixture.componentRef.setInput('filas', [{ id: 1, nombre: 'Playera' }]);
    fixture.componentRef.setInput('meta', meta);
    fixture.componentRef.setInput('error', 'No se pudo cargar. Codigo de soporte: abc123');
    let reintentos = 0;
    fixture.componentInstance.reintentar.subscribe(() => reintentos++);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Codigo de soporte: abc123');
    const boton = (fixture.nativeElement as HTMLElement).querySelector('ui-alert button') as HTMLButtonElement;
    boton.click();
    expect(reintentos).toBe(1);
  });

  it('sin error muestra la tabla', () => {
    const fixture = TestBed.createComponent(TablaComponent<Fila>);
    fixture.componentRef.setInput('columnas', columnas);
    fixture.componentRef.setInput('filas', [{ id: 1, nombre: 'Playera' }]);
    fixture.componentRef.setInput('meta', meta);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('table')).not.toBeNull();
  });
});
