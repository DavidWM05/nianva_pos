import { TestBed } from '@angular/core/testing';
import { PerfilGiroService } from '@nianva/domain-configuracion';
import { ConfirmDialogService, ToastService } from '@nianva/ui-feedback';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { proveedoresDePantalla } from '../../../testing/proveedores-pantalla';
import { PerfilGiroComponent } from './perfil-giro.component';

// D5 (D24): un perfil puede traer avisos para quien lo elige (papelería: las copias son servicios).

const aviso = 'Las copias, impresiones y el enmicado se dan de alta como producto de tipo servicio: no llevan existencia.';
const perfiles = [
  { clave: 'generico', nombre: 'Genérico', atributos: [], unidades: [], categorias: [], modulos_sugeridos: [], avisos: [] },
  { clave: 'papeleria', nombre: 'Papelería', atributos: [], unidades: ['pz', 'paq'], categorias: ['Servicios'], modulos_sugeridos: [], avisos: [aviso] },
];

async function crear() {
  await TestBed.configureTestingModule({
    imports: [PerfilGiroComponent],
    providers: [
      ...proveedoresDePantalla(),
      { provide: PerfilGiroService, useValue: { catalogo: () => of({ data: perfiles, meta: { actual: null } }), aplicar: vi.fn() } },
      { provide: ConfirmDialogService, useValue: { confirm: vi.fn() } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(PerfilGiroComponent);
  fixture.detectChanges();
  const componente = fixture.componentInstance as unknown as { elegido: { set(v: string): void } };

  return { fixture, componente, el: fixture.nativeElement as HTMLElement };
}

describe('PerfilGiroComponent · avisos', () => {
  it('muestra el aviso del perfil elegido y ninguno en los que no traen', async () => {
    const { fixture, componente, el } = await crear();

    componente.elegido.set('generico');
    fixture.detectChanges();
    expect(el.querySelector('ui-alert')).toBeNull();

    componente.elegido.set('papeleria');
    fixture.detectChanges();
    expect(el.querySelector('ui-alert')?.textContent).toContain(aviso);
  });
});
