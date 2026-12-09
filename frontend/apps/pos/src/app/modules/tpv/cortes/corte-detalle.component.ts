import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute } from '@angular/router';
import { limitesDe } from '@nianva/api-contrato';
import { SesionActualService } from '@nianva/domain-sesion';
import { CorteCajaListadoService, type CorteCaja, type CorteMetodo } from '@nianva/domain-tpv';
import { DineroPipe, FechaHoraPipe } from '@nianva/ui-format';
import { BtnEnviarComponent } from '@nianva/ui-forms';
import { DatosComponent, PageComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import { RecordTabsComponent, mensajeError, type RecordTabConfig } from '@nianva/ui-shared';
import { finalize, type Observable } from 'rxjs';

import { AnchoTicketTerminalService } from '../../../core/impresos/ancho-ticket-terminal.service';
import { ImprimirDocumentoService } from '../../../core/impresos/imprimir-documento.service';
import { IntentoOperacion } from '../../../core/operaciones/intento-operacion';

@Component({
  selector: 'nucleo-corte-detalle',
  imports: [FormsModule, MatButton, PageComponent, RegistroCabeceraComponent, SectionComponent, DatosComponent,
    DineroPipe, FechaHoraPipe, RecordTabsComponent, ModalComponent, BtnEnviarComponent],
  templateUrl: './corte-detalle.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CorteDetalleComponent {
  protected readonly corte = signal<CorteCaja | null>(null);
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly metodo = signal<CorteMetodo | null>(null);
  protected readonly revisando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly monto = signal<number | null>(null);
  protected readonly nota = signal('');
  protected readonly error = signal('');
  protected readonly limites = limitesDe('/caja/cortes/{corte}/conciliar', 'post');
  protected readonly limitesRevision = limitesDe('/caja/cortes/{corte}/revisar', 'post');
  protected readonly tabs: RecordTabConfig[] = ['Resumen', 'Movimientos', 'Ventas', 'Gastos',
    'Retiros y depósitos', 'Devoluciones y abonos'].map((label) => ({ label }));
  private readonly sesion = inject(SesionActualService);
  protected readonly puedeConciliar = computed(() =>
    this.corte()?.estado === 'cerrada' && !!this.sesion.sesion()?.permisos.includes('caja.conciliar'));
  private readonly servicio = inject(CorteCajaListadoService);
  private readonly impresion = inject(ImprimirDocumentoService);
  private readonly ancho = inject(AnchoTicketTerminalService);
  private readonly destroy = inject(DestroyRef);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  private readonly intento = new IntentoOperacion();

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.servicio.obtener(this.id).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: (corte) => {
        this.corte.set(corte);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected abrirConciliacion(metodo: CorteMetodo): void {
    if (!this.puedeConciliar() || metodo.tipo === 'efectivo') return;
    this.metodo.set(metodo);
    this.monto.set(metodo.monto_conciliado === null ? null : Number(metodo.monto_conciliado));
    this.nota.set(metodo.nota_conciliacion ?? '');
    this.error.set('');
  }

  protected abrirRevision(): void {
    this.revisando.set(true);
    this.nota.set(this.corte()?.nota_revision ?? '');
    this.error.set('');
  }

  protected cerrar(): void {
    if (this.enviando()) return;
    this.metodo.set(null);
    this.revisando.set(false);
  }

  protected guardar(): void {
    if (!this.puedeConciliar() || this.enviando()) return;
    const metodo = this.metodo();
    const monto = this.monto();
    const nota = this.nota().trim();
    if (metodo && (monto === null || !Number.isFinite(monto) || monto < this.limites.monto.minimum || monto > this.limites.monto.maximum)) return;
    if (!metodo && (!this.revisando() || !nota)) return;
    this.enviando.set(true);
    this.error.set('');
    const datos = { metodo_pago_id: metodo?.metodo_pago_id, monto: monto ?? undefined, nota: nota || null };
    const operacion: Observable<unknown> = metodo
      ? this.intento.ejecutar(datos, (llave) => this.servicio.conciliar(this.id, { metodo_pago_id: metodo.metodo_pago_id, monto: monto!, nota: nota || null }, llave))
      : this.intento.ejecutar({ nota }, (llave) => this.servicio.revisar(this.id, nota, llave));
    operacion.pipe(takeUntilDestroyed(this.destroy), finalize(() => this.enviando.set(false))).subscribe({
      next: () => {
        this.metodo.set(null);
        this.revisando.set(false);
        this.cargar();
      },
      error: (error: unknown) => this.error.set(mensajeError(error, 'No se pudo actualizar el corte.')),
    });
  }

  protected imprimir(): void {
    this.impresion.imprimir({ tipo: 'corte', caja: this.id }, this.ancho.ancho()).subscribe({ error: () => undefined });
  }
}
