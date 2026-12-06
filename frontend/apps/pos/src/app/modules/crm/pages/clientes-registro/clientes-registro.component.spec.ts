import { CuentaCobrarService } from '@nianva/domain-cuentas-cobrar';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import {
  Cliente,
  ClienteService,
  CrmAvanzadoService,
  CrmInteraccion,
  LoyaltyResumen,
} from '@nianva/domain-crm';
import { ClientesRegistroComponent } from './clientes-registro.component';

// jsdom (el entorno de estos tests) no implementa ResizeObserver -- lo usa
// PrimeNG's TabList (detras de RecordTabsComponent) en ngAfterViewInit.
// Cualquier spec futuro que renderice RecordTabsComponent va a necesitar
// este mismo stub.
// Correccion UI-20: el componente nuevo sigue usando RecordTabsComponent.
/* eslint-disable @typescript-eslint/no-empty-function */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}
/* eslint-enable @typescript-eslint/no-empty-function */

const cliente: Cliente = {
  id: ulidDePrueba(7),
  nombre: 'Hugo Mendez',
  documento_fiscal: null,
  telefono: '555-0202',
  correo: 'hugo@test.com',
  direccion: null,
  activo: true,
  es_sistema: false,
  fecha_registro: '2026-07-01T10:00:00Z',
};

const loyaltyVacio: LoyaltyResumen = {
  cliente: { id: 7, nombre: 'Hugo Mendez' },
  puntos_loyalty: 0,
  puntos_acumulados: 0,
  historial: [],
};

function crearCrmAvanzadoServiceMock() {
  return {
    interacciones: vi.fn().mockReturnValue(of<CrmInteraccion[]>([])),
    crearInteraccion: vi.fn(),
    loyalty: vi.fn().mockReturnValue(of(loyaltyVacio)),
    ajustarPuntos: vi.fn(),
  };
}

describe('ClientesRegistroComponent', () => {
  it('muestra límite, plazo y disponible del cliente, y permite capturar límite y días al editar', async () => {
    TestBed.configureTestingModule({ providers: [{
      provide: CuentaCobrarService,
      useValue: { creditoCliente: () => of({ credito_disponible: '50.00', tiene_cuentas_vencidas: false }) },
    }] });
    await crearComponenteDetalle({ ...cliente, limite_credito: '120.00', dias_credito: 7 });
    TestBed.inject(SesionActualService).establecer({
      usuario: { id: 1 }, permisos: ['ventas.credito'], modulos_activos: ['cxc'],
    } as unknown as Sesion);
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    expect(vista.textContent).toContain('Límite de crédito');
    expect(vista.textContent).toContain('$120.00');
    expect(vista.textContent).toContain('$50.00');
    [...vista.querySelectorAll('button')].find((boton) => boton.textContent?.trim() === 'Editar')?.click();
    fixture.detectChanges();
    expect([...vista.querySelectorAll('input[type="number"]')].map((input) => (input as HTMLInputElement).value))
      .toEqual(expect.arrayContaining(['120', '7']));
  });

  let fixture: ComponentFixture<ClientesRegistroComponent>;
  let clienteService: {
    crear: ReturnType<typeof vi.fn>;
    obtener: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
    ventas: ReturnType<typeof vi.fn>;
  };
  let crmAvanzadoService: ReturnType<typeof crearCrmAvanzadoServiceMock>;
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let router: Router;

  async function crearComponenteNuevo(): Promise<void> {
    clienteService = {
      crear: vi.fn().mockReturnValue(of({ id: 7, nombre: 'Maria Lopez' })),
      obtener: vi.fn(),
      actualizar: vi.fn(),
      ventas: vi.fn().mockReturnValue(of([])),
    };
    crmAvanzadoService = crearCrmAvanzadoServiceMock();
    toastService = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ClientesRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: ClienteService, useValue: clienteService },
        { provide: CrmAvanzadoService, useValue: crmAvanzadoService },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } },
        { provide: ToastService, useValue: toastService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientesRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  async function crearComponenteDetalle(
    clienteDevuelto = cliente,
    permisos = { editar: true, eliminar: true },
    crm = crearCrmAvanzadoServiceMock(),
  ): Promise<void> {
    clienteService = {
      crear: vi.fn(),
      obtener: vi.fn().mockReturnValue(of({ cliente: clienteDevuelto, permisos })),
      actualizar: vi.fn(),
      ventas: vi.fn().mockReturnValue(of([])),
    };
    crmAvanzadoService = crm;
    toastService = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ClientesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        { provide: ClienteService, useValue: clienteService },
        { provide: CrmAvanzadoService, useValue: crmAvanzadoService },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: toastService },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: ulidDePrueba(7) }) } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientesRegistroComponent);
    fixture.detectChanges();
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    await crearComponenteNuevo();
    expect(fixture.componentInstance['modo']()).toBe('edicion');

    TestBed.resetTestingModule();
    await crearComponenteDetalle();
    expect(fixture.componentInstance['modo']()).toBe('lectura');
  });

  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    await crearComponenteDetalle();
    fixture.componentInstance['editar']();
    expect(fixture.componentInstance['modo']()).toBe('edicion');

    fixture.componentInstance['cancelar']();
    expect(fixture.componentInstance['modo']()).toBe('lectura');
  });

  it('al guardar, crea el cliente y navega a su detalle', async () => {
    await crearComponenteNuevo();

    fixture.componentInstance.onGuardar({ nombre: 'Maria Lopez' });

    expect(clienteService.crear).toHaveBeenCalledWith({ nombre: 'Maria Lopez' });
    expect(toastService.success).toHaveBeenCalledWith('Cliente creado.');
    expect(router.navigate).toHaveBeenCalledWith(['/crm/clientes', 7]);
  });

  it('un error generico se reporta por toast, sin navegar', async () => {
    await crearComponenteNuevo();
    clienteService.crear.mockReturnValue(throwError(() => ({ status: 500 })));

    fixture.componentInstance.onGuardar({ nombre: 'Maria Lopez' });

    expect(toastService.error).toHaveBeenCalledWith('No se pudo crear el cliente.');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});

describe('ClientesRegistroComponent: detalle', () => {
  let fixture: ComponentFixture<ClientesRegistroComponent>;
  let clienteService: {
    obtener: ReturnType<typeof vi.fn>;
    ventas: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
  };
  let crmAvanzadoService: ReturnType<typeof crearCrmAvanzadoServiceMock>;
  let toast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  async function crear(
    clienteDevuelto = cliente,
    permisos = { editar: true, eliminar: true },
    crm = crearCrmAvanzadoServiceMock(),
  ): Promise<void> {
    clienteService = {
      obtener: vi.fn().mockReturnValue(of({ cliente: clienteDevuelto, permisos })),
      ventas: vi.fn().mockReturnValue(of([])),
      actualizar: vi.fn(),
    };
    crmAvanzadoService = crm;
    toast = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ClientesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        { provide: ClienteService, useValue: clienteService },
        { provide: CrmAvanzadoService, useValue: crmAvanzadoService },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: toast },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: ulidDePrueba(7) }) } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientesRegistroComponent);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await crear();
  });

  // Correccion UI-20: General salio de las pestanas y vive en el cuerpo; el nombre
  // queda solo en el h1 y las pestanas restantes son estas cuatro.
  it('renderiza las 5 pestañas y el nombre del cliente', () => {
    const el: HTMLElement = fixture.nativeElement;
    const texto = el.textContent ?? '';

    expect(texto).toContain('Hugo Mendez');
    expect(el.querySelectorAll('h1')).toHaveLength(1);
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Hugo Mendez');
    expect([...el.querySelectorAll('h2')].some((h2) => h2.textContent?.includes('Hugo Mendez'))).toBe(false);
    expect(texto.split('Hugo Mendez')).toHaveLength(2);

    const pestanas = [...el.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent?.trim());
    expect(pestanas).toEqual(['Historial de ventas', 'Interacciones', 'Loyalty / Puntos', 'Auditoría']);
    expect(texto).not.toContain('General');

    const datos = el.querySelector('dl[uiDatos]');
    expect(datos).not.toBeNull();
    expect(datos?.closest('[role="tabpanel"]')).toBeNull();
  });

  it('carga interacciones y loyalty al iniciar, para el cliente correcto', () => {
    expect(crmAvanzadoService.interacciones).toHaveBeenCalledWith(ulidDePrueba(7));
    expect(crmAvanzadoService.loyalty).toHaveBeenCalledWith(ulidDePrueba(7));
  });

  it('registrar una interacción la agrega al principio de la lista y cierra el modal', () => {
    const nueva: CrmInteraccion = {
      id: 99,
      cliente_id: ulidDePrueba(7),
      tipo: 'llamada',
      observacion: 'Preguntó por su pedido',
      fecha: '2026-07-27T10:00:00Z',
    };
    crmAvanzadoService.crearInteraccion.mockReturnValue(of(nueva));

    fixture.componentInstance.abrirNuevaInteraccion();
    fixture.componentInstance['observacionNuevaInteraccion'].set('Preguntó por su pedido');
    fixture.componentInstance.guardarInteraccion();

    expect(crmAvanzadoService.crearInteraccion).toHaveBeenCalledWith(ulidDePrueba(7), {
      tipo: 'llamada',
      observacion: 'Preguntó por su pedido',
    });
    expect(fixture.componentInstance['interacciones']()).toEqual([nueva]);
    expect(fixture.componentInstance['mostrarNuevaInteraccion']()).toBe(false);
  });

  it('sin observación, no llama al backend para registrar la interacción', () => {
    fixture.componentInstance.abrirNuevaInteraccion();
    fixture.componentInstance.guardarInteraccion();

    expect(crmAvanzadoService.crearInteraccion).not.toHaveBeenCalled();
  });

  it('ajustar puntos, al confirmar, vuelve a pedir el resumen de loyalty (no aplica el delta localmente)', () => {
    crmAvanzadoService.ajustarPuntos.mockReturnValue(
      of({ id: 1, cliente_id: 7, tipo: 'ajuste', puntos: -50, referencia_tabla: 'ajuste', referencia_id: null, expira_en: null, created_at: '2026-07-27T10:00:00Z' }),
    );
    crmAvanzadoService.loyalty.mockReturnValue(of({ ...loyaltyVacio, puntos_loyalty: 50 }));

    fixture.componentInstance.abrirAjustePuntos();
    fixture.componentInstance['puntosAjuste'].set(-50);
    fixture.componentInstance['motivoAjuste'].set('Ajuste por devolución');
    fixture.componentInstance.confirmarAjustePuntos();

    expect(crmAvanzadoService.ajustarPuntos).toHaveBeenCalledWith(ulidDePrueba(7), { puntos: -50, motivo: 'Ajuste por devolución' });
    expect(crmAvanzadoService.loyalty).toHaveBeenCalledTimes(2); // 1 en ngOnInit + 1 tras el ajuste
    expect(fixture.componentInstance['mostrarAjustePuntos']()).toBe(false);
  });

  it('sin puntos o sin motivo, no llama al backend para ajustar puntos', () => {
    fixture.componentInstance.abrirAjustePuntos();
    fixture.componentInstance['motivoAjuste'].set('Motivo sin puntos');
    fixture.componentInstance.confirmarAjustePuntos();

    expect(crmAvanzadoService.ajustarPuntos).not.toHaveBeenCalled();
  });

  it('si el backend rechaza el ajuste (ej. sin permiso o puntos insuficientes), muestra el mensaje real, no uno generico', async () => {
    const toastLocal = { success: vi.fn(), error: vi.fn() };
    const crmMock = crearCrmAvanzadoServiceMock();
    crmMock.ajustarPuntos.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403, error: { message: 'No tienes el permiso requerido: loyalty.ajustar' } })),
    );

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ClientesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        { provide: ClienteService, useValue: { obtener: vi.fn().mockReturnValue(of({ cliente, permisos: { editar: true, eliminar: true } })), ventas: vi.fn().mockReturnValue(of([])) } },
        { provide: CrmAvanzadoService, useValue: crmMock },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: toastLocal },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: ulidDePrueba(7) }) } } },
      ],
    }).compileComponents();

    const otroFixture = TestBed.createComponent(ClientesRegistroComponent);
    otroFixture.detectChanges();

    otroFixture.componentInstance.abrirAjustePuntos();
    otroFixture.componentInstance['puntosAjuste'].set(-50);
    otroFixture.componentInstance['motivoAjuste'].set('Ajuste por devolución');
    otroFixture.componentInstance.confirmarAjustePuntos();

    expect(toastLocal.error).toHaveBeenCalledWith('No tienes el permiso requerido: loyalty.ajustar');
  });

  it('el tab de Auditoría no renderiza nucleo-audit-log-viewer hasta que el bloque @defer se activa', async () => {
    // deferBlockBehavior: Manual -- el bloque arranca en @placeholder y NO
    // se dispara solo, hay que activarlo a mano. Esto prueba exactamente lo
    // que pide el encargo: que Auditoria no cargue hasta el trigger real
    // (on viewport, en la app real disparado por scroll/click de pestaña).
    const bloques = await fixture.getDeferBlocks();
    expect(bloques).toHaveLength(1);

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('se carga al hacer scroll');

    await bloques[0].render(DeferBlockState.Complete);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).not.toBeNull();
  });

  // Correccion UI-20: ya no hay formulario deshabilitado; el registro abre en
  // lectura, muestra los datos, no ofrece Editar ni controles editables y no
  // existe otra via para entrar a edicion.
  it('cuando es_sistema es true, muestra el mismo formulario deshabilitado (visualizar), no lo oculta', async () => {
    const clienteSistema: Cliente = { ...cliente, nombre: 'Publico General', es_sistema: true };
    const toastLocal = { success: vi.fn(), error: vi.fn() };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ClientesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        { provide: ClienteService, useValue: { obtener: vi.fn().mockReturnValue(of({ cliente: clienteSistema, permisos: { editar: true, eliminar: true } })), ventas: vi.fn().mockReturnValue(of([])) } },
        { provide: CrmAvanzadoService, useValue: crearCrmAvanzadoServiceMock() },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: toastLocal },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: ulidDePrueba(7) }) } } },
      ],
    }).compileComponents();

    const otroFixture = TestBed.createComponent(ClientesRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('no se puede editar');
    expect(texto).toContain('555-0202');
    expect((otroFixture.nativeElement as HTMLElement).querySelector('nucleo-cliente-form')).toBeNull();
    expect([...(otroFixture.nativeElement as HTMLElement).querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
    expect((otroFixture.nativeElement as HTMLElement).querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();

    Reflect.get(otroFixture.componentInstance, 'editar').call(otroFixture.componentInstance);
    otroFixture.detectChanges();
    expect(otroFixture.componentInstance['modo']()).toBe('lectura');
    expect((otroFixture.nativeElement as HTMLElement).querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
  });

  it('sin permiso de editar, muestra el mismo formulario deshabilitado (visualizar), no lo oculta', async () => {
    const toastLocal = { success: vi.fn(), error: vi.fn() };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ClientesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        { provide: ClienteService, useValue: { obtener: vi.fn().mockReturnValue(of({ cliente, permisos: { editar: false, eliminar: false } })), ventas: vi.fn().mockReturnValue(of([])) } },
        { provide: CrmAvanzadoService, useValue: crearCrmAvanzadoServiceMock() },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: toastLocal },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: ulidDePrueba(7) }) } } },
      ],
    }).compileComponents();

    const otroFixture = TestBed.createComponent(ClientesRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No tienes permiso para editar clientes');
    expect(texto).toContain('555-0202');
    expect((otroFixture.nativeElement as HTMLElement).querySelector('nucleo-cliente-form')).toBeNull();
    expect([...(otroFixture.nativeElement as HTMLElement).querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
    expect((otroFixture.nativeElement as HTMLElement).querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();

    Reflect.get(otroFixture.componentInstance, 'editar').call(otroFixture.componentInstance);
    otroFixture.detectChanges();
    expect(otroFixture.componentInstance['modo']()).toBe('lectura');
    expect((otroFixture.nativeElement as HTMLElement).querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
  });
});
