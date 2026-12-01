// Generador `ui-registro` (UI-20): crea una sola pantalla para /nuevo y /:id con
// ui-registro, cabecera, secciones y, en documento, ui-lineas + ui-totales.
// No toca app.routes.ts ni el registro de navegación: imprime los pasos que faltan.
//
//   pnpm nx g @nianva/generadores:ui-registro --entidad=cliente --plural=clientes \
//     --modulo=crm --clave=crm --endpoint=/clientes --variante=maestro

const pascal = (texto) => texto.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
const kebab = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

function validar(o) {
  for (const campo of ['entidad', 'plural', 'modulo', 'clave']) {
    if (!kebab.test(o[campo] ?? '')) {
      throw new Error(`ui-registro: "${campo}" debe ir en kebab-case (por ejemplo "nota-credito").`);
    }
  }
  if (!/^\/[a-z0-9/-]+$/.test(o.endpoint ?? '')) {
    throw new Error('ui-registro: "endpoint" debe empezar con "/" (por ejemplo "/clientes").');
  }
  if (!['maestro', 'documento'].includes(o.variante)) {
    throw new Error('ui-registro: "variante" es "maestro" o "documento".');
  }
}

function archivos(o) {
  const Entidad = pascal(o.entidad);
  const Plural = pascal(o.plural);
  const objeto = o.entidad.replace(/-/g, ' ');
  const raiz = `apps/pos/src/app/modules/${o.modulo}`;
  const carpeta = `${raiz}/pages/${o.plural}-registro`;
  const base = `${carpeta}/${o.plural}-registro.component`;
  const documento = o.variante === 'documento';
  const imports = [
    "import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';",
    "import { FormsModule } from '@angular/forms';",
    "import { ActivatedRoute, Router } from '@angular/router';",
    "import { CampoComponent } from '@nianva/ui-forms';",
    "import { RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';",
    "import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';",
  ];
  const extra = [];
  if (documento) {
    extra.push(
      "import { CantidadPipe, DineroPipe } from '@nianva/ui-format';",
      "import { ColumnaLinea, LineaCeldaDirectiva, LineasComponent } from '@nianva/ui-data';",
      "import { DatosComponent, TotalesComponent } from '@nianva/ui-layout';",
      "import { InputDineroComponent } from '@nianva/ui-forms';",
    );
  } else {
    extra.push("import { RecordTabConfig, RecordTabsComponent } from '@nianva/ui-shared';");
  }

  const tipos = documento
    ? `\ninterface Linea${Entidad} {\n  descripcion: string;\n  cantidad: number;\n  precio: number;\n  importe: number;\n}\n`
    : '';
  const camposDocumento = documento
    ? `  protected readonly metadatos = [{ etiqueta: 'Estado', valor: 'Pendiente' }];\n  protected readonly columnas: ColumnaLinea[] = [\n    { campo: 'descripcion', encabezado: 'Descripción' },\n    { campo: 'cantidad', encabezado: 'Cantidad', alineacion: 'derecha' },\n    { campo: 'precio', encabezado: 'Precio', alineacion: 'derecha' },\n    { campo: 'importe', encabezado: 'Importe', alineacion: 'derecha' },\n  ];\n  protected readonly lineas = signal<Linea${Entidad}[]>([]);\n  protected readonly descuento = signal(0);\n  protected readonly etiquetaLinea = (linea: Linea${Entidad}) => linea.descripcion;\n  protected readonly subtotal = computed(() => this.lineas().reduce((suma, linea) => suma + linea.importe, 0));\n  protected readonly total = computed(() => Math.max(0, this.subtotal() - this.descuento()));\n  protected readonly filasTotales = computed(() => [{ etiqueta: 'Subtotal', valor: this.subtotal() }]);\n`
    : `  protected readonly tabs: RecordTabConfig[] = [{ label: 'Auditoría', icon: 'pi pi-history' }];\n`;
  const importLista = imports.concat(extra).join('\n');
  const importaciones = documento
    ? '    CampoComponent,\n    CantidadPipe,\n    DatosComponent,\n    DineroPipe,\n    FormsModule,\n    InputDineroComponent,\n    LineaCeldaDirectiva,\n    LineasComponent,\n    RegistroCabeceraComponent,\n    RegistroComponent,\n    SectionComponent,\n    TotalesComponent,'
    : '    CampoComponent,\n    FormsModule,\n    RecordTabsComponent,\n    RegistroCabeceraComponent,\n    RegistroComponent,\n    SectionComponent,';

  const ts = `${importLista}

${tipos}
/**
 * Registro de ${o.plural} (UI-20), creado con ui-registro. /nuevo abre en edición y
 * /:id abre en lectura; Editar cambia a edición y Cancelar vuelve sin recargar.
 *
 * La carga y el guardado reales se conectan al servicio de dominio; el endpoint
 * declarado para esta pantalla es ${o.endpoint}.
 */
@Component({
  selector: 'nucleo-${o.plural}-registro',
  standalone: true,
  imports: [
${importaciones}
  ],
  templateUrl: './${o.plural}-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ${Plural}RegistroComponent {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly modo = signal<ModoRegistro>(this.id === null ? 'edicion' : 'lectura');
  protected readonly estado = signal<'cargando' | 'error' | 'listo'>('listo');
  protected readonly enviando = signal(false);
  protected readonly titulo = signal(this.id === null ? 'Nuevo ${objeto}' : 'Registro de ${objeto}');
  protected readonly nombre = signal('');
  protected readonly descripcion = signal('');
${camposDocumento}
  protected editar(): void {
    this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.id !== null) {
      this.modo.set('lectura');
      return;
    }

    void this.router.navigate(['..'], { relativeTo: this.ruta });
  }

  protected guardar(): void {
    this.enviando.set(true);
    // TODO: llama al servicio de dominio para crear o actualizar y recarga el registro.
    this.enviando.set(false);
    this.modo.set('lectura');
  }

${documento ? `  protected quitarLinea(evento: { indice: number }): void {
    this.lineas.update((lineas) => lineas.filter((_, indice) => indice !== evento.indice));
  }
` : ''}}
`;

  const cabecera = `      <ui-registro-cabecera
        cabecera
        clave="${o.clave}"
        [titulo]="titulo()"
${documento ? '\n        [metadatos]="id === null ? [] : metadatos"' : ''}
      />`;
  const formularioMaestro = 'form-' + o.entidad;
  const cuerpoMaestro = `      <ui-section cuerpo titulo="Datos generales">
        @if (modo() === 'edicion') {
          <form id="${formularioMaestro}" (ngSubmit)="guardar()">
            <ui-campo #campoNombre etiqueta="Nombre" [requerido]="true">
              <input [id]="campoNombre.controlId()" name="nombre" [ngModel]="nombre()" (ngModelChange)="nombre.set($event)" />
            </ui-campo>
            <ui-campo #campoDescripcion etiqueta="Descripción">
              <input [id]="campoDescripcion.controlId()" name="descripcion" [ngModel]="descripcion()" (ngModelChange)="descripcion.set($event)" />
            </ui-campo>
          </form>
        } @else {
          <p>{{ descripcion() }}</p>
        }
      </ui-section>

      <div pestanas>
        <nucleo-record-tabs [tabs]="tabs" [iniciarCerrada]="true">
          <ng-template><p>Sin movimientos de auditoría.</p></ng-template>
        </nucleo-record-tabs>
      </div>`;
  const cuerpoDocumento = `      <ng-container cuerpo>
        <ui-section titulo="Datos del documento">
          <form>
            <ui-campo etiqueta="Cliente" [requerido]="true">
              <input [ngModel]="nombre()" (ngModelChange)="nombre.set($event)" />
            </ui-campo>
            <ui-campo etiqueta="Fecha">
              <input type="date" />
            </ui-campo>
            <ui-campo etiqueta="Sucursal">
              <input [ngModel]="descripcion()" (ngModelChange)="descripcion.set($event)" />
            </ui-campo>
          </form>
        </ui-section>

        <ui-section titulo="Clasificación">
          <dl uiDatos>
            <dt>Vendedor</dt>
            <dd>Pendiente</dd>
            <dt>Almacén</dt>
            <dd>Principal</dd>
          </dl>
        </ui-section>
      </ng-container>

      <ui-lineas
        lineas
        [columnas]="columnas"
        [filas]="lineas()"
        [modo]="modo()"
        [etiquetaLinea]="etiquetaLinea"
        (quitar)="quitarLinea($event)"
      >
        <ng-template uiLineaCelda="descripcion" let-linea>{{ linea.descripcion }}</ng-template>
        <ng-template uiLineaCelda="cantidad" let-linea>{{ linea.cantidad | cantidad: 'pieza' }}</ng-template>
        <ng-template uiLineaCelda="precio" let-linea>{{ linea.precio | dinero }}</ng-template>
        <ng-template uiLineaCelda="importe" let-linea>{{ linea.importe | dinero }}</ng-template>
        <div agregar>
          <ui-campo etiqueta="Producto"><input [ngModel]="descripcion()" (ngModelChange)="descripcion.set($event)" /></ui-campo>
          <button type="button">Agregar línea</button>
        </div>
      </ui-lineas>

      <ui-totales
        totales
        [filas]="filasTotales()"
        [total]="total()"
        [editable]="modo() === 'edicion'"
      >
        <ui-campo editable etiqueta="Descuento global">
          <ui-input-dinero [ngModel]="descuento()" (ngModelChange)="descuento.set($event)" [min]="0" />
        </ui-campo>
      </ui-totales>`;
  const html = `<ui-registro
  variante="${o.variante}"
  [modo]="modo()"
  [nuevo]="id === null"
  [estado]="estado()"
  [puedeEditar]="id !== null"
  [enviando]="enviando()"
  (editar)="editar()"
  ${documento ? '(guardar)="guardar()"' : 'formulario="' + formularioMaestro + '"'}
  (cancelar)="cancelar()"
  (reintentar)="estado.set('listo')"
>
${cabecera}

${documento ? cuerpoDocumento : cuerpoMaestro}
</ui-registro>
`;

  const spec = `import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { describe, expect, it } from 'vitest';

import { ${Plural}RegistroComponent } from './${o.plural}-registro.component';

describe('${Plural}RegistroComponent', () => {
  async function crear(id: string | null) {
    await TestBed.configureTestingModule({
      imports: [${Plural}RegistroComponent],
      providers: [
        provideRouter([]),
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: '${o.clave}', ruta: '${o.modulo}', nombre: '${Plural}', icono: 'pi pi-file' }] },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(${Plural}RegistroComponent);
    fixture.detectChanges();

    return fixture;
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    const nuevo = await crear(null);
    expect(nuevo.componentInstance['modo']()).toBe('edicion');

    const guardado = await crear('1');
    expect(guardado.componentInstance['modo']()).toBe('lectura');
  });

  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    const fixture = await crear('1');
    fixture.componentInstance['editar']();
    expect(fixture.componentInstance['modo']()).toBe('edicion');

    fixture.componentInstance['cancelar']();
    expect(fixture.componentInstance['modo']()).toBe('lectura');
  });
});
`;
  return {
    [`${base}.ts`]: ts,
    [`${base}.html`]: html,
    [`${base}.spec.ts`]: spec,
  };
}

function siguientesPasos(o) {
  const Plural = pascal(o.plural);
  return [
    '',
    'ui-registro: faltan tres pasos a mano.',
    `  1. Rutas en app.routes.ts: '${o.plural}/nuevo' y '${o.plural}/:id', ambas con ${Plural}RegistroComponent (la segunda en modo lectura).`,
    `  2. Entrada en NUCLEO_NAV_GROUPS (modules.config.ts) con key '${o.clave}' y path '${o.plural}'.`,
    '  3. `pnpm nx sync`, si es la primera pantalla de la app que usa ui-registro o ui-data (referencias de tsconfig).',
    `  Conecta el servicio de dominio al endpoint ${o.endpoint} y ajusta las secciones y líneas.`,
  ].join('\n');
}

module.exports = async function generarUiRegistro(tree, opciones) {
  validar(opciones);
  const nuevos = archivos(opciones);
  const existentes = Object.keys(nuevos).filter((ruta) => tree.exists(ruta));

  if (existentes.length > 0) {
    throw new Error(`ui-registro: estos archivos ya existen y no se sobrescriben:\n  ${existentes.join('\n  ')}`);
  }

  for (const [ruta, contenido] of Object.entries(nuevos)) {
    tree.write(ruta, contenido);
  }

  return () => console.log(siguientesPasos(opciones));
};

module.exports.archivos = archivos;
module.exports.validar = validar;
