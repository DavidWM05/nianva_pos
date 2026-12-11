// Generador `ui-listado` (UI-09): crea una pantalla de listado con la composicion de la
// regla (ui-page-header, ui-filter-bar, ui-tabla, ui-empty) mas su servicio y sus tipos.
// No toca app.routes.ts ni el registro de navegacion: imprime los dos pasos que faltan.
//
//   pnpm nx g @nianva/generadores:ui-listado --entidad=cliente --plural=clientes \
//     --modulo=crm --clave=crm --endpoint=/clientes [--genero=f]
//
// UI19-H6d: el mensaje también recuerda cómo implementar los filtros del backend.
// Solo usa el `tree` que le pasa Nx (write/exists), sin @nx/devkit.
// H6d: también lee el índice de la biblioteca de dominio para añadir los exports.

const pascal = (texto) => texto.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
const kebab = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

function validar(opciones) {
  for (const campo of ['entidad', 'plural', 'modulo', 'clave']) {
    if (!kebab.test(opciones[campo] ?? '')) {
      throw new Error(`ui-listado: "${campo}" debe ir en kebab-case (por ejemplo "nota-credito").`);
    }
  }
  if (!/^\/[a-z0-9/-]+$/.test(opciones.endpoint ?? '')) {
    throw new Error('ui-listado: "endpoint" debe empezar con "/" (por ejemplo "/clientes").');
  }
  if (opciones.dominio !== undefined && !kebab.test(opciones.dominio)) {
    throw new Error('ui-listado: "dominio" debe ir en kebab-case.');
  }
  if (opciones.tipo !== undefined && !['maestro', 'documento'].includes(opciones.tipo)) {
    throw new Error('ui-listado: "tipo" es "maestro" o "documento".');
  }
  if (opciones.genero !== undefined && !['m', 'f'].includes(opciones.genero)) {
    throw new Error('ui-listado: "genero" es "m" o "f".');
  }
}

function raizDominio(o) {
  return `libs/domain/${o.dominio ?? o.modulo}/src`;
}

function archivos(o) {
  const documento = o.tipo === 'documento';
  const estado = documento ? 'filtro_estado' : 'filtro_activo';
  const defecto = documento ? '' : '1';
  const reciente = documento ? 'fecha' : 'created_at';
  const campoInicial = documento ? reciente : 'nombre';
  const direccionInicial = documento ? 'desc' : 'asc';
  const buscarPor = documento ? 'folio' : 'nombre';
  const Entidad = pascal(o.entidad);
  const Plural = pascal(o.plural);
  const objeto = o.entidad.replace(/-/g, ' ');
  const raizModulo = `apps/pos/src/app/modules/${o.modulo}`;
  const dominio = raizDominio(o);
  const aliasDominio = `@nianva/domain-${o.dominio ?? o.modulo}`;
  const carpeta = `${raizModulo}/pages/${o.plural}-listado`;
  const base = `${carpeta}/${o.plural}-listado.component`;

  return {
    [`${dominio}/lib/${o.entidad}.types.ts`]: `/** Fila del listado de ${o.plural}. Ajusta los campos al Resource del backend. */
export interface ${Entidad} {
${documento ? `  id: string;
  folio: string | null;
  estado: string;` : `  id: number;
  nombre: string;
  activo: boolean;`}
}
`,
    [`${dominio}/lib/${o.entidad}-listado.service.ts`]: `import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

import { ${Entidad} } from './${o.entidad}.types';

export interface Filtros${Entidad}Listado {
  q?: string;
  ${estado}?: string;${documento ? '\n  filtro_fecha_desde?: string;\n  filtro_fecha_hasta?: string;' : ''}
}

/** Listado de ${o.plural} con el contrato de API-06 (page, rows, sort_field, sort_order, q). */
@Injectable({ providedIn: 'root' })
export class ${Entidad}ListadoService {
  private readonly http = inject(HttpClient);

  listar(consulta: {
    page: number;
    rows: number;
    sortField: string | null;
    sortOrder: 'asc' | 'desc' | null;
    filtros?: Filtros${Entidad}Listado;
  }) {
    const { page, rows, sortField, sortOrder, filtros } = consulta;
    let params = new HttpParams()
      .set('page', Math.max(1, page))
      .set('rows', Math.max(1, Math.min(100, rows)));

    if (sortField && sortOrder) {
      params = params.set('sort_field', sortField).set('sort_order', sortOrder);
    }
    // El parámetro vacío solicita Todos y evita el filtro por defecto del backend.
    for (const [clave, valor] of Object.entries(filtros ?? {})) {
      const texto = valor?.trim();
      if (texto !== undefined && (texto !== '' || clave === '${estado}')) {
        params = params.set(clave, texto);
      }
    }

    return this.http
      .get<RespuestaDe<'${o.endpoint}', 'get'>>(urlApi('${o.endpoint}'), { params })
      .pipe(map((respuesta) => {
        if (!('meta' in respuesta) || typeof respuesta.meta.rows !== 'number') {
          throw new Error('El listado requiere la respuesta paginada.');
        }
        return {
          data: respuesta.data as ${Entidad}[],
          meta: { ...respuesta.meta, rows: respuesta.meta.rows },
          filtrosAplicados: respuesta.meta.filtros_aplicados,
        };
      }));
  }
}
`,
    [`${base}.ts`]: `import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { BotonCrearComponent, AccionEmitida } from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  FilterBarComponent,
  FiltroBusquedaComponent,
  MetaListado,
  TablaComponent,
  FiltroSeleccionComponent,
  FiltroOrdenComponent,${documento ? '\n  FiltroRangoComponent,' : ''}
  FiltrosUrlService,
  FiltroAplicado,
  OpcionOrden,
} from '@nianva/ui-data';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { Subject, catchError, of, switchMap } from 'rxjs';

import { ${Entidad}ListadoService, type Filtros${Entidad}Listado, type ${Entidad} } from '${aliasDominio}';

/**
 * Listado de ${o.plural} (UI-09), creado con el generador ui-listado. El detalle se abre
 * desde la accion Ver, nunca al hacer clic en la fila.
 */
@Component({
  selector: 'nucleo-${o.plural}-listado',
  standalone: true,
  imports: [PageHeaderComponent, PageComponent, FilterBarComponent, FiltroBusquedaComponent, FiltroSeleccionComponent, FiltroOrdenComponent,${documento ? ' FiltroRangoComponent,' : ''} TablaComponent, BotonCrearComponent],
  templateUrl: './${o.plural}-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ${Plural}ListadoComponent {
  private readonly servicio = inject(${Entidad}ListadoService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly columnas: ColumnaListado<${Entidad}>[] = [
    { tipo: 'principal', campo: '${buscarPor}', encabezado: '${documento ? 'Folio' : 'Nombre'}' },
    {
      tipo: 'acciones',
      acciones: ${documento ? "() => [{ tipo: 'ver' }, { tipo: 'editar' }]" : "(fila) => [{ tipo: 'ver' }, { tipo: 'editar' }, { tipo: 'estado', activo: fila.activo }]"},
    },
  ];

  protected readonly filas = signal<${Entidad}[]>([]);
  protected readonly meta = signal<MetaListado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly carga = new Subject<void>();
  private readonly porDefecto: Filtros${Entidad}Listado = { ${estado}: '${defecto}' };
  private readonly url = this.filtrosUrl.leer(['sort_field', 'sort_order']);
  protected readonly filtros = signal<Filtros${Entidad}Listado>({
    ...this.porDefecto,
    ...this.filtrosUrl.leer(['q', '${estado}'${documento ? ", 'filtro_fecha_desde', 'filtro_fecha_hasta'" : ''}]),
  });
  protected readonly busqueda = computed(() => this.filtros().q ?? '');
  protected readonly estados = [
    { label: 'Todos', value: '' },${documento ? `
    { label: 'Completada', value: 'completada' },
    { label: 'Anulada', value: 'anulada' },` : `
    { label: 'Solo activos', value: '1' },
    { label: 'Solo inactivos', value: '0' },`}
  ];
  protected readonly ordenes: OpcionOrden[] = [${documento ? '' : `
    { label: 'Nombre A–Z', campo: 'nombre', direccion: 'asc' },
    { label: 'Nombre Z–A', campo: 'nombre', direccion: 'desc' },`}
    { label: 'Más recientes', campo: '${reciente}', direccion: 'desc' },
    { label: 'Más antiguos', campo: '${reciente}', direccion: 'asc' },
  ];
  private readonly ordenInicial = this.ordenes[0];
  private readonly orden = signal(this.ordenes.find(
    ({ campo, direccion }) => campo === this.url['sort_field'] && direccion === this.url['sort_order'],
  ) ?? this.ordenInicial);
  protected readonly fichaOrden = computed(() => this.orden().campo + ':' + this.orden().direccion);
  private readonly filtrosAplicados = signal<Record<string, unknown>>({});
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const aplicados = this.filtrosAplicados();
    const resumen: FiltroAplicado[] = [];
    const q = aplicados['q'];
    if (typeof q === 'string') resumen.push({ etiqueta: 'Búsqueda', valor: q });
    const estado = aplicados['${estado.slice(7)}'];
    const opcion = this.estados.find(({ value }) => value === String(estado === true ? 1 : estado === false ? 0 : estado));
    if (opcion) resumen.push({ etiqueta: 'Estado', valor: opcion.label });${documento ? `
    for (const [clave, etiqueta] of [['fecha_desde', 'Desde'], ['fecha_hasta', 'Hasta']]) {
      const fecha = aplicados[clave];
      if (typeof fecha === 'string') resumen.push({ etiqueta, valor: fecha });
    }` : ''}
    return resumen;
  });
  protected readonly hayFiltros = computed(() => {
    const filtros = this.filtros();
    return Boolean(filtros.q${documento ? ' || filtros.filtro_fecha_desde || filtros.filtro_fecha_hasta' : ''})
      || filtros.${estado} !== '${defecto}' || this.orden() !== this.ordenInicial;
  });${documento ? '' : `
  protected readonly esInactiva = (fila: ${Entidad}) => !fila.activo;`}

  private cambio: CambioListado = { page: 1, rows: 25, sortField: null, sortOrder: null };

  constructor() {
    this.carga.pipe(
      switchMap(() => this.servicio.listar({
        ...this.cambio,
        sortField: this.orden().campo,
        sortOrder: this.orden().direccion,
        filtros: this.filtros(),
      }).pipe(catchError(() => of(null)))),
      takeUntilDestroyed(),
    ).subscribe((respuesta) => {
      this.cargando.set(false);
      this.fallo.set(respuesta === null);
      if (respuesta !== null) {
        this.filas.set(respuesta.data);
        this.meta.set(respuesta.meta);
        this.filtrosAplicados.set(respuesta.filtrosAplicados);
      }
    });
    this.cargar();
  }

  /** ui-tabla avisa al paginar u ordenar; la carga inicial ya se hizo en el constructor. */
  // La tabla controla la paginación y el selector controla el orden.
  protected alCambiar(cambio: CambioListado): void {
    if (cambio.page === this.cambio.page && cambio.rows === this.cambio.rows) return;
    this.cambio = cambio;
    this.cargar();
  }

  protected buscar(texto: string): void {
    this.actualizarFiltros({ q: texto.trim() || undefined });
  }

  protected cambiarEstado(estado: string | null): void {
    this.actualizarFiltros({ ${estado}: estado ?? '' });
  }
${documento ? `
  protected cambiarFechas(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.actualizarFiltros({
      filtro_fecha_desde: typeof rango.desde === 'string' ? rango.desde : undefined,
      filtro_fecha_hasta: typeof rango.hasta === 'string' ? rango.hasta : undefined,
    });
  }
` : ''}
  protected cambiarOrden(orden: Pick<OpcionOrden, 'campo' | 'direccion'>): void {
    this.orden.set(this.ordenes.find(
      ({ campo, direccion }) => campo === orden.campo && direccion === orden.direccion,
    ) ?? this.ordenInicial);
    this.aplicar();
  }

  protected limpiar(): void {
    this.filtros.set(this.porDefecto);
    this.orden.set(this.ordenInicial);
    this.aplicar();
  }

  private actualizarFiltros(filtros: Filtros${Entidad}Listado): void {
    this.filtros.update((actuales) => ({ ...actuales, ...filtros }));
    this.aplicar();
  }

  private aplicar(): void {
    this.cambio = { ...this.cambio, page: 1 };
    const { campo, direccion } = this.orden();
    this.filtrosUrl.escribir({ ...this.filtros(), sort_field: campo, sort_order: direccion });
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.fallo.set(false);
    this.carga.next();
  }

  protected ejecutar(evento: { fila: ${Entidad}; accion: AccionEmitida }): void {
    if (evento.accion.tipo === 'ver' || evento.accion.tipo === 'editar') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    }
  }
}
`,
    [`${base}.html`]: `<ui-page-header clave="${o.clave}">
  <ui-btn-crear acciones objeto="${objeto}"${o.genero === 'f' ? ' genero="f"' : ''} [ruta]="['nuevo']" />
</ui-page-header>

<ui-page [estado]="fallo() ? 'error' : 'listo'" forma="listado" (reintentar)="cargar()">
  <ui-filter-bar
    [meta]="meta()"
    [hayFiltros]="hayFiltros()"
    [filtrosAplicados]="resumenFiltros()"
    [secundarios]="${documento ? 2 : 1}"
    (limpiar)="limpiar()"
  >
    <ui-filtro-busqueda
      etiqueta="Buscar por ${buscarPor}"
      placeholder="Buscar por ${buscarPor}"
      [valor]="busqueda()"
      (cambio)="buscar($event)"
    />
    <ui-filtro-seleccion etiqueta="Estado" [opciones]="estados" [valor]="filtros().${estado} ?? ''" (cambio)="cambiarEstado($event)" />${documento ? `
    <ui-filtro-rango
      secundario
      tipo="fecha"
      etiqueta="Fecha"
      [desde]="filtros().filtro_fecha_desde ?? null"
      [hasta]="filtros().filtro_fecha_hasta ?? null"
      (cambio)="cambiarFechas($event)"
    />` : ''}
    <ui-filtro-orden secundario [opciones]="ordenes" [valor]="fichaOrden()" (cambio)="cambiarOrden($event)" />
  </ui-filter-bar>

  <ui-tabla
    [columnas]="columnas"
    [filas]="filas()"
    [meta]="meta()"
    [cargando]="cargando()"
    [mostrarOrdenTarjetas]="false"
    [hayFiltros]="hayFiltros()"
    [error]="fallo() ? 'No se pudo cargar el listado. Intenta de nuevo.' : null"
    (reintentar)="cargar()"
    (limpiarFiltros)="limpiar()"${documento ? '' : '\n    [filaInactiva]="esInactiva"'}
    mensajeVacio="No hay ${o.plural.replace(/-/g, ' ')} que coincidan con la búsqueda."
    (cambio)="alCambiar($event)"
    (accion)="ejecutar($event)"
  />
</ui-page>
`,
    [`${base}.spec.ts`]: `import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ${Entidad}ListadoService } from '${aliasDominio}';
import { ${Plural}ListadoComponent } from './${o.plural}-listado.component';

const respuesta = {
  data: [${documento ? "{ id: '1', folio: 'Primero', estado: 'completada' }" : "{ id: 1, nombre: 'Primero', activo: true }"}],
  filtrosAplicados: {},
  meta: { total: 1, page: 1, rows: 25, filtros_aplicados: {}, permisos: {} },
};

describe('${Plural}ListadoComponent', () => {
  let listar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    listar = vi.fn(() => of(respuesta));
    TestBed.configureTestingModule({
      imports: [${Plural}ListadoComponent],
      providers: [
        provideRouter([]),
        { provide: ${Entidad}ListadoService, useValue: { listar } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: '${o.clave}', ruta: '${o.modulo}', nombre: '${Plural}', icono: 'pi pi-list' }] },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(${Plural}ListadoComponent);
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('carga la primera pagina al iniciar', () => {
    const { el } = crear();

    expect(listar).toHaveBeenCalledWith({
      page: 1, rows: 25, sortField: '${campoInicial}', sortOrder: '${direccionInicial}', filtros: { ${estado}: '${defecto}' },
    });
    expect(el.textContent).toContain('Primero');
  });

  it('busca desde la primera pagina con q', () => {
    const { fixture } = crear();

    fixture.componentInstance['buscar']('abc');

    expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, rows: 25, filtros: { ${estado}: '${defecto}', q: 'abc' },
    }));
  });

  it('lee filtros de la URL y escribe los cambios', () => {
    const ruta = TestBed.inject(ActivatedRoute);
    Object.defineProperty(ruta.snapshot, 'queryParamMap', {
      value: convertToParamMap({ q: 'previo', ${estado}: '' }),
    });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { fixture } = crear();

    expect(listar).toHaveBeenCalledWith(expect.objectContaining({ filtros: { q: 'previo', ${estado}: '' } }));
    fixture.componentInstance['cambiarEstado']('');
    expect(navegar).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: expect.objectContaining({ q: 'previo', ${estado}: '' }), replaceUrl: true,
    }));
  });

  it('si la carga falla, muestra el error con Reintentar', () => {
    const fallo = new Subject<never>();
    listar.mockReturnValueOnce(fallo);
    const { fixture, el } = crear();

    fallo.error(new Error('500'));
    fixture.detectChanges();

    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    const boton = Array.from(el.querySelectorAll('button')).find(
      (elemento) => elemento.textContent?.trim() === 'Reintentar',
    );
    expect(boton).toBeDefined();
    boton?.click();
    expect(listar).toHaveBeenCalledTimes(2);
  });
});
`,
  };
}

function siguientesPasos(o) {
  const Plural = pascal(o.plural);
  return [
    '',
    'ui-listado: faltan dos pasos a mano.',
    `  1. Ruta en app.routes.ts: { path: '${o.modulo}', loadComponent: () => import('./modules/${o.modulo}/pages/${o.plural}-listado/${o.plural}-listado.component').then((m) => m.${Plural}ListadoComponent) }`,
    `  2. Entrada en NUCLEO_NAV_GROUPS (modules.config.ts) con key '${o.clave}' y path '${o.modulo}'.`,
    '  3. `pnpm nx sync`, si es la primera pantalla de la app que usa ui-data o ui-actions (referencias de tsconfig).',
    "  Backend: declara el index con Listado::aplicar() y devuelve un Resource con additional(['meta' => …]).",
    `  Escribe Filtros${Plural}Test y no agregues el endpoint a PENDIENTES.`,
    '  Ajusta los campos de la entidad y las columnas al Resource del backend.',
  ].join('\n');
}

module.exports = async function generarUiListado(tree, opciones) {
  validar(opciones);
  const indice = `${raizDominio(opciones)}/index.ts`;
  const contenido = tree.read(indice)?.toString('utf8');
  if (contenido === undefined) {
    throw new Error(`ui-listado: falta la biblioteca de dominio (${indice}). Indica una existente con --dominio.`);
  }

  const nuevos = archivos(opciones);

  const existentes = Object.keys(nuevos).filter((ruta) => tree.exists(ruta));
  if (existentes.length > 0) {
    throw new Error(`ui-listado: estos archivos ya existen y no se sobrescriben:\n  ${existentes.join('\n  ')}`);
  }

  for (const [ruta, contenido] of Object.entries(nuevos)) {
    tree.write(ruta, contenido);
  }

  const Entidad = pascal(opciones.entidad);
  const servicio = `./lib/${opciones.entidad}-listado.service`;
  const tipos = `./lib/${opciones.entidad}.types`;
  const existentesPorOrigen = [...contenido.matchAll(
    /^\s*export\s+(?:type\s+)?(\*|\{[^}]*\})\s+from\s+['"]([^'"]+)['"]/gm,
  )];
  const exporta = (origen, simbolo) => existentesPorOrigen.some(([, lista, ruta]) =>
    ruta === origen && (lista === '*' || lista.slice(1, -1).split(',')
      .some((nombre) => nombre.trim().replace(/^type\s+/, '') === simbolo)),
  );
  const clase = `${Entidad}ListadoService`;
  const filtro = `Filtros${Entidad}Listado`;
  const nombres = [
    exporta(servicio, clase) ? null : clase,
    exporta(servicio, filtro) ? null : `type ${filtro}`,
  ].filter(Boolean);
  const faltantes = [];
  if (nombres.length > 0) faltantes.push(`export { ${nombres.join(', ')} } from '${servicio}';`);
  if (!exporta(tipos, Entidad)) faltantes.push(`export type { ${Entidad} } from '${tipos}';`);
  if (faltantes.length > 0) {
    const eol = contenido.includes('\r\n') ? '\r\n' : '\n';
    const separador = contenido && !contenido.endsWith('\n') ? eol : '';
    tree.write(indice, contenido + separador + faltantes.join(eol) + eol);
  }

  return () => { process.stdout.write(siguientesPasos(opciones) + '\n'); };
};

module.exports.archivos = archivos;
module.exports.validar = validar;
