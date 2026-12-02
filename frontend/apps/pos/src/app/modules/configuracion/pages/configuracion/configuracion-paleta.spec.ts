import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ConfiguracionService, ConfiguracionTenant } from '@nianva/domain-configuracion';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { DynamicFormComponent } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { afterEach, expect, it } from 'vitest';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ConfiguracionFormComponent } from '../../configuracion-form/configuracion-form.component';
import { ConfiguracionComponent } from './configuracion.component';

const configuracion = {
  moneda: '$', mensaje_ticket: null, logo_url: null, mostrar_rfc: true,
  mostrar_telefono: true, mostrar_correo: true, backup_auto: false,
  backup_frecuencia: 'semanal', backup_ultimo: null, codigo_barras_automatico: false,
} satisfies ConfiguracionTenant;

afterEach(() => document.documentElement.removeAttribute('data-nv-paleta'));

it('envía la clave elegida en el selector de Empresa', async () => {
  await TestBed.configureTestingModule({
    imports: [ConfiguracionFormComponent],
    providers: proveedoresDePantalla(),
  }).compileComponents();
  const fixture = TestBed.createComponent(ConfiguracionFormComponent);
  fixture.componentRef.setInput('valorInicial', configuracion);
  fixture.detectChanges();
  const opcion = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[value="oceano"]');
  expect(opcion).not.toBeNull();
  opcion?.click();
  let payload: unknown;
  fixture.componentInstance.guardar.subscribe((datos) => { payload = datos; });
  fixture.debugElement.query(By.directive(DynamicFormComponent)).componentInstance.onSubmit();
  expect(payload).toMatchObject({ paleta: 'oceano' });
});

it('aplica en el documento la paleta devuelta al guardar Empresa', async () => {
  const prohibido = () => throwError(() => ({ status: 403 }));
  await TestBed.configureTestingModule({
    imports: [ConfiguracionComponent],
    providers: [
      ...proveedoresDePantalla(),
      { provide: ConfiguracionService, useValue: {
        obtener: () => of(configuracion),
        actualizar: () => of({ ...configuracion, paleta: 'bosque' }),
        obtenerSeguridad: prohibido,
        obtenerLicencia: prohibido,
      } },
    ],
  }).compileComponents();
  TestBed.inject(SesionActualService).establecer({ permisos: [], usuario: { tenant_id: 1 } } as unknown as Sesion);
  const fixture = TestBed.createComponent(ConfiguracionComponent);
  fixture.detectChanges();
  fixture.componentInstance.onGuardar(configuracion);
  TestBed.tick();
  expect(document.documentElement.dataset['nvPaleta']).toBe('bosque');
});
