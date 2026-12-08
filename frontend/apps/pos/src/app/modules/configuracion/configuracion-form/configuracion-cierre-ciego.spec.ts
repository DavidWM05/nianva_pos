import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ConfiguracionTenant } from '@nianva/domain-configuracion';
import { SesionActualService } from '@nianva/domain-sesion';
import { VentaService } from '@nianva/domain-tpv';
import { DynamicFormComponent } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { ConfiguracionFormComponent } from './configuracion-form.component';

// D25: el negocio decide si el cajero cierra sin ver el esperado. Solo se manda si se tocó.

const base: ConfiguracionTenant = {
  moneda: '$', mensaje_ticket: null, logo_url: null, mostrar_rfc: false, mostrar_telefono: false, mostrar_correo: false,
  backup_auto: false, backup_frecuencia: 'semanal', backup_ultimo: null, codigo_barras_automatico: false,
};

async function crear(inicial: Partial<ConfiguracionTenant>) {
  await TestBed.configureTestingModule({
    imports: [ConfiguracionFormComponent],
    providers: [
      provideAnimationsAsync(),
      { provide: VentaService, useValue: { resolverCodigo: () => of(null) } },
      { provide: SesionActualService, useValue: { visible: () => true } },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(ConfiguracionFormComponent);
  fixture.componentInstance.valorInicial = { ...base, ...inicial };
  fixture.componentInstance.ngOnChanges();
  fixture.detectChanges();
  let emitido: Record<string, unknown> | undefined;
  fixture.componentInstance.guardar.subscribe((valor) => (emitido = valor as Record<string, unknown>));
  const formulario: DynamicFormComponent = fixture.debugElement.query(By.directive(DynamicFormComponent)).componentInstance;
  const casilla = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('[name="cierre_ciego"]');
  if (!casilla) throw new Error('Sin la casilla de cierre ciego');

  return { fixture, casilla, enviar: () => formulario.onSubmit(), emitido: () => emitido };
}

describe('ConfiguracionFormComponent · cierre ciego (D25)', () => {
  it('precarga lo guardado y no lo manda si no cambió', async () => {
    const { casilla, enviar, emitido } = await crear({ cierre_ciego: true });

    expect(casilla.checked).toBe(true);
    enviar();
    expect(emitido()).not.toHaveProperty('cierre_ciego');
  });

  it('al encenderlo lo manda', async () => {
    const { fixture, casilla, enviar, emitido } = await crear({ cierre_ciego: false });

    casilla.click();
    fixture.detectChanges();
    enviar();

    expect(emitido()).toMatchObject({ cierre_ciego: true });
  });
});
