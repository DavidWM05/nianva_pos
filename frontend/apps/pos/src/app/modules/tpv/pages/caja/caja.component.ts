import { limitesDe } from '@nianva/api-contrato';
import { CantidadPipe, compararDinero, restarDinero, DineroPipe, FechaHoraPipe } from '@nianva/ui-format';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { MatButton } from '@angular/material/button';
import { SkeletonComponent } from '@nianva/ui-feedback';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { DatosComponent, FormActionsComponent } from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import { ToastService, esErrorNegocio, leerErrorNegocio, mensajeError } from '@nianva/ui-shared';

import { CajaActual, CajaConteo, CajaDesglose, CajaService, CajaSesion, Gasto, GastoService } from '@nianva/domain-tpv';
import { EMPTY, catchError, finalize, switchMap, throwError } from 'rxjs';
import { ImprimirDocumentoService } from '../../../../core/impresos/imprimir-documento.service';
import { AnchoTicketTerminalService } from '../../../../core/impresos/ancho-ticket-terminal.service';
import { MovimientosEfectivoComponent } from '../../complementarios/movimientos-efectivo.component';
import { GastoCategoriaCampoComponent, type SeleccionGastoCategoria } from '../../../gastos/gasto-categoria-campo.component';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';
import { AutorizacionSupervisorService } from '../../../../core/supervisor/autorizacion-supervisor.service';

/**
 * Pantalla de caja: abrir/ver estado/cerrar la sesion de la sucursal del
 * usuario actual. No es un CRUD -- por eso no usa DataTableComponent ni
 * DynamicFormComponent, es una maquina de 3 estados (sin sesion / sesion
 * abierta / recien cerrada) que decide que mostrar segun `actual()`.
 *
 * La pantalla de Venta (ver VentaComponent) consulta este mismo estado
 * para bloquear la captura si no hay caja abierta -- ver la decision de
 * diseno completa en el reporte (punto 2 del encargo).
 *
 * Gastos (ver el reporte del modulo Gastos) vive aqui, no en una pantalla
 * propia: una seccion "Gastos de esta sesion" con lista simple + un
 * modal corto para registrar uno nuevo. Reacciona a
 * permisos.gastos_ver/gastos_crear del backend, igual que el resto de la
 * pantalla reacciona a permisos.abrir/cerrar.
 */
@Component({
  selector: 'nucleo-caja',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButton,
    SkeletonComponent,
    BtnEnviarComponent,
    CampoComponent,
    CantidadPipe,
    DineroPipe,
    FechaHoraPipe,
    DatosComponent,
    FormActionsComponent,
    ModalComponent,
    MovimientosEfectivoComponent,
    GastoCategoriaCampoComponent,
  ],
  templateUrl: './caja.component.html',
  styleUrl: './caja.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CajaComponent implements OnInit {
  protected readonly compararDinero = compararDinero;
  protected readonly puedeConsolidar = computed(() =>
    (this.sesion.sesion()?.permisos.includes('caja.cerrar_remota') ?? false) && this.sesion.concedida('multicaja'),
  );
  private readonly sesion = inject(SesionActualService);
  protected readonly sinTerminal = computed(() => {
    const sesion = this.sesion.sesion();
    return sesion !== null && sesion.terminal === null;
  });
  private readonly cajaService = inject(CajaService);
  private readonly gastoService = inject(GastoService);
  private readonly toast = inject(ToastService);
  private readonly supervisor = inject(AutorizacionSupervisorService);
  private readonly anchoTicket = inject(AnchoTicketTerminalService);
  /** UI-12: el corte de la caja recién cerrada, desde su foto. */
  protected readonly impresion = inject(ImprimirDocumentoService);
  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoApertura = new IntentoOperacion();
  private readonly intentoCierre = new IntentoOperacion();
  private readonly intentoGasto = new IntentoOperacion();

  /** Limites del contrato (UI-11b): apertura, cierre y gasto. */
  protected readonly limitesApertura = limitesDe('/caja/abrir', 'post');
  protected readonly limitesCierre = limitesDe('/caja/{cajaSesion}/cerrar', 'patch');
  protected readonly limitesGasto = limitesDe('/gastos', 'post');
  protected readonly cargando = signal(true);
  protected readonly estado = signal<CajaActual | null>(null);

  protected readonly montoApertura = signal<number | null>(null);
  protected readonly abriendo = signal(false);

  protected readonly conteos = signal<Record<number, number | null>>({});
  protected readonly metodos = computed(() => this.estado()?.resumen?.metodos ?? []);
  protected readonly conteosValidos = computed(() => this.metodos().length > 0 && this.metodos().every(metodo => {
    const monto = this.conteos()[metodo.metodo_pago_id];
    const limites = this.limitesCierre.conteos.elemento.monto;
    return monto !== undefined && monto !== null && Number.isFinite(monto)
      && monto >= limites.minimum && monto <= limites.maximum && /^\d+(\.\d{1,2})?$/.test(String(monto));
  }));

  actualizarConteo(id: number, monto: number | null): void {
    this.conteos.update(actuales => ({ ...actuales, [id]: monto }));
  }

  diferenciaMetodo(teorico: string, monto: number | null | undefined): string | null {
    return monto === null || monto === undefined ? null : restarDinero(monto, teorico);
  }
  protected readonly cerrando = signal(false);

  protected readonly cajaRecienCerrada = signal<CajaSesion | null>(null);
  protected readonly desgloseCierre = signal<CajaDesglose | null>(null);

  protected readonly gastos = signal<Gasto[]>([]);
  protected readonly cargandoGastos = signal(false);

  protected readonly mostrarModalGasto = signal(false);
  protected readonly descripcionGasto = signal('');
  protected readonly montoGasto = signal<number | null>(null);
  protected readonly categoriaGasto = signal<SeleccionGastoCategoria>('otros');
  protected readonly registrandoGasto = signal(false);

  ngOnInit(): void {
    this.cargarEstado();
  }

  protected actualizarResumen(): void {
    this.cajaService.actual().subscribe({ next: (estado) => this.estado.set(estado) });
  }

  private cargarEstado(): void {
    this.cargando.set(true);
    this.cajaService.actual().subscribe({
      next: (estado) => {
        this.estado.set(estado);
        this.cargando.set(false);

        if (estado.sesion && estado.permisos.gastos_ver) {
          this.cargarGastos(estado.sesion.id);
        } else {
          this.gastos.set([]);
        }
      },
      error: () => this.cargando.set(false),
    });
  }

  private cargarGastos(cajaSesionId: string): void {
    this.cargandoGastos.set(true);
    this.gastoService.listar(cajaSesionId).subscribe({
      next: (gastos) => {
        this.gastos.set(gastos);
        this.cargandoGastos.set(false);
      },
      error: () => this.cargandoGastos.set(false),
    });
  }

  abrirCaja(): void {
    const monto = this.montoApertura();
    if (monto === null || monto < 0) return;

    this.abriendo.set(true);

    const datos = { monto_apertura: monto };
    this.intentoApertura.ejecutar(datos, llave => {
      const autorizado = this.intentoApertura.token;
      const peticion = autorizado ? this.cajaService.abrir(monto, llave, autorizado) : this.cajaService.abrir(monto, llave);
      return peticion.pipe(catchError((error: unknown) => {
        const negocio = leerErrorNegocio(error);
        const recurso = negocio?.contexto['consolidado_id'];
        if (negocio?.codigo !== 'supervisor_requerido' || typeof recurso !== 'string') {
          return throwError(() => error);
        }

        return this.supervisor.pedir({
          accion: 'caja.abrir_tardia', recurso, datos, descripcion: 'Abrir caja en una fecha ya consolidada',
        }).pipe(switchMap(token => {
          if (!token) return EMPTY;
          this.intentoApertura.autorizar(token);
          return this.cajaService.abrir(monto, llave, token);
        }));
      }));
    }).pipe(finalize(() => this.abriendo.set(false))).subscribe({
      next: () => {
        this.montoApertura.set(null);
        this.toast.success('Caja abierta.');
        this.cargarEstado();
      },
      error: (error: HttpErrorResponse) => {
        this.toast.error(mensajeError(error, 'No se pudo abrir la caja.'));
      },
    });
  }

  cerrarCaja(): void {
    const sesion = this.estado()?.sesion;
    if (!sesion || !this.conteosValidos()) return;
    const conteos: CajaConteo[] = [];
    for (const metodo of this.metodos()) {
      const monto = this.conteos()[metodo.metodo_pago_id];
      if (monto === null || monto === undefined) return;
      conteos.push({ metodo_pago_id: metodo.metodo_pago_id, monto });
    }

    this.cerrando.set(true);

    // SEG-05: con un descuadre arriba del umbral, el servidor pide supervisor (caja.cerrar).
    this.supervisor
      .ejecutar(
        this.intentoCierre,
        { accion: 'caja.cerrar', recurso: sesion.id, datos: { conteos }, descripcion: 'Cerrar la caja con descuadre' },
        (llave, token) => this.cajaService.cerrar(sesion.id, conteos, llave, token),
      )
      // Si se cancela el dialogo del supervisor no hay respuesta: se libera el boton igual.
      .pipe(finalize(() => this.cerrando.set(false)))
      .subscribe({
        next: ({ sesion: cerrada, desglose }) => {
          this.cerrando.set(false);
          this.conteos.set({});
          this.cajaRecienCerrada.set(cerrada);
          this.desgloseCierre.set(desglose);
          this.cargarEstado();
        },
        error: (error: HttpErrorResponse) => {
          this.cerrando.set(false);
          this.toast.error(mensajeError(error, 'No se pudo cerrar la caja.'));

          if (esErrorNegocio(error, 'caja_ya_cerrada')) {
            this.cargarEstado();
          }
        },
      });
  }

  imprimirCorte(cerrada: CajaSesion): void {
    this.impresion.imprimir({ tipo: 'corte', caja: cerrada.id }, this.anchoTicket.ancho()).subscribe({ error: () => undefined });
  }

  cerrarResumenDeCierre(): void {
    this.cajaRecienCerrada.set(null);
    this.desgloseCierre.set(null);
  }

  abrirModalGasto(): void {
    this.descripcionGasto.set('');
    this.montoGasto.set(null);
    this.categoriaGasto.set('otros');
    this.mostrarModalGasto.set(true);
  }

  cerrarModalGasto(): void {
    this.mostrarModalGasto.set(false);
  }

  registrarGasto(): void {
    const descripcion = this.descripcionGasto().trim();
    const monto = this.montoGasto();
    const categoria = this.categoriaGasto();
    if (this.registrandoGasto() || !descripcion || monto === null || monto <= 0 || categoria === null) return;

    this.registrandoGasto.set(true);

    const categoriaId = typeof categoria === 'number' ? categoria : undefined;
    this.intentoGasto.ejecutar({ descripcion, monto, categoria_id: categoriaId }, (llave) => categoriaId === undefined
      ? this.gastoService.registrar(descripcion, monto, llave)
      : this.gastoService.registrar(descripcion, monto, llave, categoriaId)).subscribe({
      next: () => {
        this.registrandoGasto.set(false);
        this.mostrarModalGasto.set(false);
        this.toast.success('Gasto registrado.');
        // Refresca el resumen en vivo (total_gastos) y la lista -- un
        // solo lugar de verdad para el estado de la sesion.
        this.cargarEstado();
      },
      error: (error: HttpErrorResponse) => {
        this.registrandoGasto.set(false);
        this.toast.error(mensajeError(error, 'No se pudo registrar el gasto.'));
      },
    });
  }

}
