import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ColumnaLinea, LineaCeldaDirectiva, LineasComponent } from '@nianva/ui-data';
import { CantidadPipe, DineroPipe } from '@nianva/ui-format';
import {
  CampoComponent,
  InputCantidadComponent,
  InputDineroComponent,
} from '@nianva/ui-forms';
import {
  DatosComponent,
  PageHeaderComponent,
  RegistroCabeceraComponent,
  SectionComponent,
  TotalesComponent,
} from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { RecordTabConfig, RecordTabsComponent } from '@nianva/ui-shared';

interface LineaDemo {
  producto: string;
  cantidad: number;
  precio: number;
}

const LINEAS_DEMO: LineaDemo[] = [
  { producto: 'Aceite de oliva 1 L', cantidad: 2, precio: 180 },
  { producto: 'Sal de mar 500 g', cantidad: 1, precio: 35 },
  { producto: 'Pimienta negra 50 g', cantidad: 3, precio: 28 },
];

const COLUMNAS_DOCUMENTO: ColumnaLinea[] = [
  { campo: 'producto', encabezado: 'Producto', ocultarEnTarjeta: true },
  { campo: 'cantidad', encabezado: 'Cantidad', alineacion: 'derecha' },
  { campo: 'precio', encabezado: 'Precio', alineacion: 'derecha' },
  { campo: 'importe', encabezado: 'Importe', alineacion: 'derecha' },
];

@Component({
  selector: 'cat-registro-maestro',
  standalone: true,
  imports: [
    CampoComponent,
    DatosComponent,
    DineroPipe,
    MatButton,
    ReactiveFormsModule,
    RecordTabsComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    SectionComponent,
  ],
  template: `
    <ui-registro
      variante="maestro"
      [modo]="modoActual()"
      [nuevo]="nuevo()"
      [puedeEditar]="true"
      (editar)="editar()"
      (cancelar)="cancelar()"
      (guardar)="guardar()"
    >
      <ui-registro-cabecera
        cabecera
        clave="catalogo-registro"
        [titulo]="nuevo() ? 'Nuevo producto' : 'Aceite de oliva 1 L'"
        [folio]="nuevo() ? null : 'P-001'"
        [metadatos]="nuevo() ? [] : metadatos"
        [mostrarMigas]="true"
      />

      <ng-container cuerpo>
      @if (modoActual() === 'edicion') {
        <ui-section titulo="Datos generales">
          <form [formGroup]="formDatos">
            <ui-campo #nombreCampo etiqueta="Nombre" [requerido]="true">
              <input [id]="nombreCampo.controlId()" formControlName="nombre" />
            </ui-campo>
            <ui-campo #skuCampo etiqueta="SKU">
              <input [id]="skuCampo.controlId()" formControlName="sku" />
            </ui-campo>
            <ui-campo #precioCampo etiqueta="Precio" [requerido]="true">
              <input [id]="precioCampo.controlId()" formControlName="precio" inputmode="decimal" />
            </ui-campo>
            <ui-campo #unidadCampo etiqueta="Unidad">
              <input [id]="unidadCampo.controlId()" formControlName="unidad" />
            </ui-campo>
          </form>
        </ui-section>

        <ui-section titulo="Inventario">
          <form [formGroup]="formInventario">
            <ui-campo #existenciaCampo etiqueta="Existencia">
              <input [id]="existenciaCampo.controlId()" formControlName="existencia" inputmode="numeric" />
            </ui-campo>
            <ui-campo #minimoCampo etiqueta="Mínimo">
              <input [id]="minimoCampo.controlId()" formControlName="minimo" inputmode="numeric" />
            </ui-campo>
          </form>
        </ui-section>
      } @else {
        <ui-section titulo="Datos generales">
          <dl uiDatos>
            <dt>Nombre</dt>
            <dd>{{ formDatos.value.nombre }}</dd>
            <dt>SKU</dt>
            <dd>{{ formDatos.value.sku }}</dd>
            <dt>Precio</dt>
            <dd>{{ formDatos.value.precio | dinero }}</dd>
            <dt>Unidad</dt>
            <dd>{{ formDatos.value.unidad }}</dd>
          </dl>
        </ui-section>

        <ui-section titulo="Inventario">
          <dl uiDatos>
            <dt>Existencia</dt>
            <dd>{{ formInventario.value.existencia }}</dd>
            <dt>Mínimo</dt>
            <dd>{{ formInventario.value.minimo }}</dd>
          </dl>
        </ui-section>
      }
      </ng-container>

      <div pestanas>
        <nucleo-record-tabs [tabs]="tabsMaestro">
          <ng-template>
            <dl uiDatos>
              <dt>Categoría</dt>
              <dd>Abarrotes</dd>
              <dt>Proveedor</dt>
              <dd>Distribuidora del Valle</dd>
            </dl>
          </ng-template>
          <ng-template>
            <p>Sin movimientos de inventario en el periodo.</p>
          </ng-template>
        </nucleo-record-tabs>
      </div>

      <button acciones-extra matButton="outlined" type="button" (click)="imprimir()">Imprimir</button>
    </ui-registro>

    @if (mensaje(); as texto) {
      <p aria-live="polite">{{ texto }}</p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistroMaestroPage {
  readonly modo = input<ModoRegistro>('lectura');
  readonly nuevo = input(false);

  protected readonly modoActual = signal<ModoRegistro>(this.modo());
  protected readonly mensaje = signal('');
  protected readonly formDatos = new FormGroup({
    nombre: new FormControl('Aceite de oliva 1 L', { nonNullable: true }),
    sku: new FormControl('ACE-001', { nonNullable: true }),
    precio: new FormControl('180.00', { nonNullable: true }),
    unidad: new FormControl('Pieza', { nonNullable: true }),
  });
  protected readonly formInventario = new FormGroup({
    existencia: new FormControl('24', { nonNullable: true }),
    minimo: new FormControl('6', { nonNullable: true }),
  });
  protected readonly metadatos = [
    { etiqueta: 'Fecha', valor: '30/11/2026' },
    { etiqueta: 'Sucursal', valor: 'Centro' },
    { etiqueta: 'Usuario', valor: 'Ana Torres' },
  ];
  protected readonly tabsMaestro: RecordTabConfig[] = [
    { label: 'Información adicional', icon: 'pi pi-info-circle' },
    { label: 'Movimientos', icon: 'pi pi-history' },
  ];

  constructor() {
    effect(() => this.modoActual.set(this.modo()));
  }

  protected editar(): void {
    this.modoActual.set('edicion');
    this.mensaje.set('Editar: la misma pantalla cambió a modo edición.');
  }

  protected cancelar(): void {
    this.modoActual.set('lectura');
    this.mensaje.set('Cancelar: se descartaron los cambios.');
  }

  protected guardar(): void {
    this.mensaje.set('Guardar: salida emitida por ui-registro.');
  }

  protected imprimir(): void {
    this.mensaje.set('Imprimir: acción extra proyectada en ui-form-actions.');
  }
}

@Component({
  selector: 'cat-registro-documento',
  standalone: true,
  imports: [
    CampoComponent,
    CantidadPipe,
    DatosComponent,
    DineroPipe,
    FormsModule,
    InputCantidadComponent,
    InputDineroComponent,
    LineaCeldaDirectiva,
    LineasComponent,
    MatButton,
    ReactiveFormsModule,
    RegistroCabeceraComponent,
    RegistroComponent,
    SectionComponent,
    TotalesComponent,
  ],
  template: `
    <ui-registro
      variante="documento"
      [modo]="modoActual()"
      [nuevo]="nuevo()"
      [puedeEditar]="false"
      (editar)="editar()"
      (cancelar)="cancelar()"
      (guardar)="guardar()"
    >
      <ui-registro-cabecera
        cabecera
        clave="catalogo-registro"
        [titulo]="nuevo() ? 'Nueva venta' : 'Venta V-0001'"
        [folio]="nuevo() ? null : 'V-0001'"
        [estado]="nuevo() ? null : 'anulada'"
        [entidadEstado]="nuevo() ? null : 'venta'"
        [metadatos]="metadatosCabecera()"
        [mostrarMigas]="true"
      />

      <ng-container cuerpo>
        <ui-section titulo="Datos del documento">
          @if (modoActual() === 'edicion') {
            <form [formGroup]="formDocumento">
              <ui-campo #clienteCampo etiqueta="Cliente" [requerido]="true">
                <input [id]="clienteCampo.controlId()" formControlName="cliente" />
              </ui-campo>
              <ui-campo #fechaCampo etiqueta="Fecha">
                <input [id]="fechaCampo.controlId()" formControlName="fecha" />
              </ui-campo>
              <ui-campo #sucursalCampo etiqueta="Sucursal">
                <input [id]="sucursalCampo.controlId()" formControlName="sucursal" />
              </ui-campo>
            </form>
          } @else {
            <dl uiDatos>
              <dt>Forma de pago</dt>
              <dd>Efectivo</dd>
              <dt>Moneda</dt>
              <dd>MXN</dd>
            </dl>
          }
        </ui-section>

        <ui-section titulo="Clasificación">
          <dl uiDatos>
            <dt>Vendedor</dt>
            <dd>Ana Torres</dd>
            <dt>Almacén</dt>
            <dd>Principal</dd>
          </dl>
        </ui-section>
      </ng-container>

      <ui-lineas
        lineas
        [columnas]="columnas"
        [filas]="lineas()"
        [modo]="modoActual()"
        [etiquetaLinea]="etiquetaLinea"
        (quitar)="quitarLinea($event)"
      >
        <ng-template uiLineaCelda="producto" let-linea>
          {{ linea.producto }}
        </ng-template>
        <ng-template uiLineaCelda="cantidad" let-linea let-i="indice">
          @if (modoActual() === 'edicion') {
            <ui-campo etiqueta="Cantidad">
              <ui-input-cantidad
                [ngModel]="linea.cantidad"
                (ngModelChange)="cambiarCantidad(i, $event)"
                [decimales]="0"
              />
            </ui-campo>
          } @else {
            {{ linea.cantidad | cantidad: (linea.cantidad === 1 ? 'pieza' : 'piezas') }}
          }
        </ng-template>
        <ng-template uiLineaCelda="precio" let-linea>
          {{ linea.precio | dinero }}
        </ng-template>
        <ng-template uiLineaCelda="importe" let-linea>
          {{ linea.cantidad * linea.precio | dinero }}
        </ng-template>

        <div agregar class="cat-registro-agregar">
          <ui-campo #productoNuevoCampo etiqueta="Producto">
            <input
              [id]="productoNuevoCampo.controlId()"
              [ngModel]="busqueda()"
              (ngModelChange)="buscar($event)"
            />
          </ui-campo>
          <ui-campo #cantidadNuevaCampo etiqueta="Cantidad">
            <ui-input-cantidad
              [ngModel]="cantidadNueva()"
              (ngModelChange)="cambiarCantidadNueva($event)"
              [decimales]="0"
            />
          </ui-campo>
          <button matButton="outlined" type="button" (click)="agregarLinea()">Agregar línea</button>
        </div>
      </ui-lineas>

      <ui-totales
        totales
        [filas]="filasTotales()"
        [total]="total()"
        [editable]="modoActual() === 'edicion'"
      >
        <ui-campo editable etiqueta="Descuento global">
          <ui-input-dinero
            [ngModel]="descuento()"
            (ngModelChange)="cambiarDescuento($event)"
            [min]="0"
          />
        </ui-campo>
      </ui-totales>

      <button acciones-extra matButton="outlined" type="button" (click)="imprimir()">Imprimir</button>
    </ui-registro>

    @if (mensaje(); as texto) {
      <p aria-live="polite">{{ texto }}</p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistroDocumentoPage {
  readonly modo = input<ModoRegistro>('lectura');
  readonly nuevo = input(false);

  protected readonly modoActual = signal<ModoRegistro>(this.modo());
  protected readonly mensaje = signal('');
  protected readonly columnas = COLUMNAS_DOCUMENTO;
  protected readonly lineas = signal<LineaDemo[]>([...LINEAS_DEMO]);
  protected readonly descuento = signal(0);
  protected readonly busqueda = signal('');
  protected readonly cantidadNueva = signal(1);
  protected readonly formDocumento = new FormGroup({
    cliente: new FormControl('María López', { nonNullable: true }),
    fecha: new FormControl('30/11/2026', { nonNullable: true }),
    sucursal: new FormControl('Centro', { nonNullable: true }),
  });
  protected readonly metadatos = [
    { etiqueta: 'Tercero', valor: 'María López' },
    { etiqueta: 'Fecha', valor: '30/11/2026' },
    { etiqueta: 'Sucursal', valor: 'Centro' },
  ];
  protected readonly etiquetaLinea = (linea: LineaDemo) => linea.producto;
  protected readonly subtotal = computed(() =>
    this.lineas().reduce((suma, linea) => suma + linea.cantidad * linea.precio, 0),
  );
  protected readonly total = computed(() => Math.max(0, this.subtotal() - this.descuento()));
  protected readonly filasTotales = computed(() => [{ etiqueta: 'Subtotal', valor: this.subtotal() }]);
  protected readonly metadatosCabecera = computed(() =>
    this.modoActual() === 'lectura' && !this.nuevo() ? this.metadatos : [],
  );

  constructor() {
    effect(() => this.modoActual.set(this.modo()));
  }

  protected editar(): void {
    this.modoActual.set('edicion');
    this.mensaje.set('Editar: la misma pantalla cambió a modo edición.');
  }

  protected cancelar(): void {
    this.modoActual.set('lectura');
    this.mensaje.set('Cancelar: se descartaron los cambios.');
  }

  protected guardar(): void {
    this.mensaje.set('Guardar: salida emitida por ui-registro.');
  }

  protected imprimir(): void {
    this.mensaje.set('Imprimir: acción extra proyectada en ui-form-actions.');
  }

  protected cambiarCantidad(indice: number, cantidad: number | null): void {
    this.lineas.update((lineas) =>
      lineas.map((linea, i) =>
        i === indice ? { ...linea, cantidad: Math.max(1, cantidad || 1) } : linea,
      ),
    );
  }

  protected quitarLinea(evento: { fila: LineaDemo; indice: number }): void {
    this.lineas.update((lineas) => lineas.filter((_linea, i) => i !== evento.indice));
  }

  protected buscar(texto: string): void {
    this.busqueda.set(texto);
  }

  protected cambiarCantidadNueva(cantidad: number | null): void {
    this.cantidadNueva.set(Math.max(1, cantidad || 1));
  }

  protected agregarLinea(): void {
    this.lineas.update((lineas) => [
      ...lineas,
      { producto: this.busqueda() || 'Producto nuevo', cantidad: this.cantidadNueva(), precio: 10 },
    ]);
    this.busqueda.set('');
    this.cantidadNueva.set(1);
  }

  protected cambiarDescuento(valor: number | null): void {
    this.descuento.set(Math.max(0, valor ?? 0));
  }
}

@Component({
  selector: 'cat-registro-page',
  standalone: true,
  imports: [PageHeaderComponent, RegistroComponent, RegistroDocumentoPage, RegistroMaestroPage, SectionComponent],
  template: `
    <ui-page-header clave="catalogo-registro" subtitulo="Registro maestro y documento, en lectura y edición" />

    <ui-section titulo="Maestro en lectura">
      <cat-registro-maestro modo="lectura" />
    </ui-section>

    <ui-section titulo="Maestro nuevo en edición">
      <cat-registro-maestro modo="edicion" [nuevo]="true" />
    </ui-section>

    <ui-section titulo="Documento en lectura">
      <cat-registro-documento modo="lectura" />
    </ui-section>

    <ui-section titulo="Documento nuevo en edición (3 líneas, totales y descuento global)">
      <cat-registro-documento modo="edicion" [nuevo]="true" />
    </ui-section>

    <ui-section titulo="Estados de carga y error">
      <ui-registro variante="maestro" estado="cargando" modo="lectura" />
      <ui-registro variante="documento" estado="cargando" modo="lectura" />
      <ui-registro variante="documento" estado="error" modo="lectura" (reintentar)="reintentar()" />
      <p aria-live="polite">Reintentos: {{ reintentos() }}</p>
    </ui-section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistroPage {
  protected readonly reintentos = signal(0);

  protected reintentar(): void {
    this.reintentos.update((total) => total + 1);
  }
}
