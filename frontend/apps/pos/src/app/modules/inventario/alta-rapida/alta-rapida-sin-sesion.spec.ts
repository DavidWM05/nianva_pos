import { TestBed } from '@angular/core/testing';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { AltaRapidaProductoApiService } from '@nianva/domain-inventario';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_UNIDAD_MEDIDA } from '../../../core/buscadores-entidad.tokens';
import { AltaRapidaProductoComponent } from './alta-rapida-producto.component';

// D5: el modal de alta rápida está montado en la raíz, también en la pantalla de login. Sin sesión
// no debe pedir /configuracion/publica (respondería 401 y rompe el e2e de auth).

describe('AltaRapidaProductoComponent sin sesión', () => {
  it('montado en la raíz no pide la configuración pública', async () => {
    const publica = vi.fn(() => of({ codigo_barras_automatico: false }));
    const buscar = vi.fn(() => of([]));
    TestBed.configureTestingModule({
      imports: [AltaRapidaProductoComponent],
      providers: [
        { provide: ConfiguracionService, useValue: { publica } },
        { provide: AltaRapidaProductoApiService, useValue: { crear: vi.fn() } },
        { provide: BUSCADOR_UNIDAD_MEDIDA, useValue: { buscar, obtener: () => of(null) } },
      ],
    });

    const fixture = TestBed.createComponent(AltaRapidaProductoComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(publica).not.toHaveBeenCalled();
    expect(buscar).not.toHaveBeenCalled();
  });
});
