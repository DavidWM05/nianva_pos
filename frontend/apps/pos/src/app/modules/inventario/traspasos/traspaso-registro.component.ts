import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute, Router } from '@angular/router';
import type { EnviarTraspasoRequest } from '@nianva/api-contrato';
import { type Producto, ProductoService, type Traspaso, TraspasoService } from '@nianva/domain-inventario';
import { SesionActualService } from '@nianva/domain-sesion';
import { ColumnaLinea, LineaCeldaDirectiva, LineasComponent } from '@nianva/ui-data';
import { AlertComponent } from '@nianva/ui-feedback';
import { CampoComponent, InputCantidadComponent } from '@nianva/ui-forms';
import { CantidadPipe, DineroPipe, FechaHoraPipe, fechaSolo } from '@nianva/ui-format';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import type { FormatoImpreso } from '@nianva/ui-print';
import { RegistroComponent } from '@nianva/ui-registro';
import {
  ConfirmDialogService, EntidadSelectorComponent, RecordTabsComponent, ToastService, esErrorNegocio, mensajeError,
} from '@nianva/ui-shared';
import { catchError, firstValueFrom, forkJoin, of } from 'rxjs';

import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO, type VarianteDeProductoBuscable } from '../../../core/buscadores-entidad.tokens';
import { ImprimirDocumentoService } from '../../../core/impresos/imprimir-documento.service';
import { PreferenciaTicketService } from '../../../core/impresos/preferencia-ticket.service';
import { IntentoOperacion } from '../../../core/operaciones/intento-operacion';
import { varianteEscaneada } from '../conteos/captura-conteo';
import {
  type ExistenciasPorSucursal, type LineaRecepcion, acciones, cuerpoDeRecepcion, existenciaEnOrigen, existenciasPorSucursal, faltanteDe,
  lineasDeRecepcion, resumenFaltante,
} from './reglas-traspaso';

interface LineaPorEnviar {
  variante_id: number;
  etiqueta: string;
  stock_actual?: number;
  existencias?: ExistenciasPorSucursal;
  cantidad: number;
}

type VarianteConExistencia = VarianteDeProductoBuscable & { stock_actual?: number; existencias?: ExistenciasPorSucursal };

/** Mensajes de los rechazos del envío que la pantalla explica por su código (API-04). */
const RECHAZOS_ENVIO = [
  ['traspaso_misma_sucursal', 'El destino debe ser otra sucursal.'],
  ['stock_insuficiente', 'No hay existencia suficiente en el origen para alguna línea.'],
  ['stock_caducado', 'Algún lote disponible está caducado y no se puede traspasar.'],
] as const;

/**
 * C4: alta y registro de un traspaso entre sucursales.
 *
 * El alta envía desde la sucursal del usuario; con `sucursales.todas` puede elegir otro origen
 * (por defecto la suya), que viaja como `sucursal_id` y el servidor resuelve con
 * SucursalOperacion. La existencia que muestra es la del origen elegido. El registro muestra lo enviado con sus
 * lotes; quien está en el destino recibe (propone lo enviado y resalta el faltante) y quien está
 * en el origen puede cancelar mientras el traspaso sigue en tránsito.
 */
@Component({
  selector: 'nucleo-traspaso-registro',
  imports: [
    FormsModule, MatButton, RegistroComponent, RegistroCabeceraComponent, SectionComponent, DatosComponent, CampoComponent,
    InputCantidadComponent, EntidadSelectorComponent, RecordTabsComponent, LineasComponent, LineaCeldaDirectiva,
    AlertComponent, CantidadPipe, DineroPipe, FechaHoraPipe,
  ],
  templateUrl: './traspaso-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TraspasoRegistroComponent {
  private readonly servicio = inject(TraspasoService);
  private readonly productos = inject(ProductoService);
  private readonly variantesProducto = inject(BUSCADOR_VARIANTE_DE_PRODUCTO);
  private readonly sesion = inject(SesionActualService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirmacion = inject(ConfirmDialogService);
  private readonly preferenciaTicket = inject(PreferenciaTicketService);
  private readonly envio = new IntentoOperacion();
  private readonly recepcion = new IntentoOperacion();
  private readonly cancelacion = new IntentoOperacion();

  protected readonly impresion = inject(ImprimirDocumentoService);
  protected readonly buscadorProducto = inject(BUSCADOR_PRODUCTO);
  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly traspaso = signal<Traspaso | null>(null);
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('listo');
  protected readonly enviando = signal(false);

  // Alta.
  protected readonly origen = computed(() => this.sesion.sesion()?.sucursal ?? null);
  protected readonly puedeElegirOrigen = computed(() => this.sesion.sesion()?.permisos.includes('sucursales.todas') === true);
  private readonly origenElegido = signal<number | null>(null);
  protected readonly origenId = computed(() => {
    const propia = this.origen()?.id ?? null;

    return this.puedeElegirOrigen() ? (this.origenElegido() ?? propia) : propia;
  });
  protected readonly sucursales = toSignal(
    this.id === null ? this.servicio.sucursales().pipe(catchError(() => of([]))) : of([]),
    { initialValue: [] },
  );
  protected readonly opcionesDestino = computed(() => this.sucursales().filter(({ id }) => id !== this.origenId()));
  protected readonly destino = signal<number | null>(null);
  protected readonly codigo = signal('');
  protected readonly resolviendo = signal(false);
  protected readonly variantes = signal<VarianteConExistencia[]>([]);
  protected readonly productoNombre = signal('');
  protected readonly variante = signal<number | null>(null);
  protected readonly cantidad = signal<number | null>(1);
  protected readonly lineas = signal<LineaPorEnviar[]>([]);
  protected readonly elegida = computed(() => this.variantes().find(({ id }) => id === this.variante()) ?? null);
  protected readonly existenciaElegida = computed(() => {
    const elegida = this.elegida();

    return elegida === null ? null : this.existenciaDe(elegida);
  });
  protected readonly filasAlta = computed(() => this.lineas().map((linea) => ({ ...linea, existencia: this.existenciaDe(linea) })));
  protected readonly puedeEnviar = computed(() => this.sesion.visible('inventario.traspasar') && !this.sesion.soloLectura());
  protected readonly columnasAlta: ColumnaLinea[] = [
    { campo: 'producto', encabezado: 'Producto', ocultarEnTarjeta: true },
    { campo: 'existencia', encabezado: 'Existencia en origen', alineacion: 'derecha' },
    { campo: 'cantidad', encabezado: 'Cantidad', alineacion: 'derecha' },
  ];
  protected readonly etiquetaAlta = (linea: LineaPorEnviar) => linea.etiqueta;

  // Registro.
  protected readonly tabs = [{ label: 'Lotes enviados' }];
  protected readonly disponibles = computed(() => {
    const traspaso = this.traspaso();
    const sesion = this.sesion.sesion();
    if (traspaso === null || this.sesion.soloLectura()) return { recibir: false, cancelar: false };

    return acciones(traspaso, { sucursal: sesion?.sucursal?.id ?? null, permisos: sesion?.permisos ?? [] });
  });
  protected readonly recibiendo = signal(false);
  protected readonly captura = signal<LineaRecepcion[]>([]);
  protected readonly resumen = computed(() => resumenFaltante(this.captura()));
  protected readonly columnasRecepcion: ColumnaLinea[] = [
    { campo: 'producto', encabezado: 'Producto', ocultarEnTarjeta: true },
    { campo: 'enviada', encabezado: 'Enviado', alineacion: 'derecha' },
    { campo: 'recibida', encabezado: 'Recibido', alineacion: 'derecha' },
    { campo: 'faltante', encabezado: 'Faltante', alineacion: 'derecha' },
  ];
  protected readonly etiquetaRecepcion = (linea: LineaRecepcion) => linea.etiqueta;
  protected readonly faltanteDe = faltanteDe;
  protected readonly etiquetaDetalle = (linea: { producto_nombre: string; variante_nombre?: string | null }) => this.descripcion(linea);
  protected readonly lotes = computed(() => (this.traspaso()?.lineas ?? []).flatMap((linea) =>
    (linea.lotes ?? []).map((lote) => ({
      producto: linea.variante_nombre ? `${linea.producto_nombre} (${linea.variante_nombre})` : linea.producto_nombre,
      codigo: lote.codigo ?? 'Sin código',
      caducidad: lote.fecha_caducidad ? fechaSolo(lote.fecha_caducidad.slice(0, 10)) : 'Sin caducidad',
      cantidad: lote.cantidad,
    }))));

  private seleccionVigente = 0;

  constructor() {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    if (this.id === null) return;
    this.estado.set('cargando');
    try {
      this.traspaso.set(await firstValueFrom(this.servicio.obtener(this.id)));
      this.estado.set('listo');
    } catch {
      this.estado.set('error');
    }
  }

  protected descripcion(linea: { producto_nombre: string; variante_nombre?: string | null }): string {
    return linea.variante_nombre ? `${linea.producto_nombre} (${linea.variante_nombre})` : linea.producto_nombre;
  }

  /** El destino nunca es el origen: si coincidían, se vuelve a pedir. */
  protected elegirOrigen(id: number | null): void {
    this.origenElegido.set(id);
    if (this.destino() === id) this.destino.set(null);
  }

  private existenciaDe(fuente: { stock_actual?: number; existencias?: ExistenciasPorSucursal }): number | null {
    return existenciaEnOrigen(fuente, this.origenId(), this.origen()?.id ?? null);
  }

  /** Agrega a cada variante su existencia por sucursal, la que hace falta si el origen puede ser otra. */
  private conExistencias(variantes: VarianteConExistencia[], producto: Pick<Producto, 'variantes'>): VarianteConExistencia[] {
    return variantes.map((variante) => ({
      ...variante,
      existencias: existenciasPorSucursal(producto.variantes?.find(({ id }) => id === variante.id)?.stock),
    }));
  }

  protected async elegirProducto(id: number | null): Promise<void> {
    const solicitud = ++this.seleccionVigente;
    this.variantes.set([]);
    this.variante.set(null);
    if (id === null) return;
    this.resolviendo.set(true);
    try {
      const { producto, variantes } = await firstValueFrom(forkJoin({
        producto: this.productos.obtener(id),
        variantes: this.variantesProducto.hijosDe(id),
      }));
      if (solicitud !== this.seleccionVigente) return;
      this.productoNombre.set(producto.producto.nombre);
      this.variantes.set(this.conExistencias(variantes, producto.producto));
      this.variante.set(variantes.length === 1 ? variantes[0].id : null);
    } catch (error) {
      if (solicitud === this.seleccionVigente) this.toast.error(mensajeError(error, 'No se pudo cargar el producto.'));
    } finally {
      if (solicitud === this.seleccionVigente) this.resolviendo.set(false);
    }
  }

  /** El escáner busca el código entre las variantes de los productos que lo contienen. */
  protected async escanear(evento: Event): Promise<void> {
    evento.preventDefault();
    const codigo = this.codigo().trim();
    if (!codigo || this.resolviendo()) return;
    const solicitud = ++this.seleccionVigente;
    this.resolviendo.set(true);
    try {
      const pagina = await firstValueFrom(this.productos.listar({ first: 0, rows: 100, sortField: '', sortOrder: 1, filters: {} }, codigo));
      const candidatos = await firstValueFrom(pagina.data.length
        ? forkJoin(pagina.data.map((producto) => this.variantesProducto.hijosDe(producto.id)))
        : of([]));
      if (solicitud !== this.seleccionVigente) return;
      const indice = candidatos.findIndex((lista) => varianteEscaneada(codigo, lista) !== null);
      if (indice === -1) {
        this.toast.error('No se encontró una variante con ese código.');
        return;
      }
      // Con sucursales.todas el origen puede ser otra sucursal: su existencia sale del detalle.
      const detalle = this.puedeElegirOrigen() ? await firstValueFrom(this.productos.obtener(pagina.data[indice].id)) : null;
      if (solicitud !== this.seleccionVigente) return;
      this.productoNombre.set(pagina.data[indice].nombre);
      this.variantes.set(detalle === null ? candidatos[indice] : this.conExistencias(candidatos[indice], detalle.producto));
      this.variante.set(varianteEscaneada(codigo, candidatos[indice])?.id ?? null);
      this.codigo.set('');
    } catch (error) {
      this.toast.error(mensajeError(error, 'No se pudo buscar el código.'));
    } finally {
      if (solicitud === this.seleccionVigente) this.resolviendo.set(false);
    }
  }

  protected agregar(): void {
    const variante = this.elegida();
    const cantidad = this.cantidad();
    if (variante === null || cantidad === null || cantidad <= 0) return;
    this.lineas.update((lista) => {
      const existente = lista.findIndex(({ variante_id }) => variante_id === variante.id);
      if (existente !== -1) {
        return lista.map((linea, indice) => indice === existente ? { ...linea, cantidad: linea.cantidad + cantidad } : linea);
      }

      return [...lista, {
        variante_id: variante.id,
        etiqueta: `${this.productoNombre()} (${variante.nombre})`,
        stock_actual: variante.stock_actual,
        existencias: variante.existencias,
        cantidad,
      }];
    });
    this.variante.set(null);
    this.variantes.set([]);
    this.cantidad.set(1);
  }

  protected cambiarCantidad(indice: number, cantidad: number | null): void {
    this.lineas.update((lista) => lista.map((linea, i) => i === indice ? { ...linea, cantidad: cantidad ?? linea.cantidad } : linea));
  }

  protected quitar(indice: number): void {
    this.lineas.update((lista) => lista.filter((_linea, i) => i !== indice));
  }

  protected async enviar(): Promise<void> {
    const destino = this.destino();
    const origen = this.origenId();
    if (!this.puedeEnviar() || destino === null || !this.lineas().length || this.enviando()) return;
    const cuerpo: EnviarTraspasoRequest = {
      ...(this.puedeElegirOrigen() && origen !== null ? { sucursal_id: origen } : {}),
      sucursal_destino_id: destino,
      lineas: this.lineas().map(({ variante_id, cantidad }) => ({ variante_id, cantidad })),
    };
    this.enviando.set(true);
    try {
      const creado = await firstValueFrom(this.envio.ejecutar(cuerpo, (llave) => this.servicio.enviar(cuerpo, llave)));
      await this.router.navigate(['../', creado.id], { relativeTo: this.ruta });
    } catch (error) {
      const rechazo = RECHAZOS_ENVIO.find(([codigo]) => esErrorNegocio(error, codigo));
      this.toast.error(rechazo ? rechazo[1] : mensajeError(error, 'No se pudo enviar el traspaso.'));
    } finally {
      this.enviando.set(false);
    }
  }

  protected volver(): void {
    void this.router.navigate(['/inventario/traspasos']);
  }

  protected iniciarRecepcion(): void {
    this.captura.set(lineasDeRecepcion(this.traspaso()?.lineas ?? []));
    this.recibiendo.set(true);
  }

  protected cambiarRecibida(indice: number, cantidad: number | null): void {
    this.captura.update((lista) => lista.map((linea, i) => i === indice ? { ...linea, recibida: cantidad ?? linea.recibida } : linea));
  }

  protected async recibir(): Promise<void> {
    const traspaso = this.traspaso();
    if (traspaso === null || !this.disponibles().recibir || this.enviando()) return;
    const resumen = this.resumen();
    if (resumen.lineas > 0) {
      const confirmado = await this.confirmacion.confirm({
        header: 'Recibir con faltante',
        message: `Faltan ${resumen.cantidad} piezas en ${resumen.lineas} líneas, con valor de $${resumen.valor}. El faltante queda registrado.`,
        acceptLabel: 'Recibir',
      });
      if (!confirmado) return;
    }
    const cuerpo = cuerpoDeRecepcion(this.captura());
    const recibido = await this.operar('No se pudo recibir el traspaso.', () =>
      this.recepcion.ejecutar(cuerpo, (llave) => this.servicio.recibir(traspaso.id, cuerpo, llave)));
    if (recibido) this.recibiendo.set(false);
  }

  protected async cancelar(): Promise<void> {
    const traspaso = this.traspaso();
    if (traspaso === null || !this.disponibles().cancelar || this.enviando()) return;
    const confirmado = await this.confirmacion.confirm({
      header: 'Cancelar traspaso',
      message: `La mercancía de ${traspaso.folio} regresa a la existencia de ${traspaso.sucursal_origen_nombre}.`,
      acceptLabel: 'Cancelar traspaso',
      rejectLabel: 'Volver',
      severity: 'danger',
    });
    if (!confirmado) return;
    await this.operar('No se pudo cancelar el traspaso.', () =>
      this.cancelacion.ejecutar(traspaso.id, (llave) => this.servicio.cancelar(traspaso.id, llave)));
  }

  protected imprimir(formato: 'ticket' | 'carta'): void {
    const traspaso = this.traspaso();
    if (traspaso === null) return;
    const destino: FormatoImpreso = formato === 'carta' ? 'carta' : this.preferenciaTicket.ancho();
    this.impresion.imprimir({ tipo: 'traspaso', traspaso: traspaso.id }, destino).subscribe({ error: () => undefined });
  }

  private async operar(fallback: string, operacion: () => ReturnType<TraspasoService['recibir']>): Promise<boolean> {
    this.enviando.set(true);
    try {
      this.traspaso.set(await firstValueFrom(operacion()));

      return true;
    } catch (error) {
      if (esErrorNegocio(error, 'traspaso_no_recibible') || esErrorNegocio(error, 'traspaso_no_cancelable')) {
        this.toast.error('El traspaso ya no está en tránsito.');
        await this.cargar();
      } else if (esErrorNegocio(error, 'recepcion_excede_envio')) {
        this.toast.error('Lo recibido no puede ser mayor que lo enviado.');
      } else {
        this.toast.error(mensajeError(error, fallback));
      }

      return false;
    } finally {
      this.enviando.set(false);
    }
  }
}
