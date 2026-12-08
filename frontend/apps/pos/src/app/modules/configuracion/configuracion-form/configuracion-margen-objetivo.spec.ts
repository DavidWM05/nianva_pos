import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ConfiguracionTenant } from '@nianva/domain-configuracion';
import { DynamicFormComponent } from '@nianva/ui-shared';
import { describe, expect, it } from 'vitest';

import { ConfiguracionFormComponent } from './configuracion-form.component';

// D18: margen objetivo del negocio para el precio sugerido. Vacío = apagado; menor que 100 %.

const base: ConfiguracionTenant = {
  moneda: '$', mensaje_ticket: null, logo_url: null, mostrar_rfc: false, mostrar_telefono: false, mostrar_correo: false,
  backup_auto: false, backup_frecuencia: 'semanal', backup_ultimo: null, codigo_barras_automatico: false,
};

async function crear(margen: string | null) {
  await TestBed.configureTestingModule({ imports: [ConfiguracionFormComponent], providers: [provideAnimationsAsync()] }).compileComponents();
  const fixture = TestBed.createComponent(ConfiguracionFormComponent);
  fixture.componentInstance.valorInicial = { ...base, margen_objetivo: margen };
  fixture.componentInstance.ngOnChanges();
  fixture.detectChanges();
  let emitido: Record<string, unknown> | undefined;
  fixture.componentInstance.guardar.subscribe((valor) => (emitido = valor as Record<string, unknown>));
  const formulario: DynamicFormComponent = fixture.debugElement.query(By.directive(DynamicFormComponent)).componentInstance;
  const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[name="margen_objetivo"]');
  if (!campo) throw new Error('Sin margen objetivo');
  const escribir = (valor: string) => {
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  };

  return { campo, escribir, enviar: () => formulario.onSubmit(), emitido: () => emitido };
}

describe('ConfiguracionFormComponent · margen objetivo', () => {
  it('precarga el margen vigente y no lo manda si no cambió', async () => {
    const { campo, enviar, emitido } = await crear('35.00');

    expect(campo.value).toBe('35');
    enviar();
    expect(emitido()).not.toHaveProperty('margen_objetivo');
  });

  it('guarda el margen editado y lo apaga al vaciarlo', async () => {
    const { escribir, enviar, emitido } = await crear(null);

    escribir('40.5');
    enviar();
    expect(emitido()).toMatchObject({ margen_objetivo: 40.5 });

    escribir('');
    enviar();
    expect(emitido()).toMatchObject({ margen_objetivo: null });
  });

  it('no guarda un margen de 100 % o más', async () => {
    const { escribir, enviar, emitido } = await crear(null);

    escribir('100');
    enviar();
    expect(emitido()).toBeUndefined();
  });
});
