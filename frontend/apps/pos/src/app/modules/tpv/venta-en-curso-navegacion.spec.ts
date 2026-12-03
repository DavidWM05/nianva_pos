import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { VentaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AuthStateService } from '../../auth/auth-state.service';
import { BloqueoSesionService } from '../../auth/bloqueo-sesion.service';
import { VentaEnCursoService } from './venta-en-curso.service';

@Component({ standalone: true, imports: [RouterOutlet], template: '<router-outlet />' })
class HostRutas {}
@Component({ standalone: true, template: '<p>{{ venta.lineas().length }} lineas</p>' })
class PantallaVentaPrueba {
  protected readonly venta = TestBed.inject(VentaEnCursoService);
  constructor() {
    if (this.venta.lineas().length === 0) this.venta.agregarLinea({ variante_id: 5, cantidad: 2, etiqueta: 'Agua' });
  }
}

@Component({ standalone: true, template: '<p>Otra pantalla</p>' })
class OtraPantalla {}

describe('venta en curso al navegar', () => {
  it('sigue en memoria al salir de la venta y volver', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'venta', component: PantallaVentaPrueba },
          { path: 'otra', component: OtraPantalla },
        ]),
        { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })) } },
        { provide: AuthStateService, useValue: { usuario: () => ({ id: 1 }) } },
        { provide: BloqueoSesionService, useValue: { activa: () => false } },
      ],
    });

    const fixture = TestBed.createComponent(HostRutas);
    const router = TestBed.inject(Router);
    fixture.detectChanges();

    await router.navigateByUrl('/venta');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('1 lineas');

    await router.navigateByUrl('/otra');
    await router.navigateByUrl('/venta');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('1 lineas');
  });
});
