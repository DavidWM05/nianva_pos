import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ConfiguracionTenant } from '@nianva/domain-configuracion';
import { VentaService } from '@nianva/domain-tpv';
import { SesionActualService } from '@nianva/domain-sesion';
import { DynamicFormComponent } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { ConfiguracionFormComponent } from './configuracion-form.component';

// D5 (D20): etiquetas de báscula en la configuración del negocio. Se mandan juntas solo si se
// tocaron, para que el servidor valide el rango completo.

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
  const el = fixture.nativeElement as HTMLElement;
  const campo = <T extends HTMLElement>(nombre: string) => {
    const encontrado = el.querySelector<T>(`[name="${nombre}"]`);
    if (!encontrado) throw new Error('Sin campo ' + nombre);
    return encontrado;
  };

  return { fixture, campo, enviar: () => formulario.onSubmit(), emitido: () => emitido };
}

describe('ConfiguracionFormComponent · peso variable', () => {
  it('precarga lo guardado y no lo manda si no cambió', async () => {
    const { campo, enviar, emitido } = await crear({
      peso_variable_activo: true, peso_variable_prefijo_desde: 21, peso_variable_prefijo_hasta: 23, peso_variable_digitos_plu: 4, peso_variable_valor: 'importe',
    });

    expect(campo<HTMLInputElement>('peso_variable_activo').checked).toBe(true);
    expect(campo<HTMLInputElement>('peso_variable_prefijo_desde').value).toBe('21');
    expect(campo<HTMLInputElement>('peso_variable_prefijo_hasta').value).toBe('23');
    expect(campo<HTMLSelectElement>('peso_variable_digitos_plu').value).toBe('4');
    expect(campo<HTMLSelectElement>('peso_variable_valor').value).toBe('importe');
    enviar();
    expect(emitido()).not.toHaveProperty('peso_variable_activo');
  });

  it('al encenderlo manda los cinco campos', async () => {
    const { fixture, campo, enviar, emitido } = await crear({
      peso_variable_activo: false, peso_variable_prefijo_desde: 20, peso_variable_prefijo_hasta: 29, peso_variable_digitos_plu: 5, peso_variable_valor: 'peso',
    });

    campo<HTMLInputElement>('peso_variable_activo').click();
    fixture.detectChanges();
    enviar();

    expect(emitido()).toMatchObject({
      peso_variable_activo: true, peso_variable_prefijo_desde: 20, peso_variable_prefijo_hasta: 29, peso_variable_digitos_plu: '5', peso_variable_valor: 'peso',
    });
  });

  it('no guarda un rango invertido', async () => {
    const { fixture, campo, enviar, emitido } = await crear({
      peso_variable_activo: true, peso_variable_prefijo_desde: 20, peso_variable_prefijo_hasta: 29, peso_variable_digitos_plu: 5, peso_variable_valor: 'peso',
    });
    const hasta = campo<HTMLInputElement>('peso_variable_prefijo_hasta');

    hasta.value = '19';
    hasta.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    enviar();

    expect(emitido()).toBeUndefined();
  });
});
