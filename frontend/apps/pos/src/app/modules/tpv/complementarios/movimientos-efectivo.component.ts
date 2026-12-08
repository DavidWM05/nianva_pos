import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { limitesDe } from '@nianva/api-contrato';
import { SesionActualService } from '@nianva/domain-sesion';
import { MovimientoEfectivo, MovimientoEfectivoService, RegistroEfectivo } from '@nianva/domain-tpv';
import { SkeletonComponent } from '@nianva/ui-feedback';
import { DineroPipe } from '@nianva/ui-format';
import { BtnEnviarComponent } from '@nianva/ui-forms';
import { ModalComponent } from '@nianva/ui-overlays';
import { mensajeError } from '@nianva/ui-shared';
import { finalize } from 'rxjs';

import { AnchoTicketTerminalService } from '../../../core/impresos/ancho-ticket-terminal.service';
import { ImprimirDocumentoService } from '../../../core/impresos/imprimir-documento.service';
import { IntentoOperacion } from '../../../core/operaciones/intento-operacion';
import { AutorizacionSupervisorService } from '../../../core/supervisor/autorizacion-supervisor.service';

@Component({
  selector: 'nucleo-movimientos-efectivo',
  imports: [FormsModule, MatButton, DineroPipe, BtnEnviarComponent, ModalComponent, SkeletonComponent],
  templateUrl: './movimientos-efectivo.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovimientosEfectivoComponent {
  readonly caja = input.required<string>();
  readonly mostrarLista = input(true);
  readonly cambio = output<void>();
  readonly monto = signal<number | null>(null);
  readonly motivo = signal('');
  protected readonly limite = limitesDe('/caja/movimientos-efectivo', 'post');
  protected readonly movimientos = signal<MovimientoEfectivo[]>([]);
  protected readonly tipo = signal<RegistroEfectivo['tipo'] | null>(null);
  protected readonly seleccion = signal<MovimientoEfectivo | null>(null);
  protected readonly registrado = signal<string | null>(null);
  protected readonly enviando = signal(false);
  protected readonly cargando = signal(false);
  protected readonly errorLista = signal(false);
  protected readonly error = signal('');
  private readonly servicio = inject(MovimientoEfectivoService);
  private readonly supervisor = inject(AutorizacionSupervisorService);
  private readonly impresion = inject(ImprimirDocumentoService);
  private readonly ancho = inject(AnchoTicketTerminalService);
  private readonly destroy = inject(DestroyRef);
  private readonly sesion = inject(SesionActualService);
  private readonly intento = new IntentoOperacion();
  protected readonly puedeAnular = computed(() => this.sesion.sesion()?.permisos.includes('caja.anular_movimiento') ?? false);
  protected readonly montoValido = computed(() => {
    const monto = this.monto();
    return monto !== null && monto >= this.limite.monto.minimum && monto <= this.limite.monto.maximum
      && /^\d+(\.\d{1,2})?$/.test(String(monto));
  });

  constructor() {
    effect((limpiar) => {
      if (this.mostrarLista()) {
        const consulta = this.cargar();
        limpiar(() => consulta.unsubscribe());
      }
    });
  }

  protected cargar() {
    this.cargando.set(true);
    this.errorLista.set(false);
    return this.servicio.listar(this.caja()).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.cargando.set(false)),
    ).subscribe({
      next: (movimientos) => this.movimientos.set(movimientos),
      error: () => this.errorLista.set(true),
    });
  }

  abrir(tipo: RegistroEfectivo['tipo']): void {
    this.limpiarFormulario();
    this.tipo.set(tipo);
  }

  protected abrirAnulacion(movimiento: MovimientoEfectivo): void {
    if (!this.puedeAnular() || movimiento.estado !== 'activo') return;
    this.limpiarFormulario();
    this.seleccion.set(movimiento);
  }

  protected cerrar(): void {
    if (this.enviando()) return;
    this.tipo.set(null);
    this.seleccion.set(null);
  }

  guardar(): void {
    const tipo = this.tipo();
    const monto = this.monto();
    const motivo = this.motivo().trim();
    if (this.enviando() || !motivo || motivo.length > this.limite.motivo.maxLength || tipo === null || monto === null || !this.montoValido()) return;

    const datos: RegistroEfectivo = { tipo, monto, motivo };
    this.enviando.set(true);
    this.error.set('');
    this.supervisor.ejecutar(this.intento, {
      accion: 'caja.movimiento_efectivo', datos, descripcion: tipo === 'retiro' ? 'Autorizar retiro de efectivo' : 'Autorizar depósito de efectivo',
    }, (llave, token) => this.servicio.registrar(datos, llave, token)).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: (movimiento) => {
        this.tipo.set(null);
        this.registrado.set(movimiento.id);
        this.actualizar();
      },
      error: (error: HttpErrorResponse) => this.error.set(mensajeError(error, 'No se pudo registrar el movimiento.')),
    });
  }

  protected anular(): void {
    const movimiento = this.seleccion();
    const motivo = this.motivo().trim();
    if (!movimiento || this.enviando() || !this.puedeAnular() || !motivo || motivo.length > this.limite.motivo.maxLength) return;

    this.enviando.set(true);
    this.error.set('');
    const llave = this.intento.preparar({ recurso: movimiento.id, datos: { motivo } });
    this.servicio.anular(movimiento.id, motivo, llave).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: () => {
        this.intento.confirmar();
        this.seleccion.set(null);
        this.actualizar();
      },
      error: (error: HttpErrorResponse) => this.error.set(mensajeError(error, 'No se pudo anular el movimiento.')),
    });
  }

  protected imprimir(id: string): void {
    this.impresion.imprimir({ tipo: 'movimiento-efectivo', movimiento: id }, this.ancho.ancho()).subscribe({ error: () => undefined });
  }

  private limpiarFormulario(): void {
    this.registrado.set(null);
    this.error.set('');
    this.monto.set(null);
    this.motivo.set('');
  }

  private actualizar(): void {
    if (this.mostrarLista()) this.cargar();
    this.cambio.emit();
  }
}
